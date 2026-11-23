#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""热启动续训 Nyaumae-Storyteller 5.0M（字符级 TinyGPT，PyTorch）。

设计目标（对应上一轮诊断出的三个毛病）：
1. 语料按“整篇故事 / 成组短句”打包，EOS 只放在文档末尾，避免模型学成“一句就停”；
2. 模板句降权（默认 0.25），故事与宝石句保持高权重，避免继续训成短句复读机；
3. 从现有 .npz 权重热启动，不重建模型；导出格式与站点运行时完全兼容。

用法：
    python scripts/train_nyaugpt.py \
        --init public/models/nyaumae-gpt/nyaumae-gpt-storyteller-5m.npz \
        --corpus tmp/corpus/nyaumae-corpus-v5-verA-clean.txt \
        --out tmp/nyaugpt-5m-v5.npz

先用 --dry-run 看数据统计，不训练。
"""
from __future__ import annotations

import argparse
import json
import math
import os
import random
import re
import time
from collections import Counter

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import DataLoader, Dataset

IGNORE_INDEX = -100


# ---------------------------------------------------------------------------
# 语料解析
# ---------------------------------------------------------------------------
def split_sections(text: str) -> dict[str, list[str]]:
    sections: dict[str, list[str]] = {}
    current: str | None = None
    for line in text.splitlines():
        stripped = line.strip()
        if stripped.startswith('==========') and stripped.endswith('=========='):
            current = stripped.strip('= ').strip()
            sections[current] = []
        elif current is not None:
            sections[current].append(line)
    return sections


def _join(lines: list[str]) -> str:
    return '\n'.join(line.strip() for line in lines if line.strip())


def parse_corpus(path: str) -> list[dict]:
    """返回 [{text, weight, kind}]，text 不含首尾 BOS/EOS（训练时再加）。"""
    text = open(path, encoding='utf-8').read()
    sections = split_sections(text)
    docs: list[dict] = []

    # 第一部分：--- 《标题》 --- + 正文
    for name, body in sections.items():
        if '第一部分' in name:
            title = None
            buf: list[str] = []
            for line in body:
                s = line.strip()
                if not s:
                    continue
                if s.startswith('---'):
                    if title is not None and buf:
                        docs.append({'text': f'《{title}》\n' + _join(buf), 'weight': 1.0, 'kind': 'story'})
                    match = re.match(r'---\s*《(.+?)》\s*---', s)
                    title = match.group(1) if match else s.strip('- ').strip()
                    buf = []
                else:
                    buf.append(s)
            if title is not None and buf:
                docs.append({'text': f'《{title}》\n' + _join(buf), 'weight': 1.0, 'kind': 'story'})

    # 第二部分：角色介绍，按 8 行一组
    for name, body in sections.items():
        if '第二部分' in name:
            facts = [line.strip() for line in body if line.strip()]
            for i in range(0, len(facts), 8):
                docs.append({'text': '\n'.join(facts[i:i + 8]), 'weight': 0.6, 'kind': 'fact'})

    # 第三部分：手写小故事，空行分篇
    for name, body in sections.items():
        if '第三部分' in name:
            blocks: list[list[str]] = []
            buf: list[str] = []
            for line in body:
                s = line.strip()
                if s:
                    buf.append(s)
                elif buf:
                    blocks.append(buf)
                    buf = []
            if buf:
                blocks.append(buf)
            for block in blocks:
                if sum(len(x) for x in block) < 12:
                    continue
                docs.append({'text': '\n'.join(block), 'weight': 1.0, 'kind': 'story'})

    # 第四部分：宝石句，按 8 行一组
    for name, body in sections.items():
        if '第四部分' in name:
            gems = [line.strip() for line in body if line.strip()]
            for i in range(0, len(gems), 8):
                docs.append({'text': '\n'.join(gems[i:i + 8]), 'weight': 0.8, 'kind': 'gem'})

    # 第五部分：模板句，按 12 行一组，降权
    for name, body in sections.items():
        if '第五部分' in name:
            rows = [line.strip() for line in body if line.strip()]
            for i in range(0, len(rows), 12):
                docs.append({'text': '\n'.join(rows[i:i + 12]), 'weight': 0.25, 'kind': 'template'})

    return docs


def parse_extra(path: str, weight: float, kind: str = 'extra', chunk: int = 400) -> list[dict]:
    """把额外故事文本按段落拼成 ~chunk 字的文档，避免一句一个 EOS。"""
    text = open(path, encoding='utf-8').read()
    paragraphs = []
    for line in text.splitlines():
        s = line.strip()
        if not s or s.startswith('#') or set(s) <= {'=', '-', '#'}:
            continue
        paragraphs.append(s)
    docs: list[dict] = []
    buf = ''
    for para in paragraphs:
        if buf and len(buf) + len(para) + 1 > chunk:
            docs.append({'text': buf, 'weight': weight, 'kind': kind})
            buf = ''
        buf = f'{buf}\n{para}' if buf else para
    if buf:
        docs.append({'text': buf, 'weight': weight, 'kind': kind})
    return docs


def split_train_val(docs: list[dict], val_ratio: float, seed: int) -> tuple[list[dict], list[dict]]:
    rng = random.Random(seed)
    by_kind: dict[str, list[dict]] = {}
    for doc in docs:
        by_kind.setdefault(doc['kind'], []).append(doc)
    train: list[dict] = []
    val: list[dict] = []
    for kind, items in by_kind.items():
        items = list(items)
        rng.shuffle(items)
        n_val = max(1, round(len(items) * val_ratio)) if len(items) >= 5 else 0
        val.extend(items[:n_val])
        train.extend(items[n_val:])
    return train, val


# ---------------------------------------------------------------------------
# 数据集
# ---------------------------------------------------------------------------
class WindowDataset(Dataset):
    def __init__(self, windows: list[tuple[list[int], list[int], list[float], float]]):
        self.windows = windows

    def __len__(self) -> int:
        return len(self.windows)

    def __getitem__(self, index: int):
        return self.windows[index]


def make_windows(docs: list[dict], block: int, stoi: dict[str, int], bos: int, eos: int, unk: int,
                 stride: int) -> tuple[list, int]:
    windows = []
    unknown = 0
    for doc in docs:
        tokens = []
        for ch in doc['text']:
            idx = stoi.get(ch)
            if idx is None:
                unknown += 1
                idx = unk
            tokens.append(idx)
        ids = [bos] + tokens + [eos]
        if len(ids) < 2:
            continue
        starts = list(range(0, len(ids) - 1, stride))
        for start in starts:
            chunk = ids[start:start + block + 1]
            if len(chunk) < 2:
                continue
            inp = chunk[:-1]
            tgt = chunk[1:]
            pad = block - len(inp)
            if pad < 0:
                inp = inp[:block]
                tgt = tgt[:block]
                pad = 0
            mask = [1.0] * len(tgt) + [0.0] * pad
            inp = inp + [eos] * pad
            tgt = tgt + [IGNORE_INDEX] * pad
            windows.append((inp, tgt, mask, doc['weight']))
    return windows, unknown


# ---------------------------------------------------------------------------
# 模型（与站点运行时 / npz 权重布局一致）
# ---------------------------------------------------------------------------
class Block(nn.Module):
    def __init__(self, cfg: dict):
        super().__init__()
        c = int(cfg['n_embd'])
        self.ln1 = nn.LayerNorm(c, eps=1e-5)
        self.qkv = nn.Linear(c, 3 * c)
        self.attn_proj = nn.Linear(c, c)
        self.ln2 = nn.LayerNorm(c, eps=1e-5)
        self.fc = nn.Linear(c, 4 * c)
        self.mlp_proj = nn.Linear(4 * c, c)


class TinyGPT(nn.Module):
    def __init__(self, cfg: dict, vocab_size: int):
        super().__init__()
        self.cfg = cfg
        c = int(cfg['n_embd'])
        self.block = int(cfg['block_size'])
        self.n_head = int(cfg['n_head'])
        self.head_dim = c // self.n_head
        self.wte = nn.Embedding(vocab_size, c)
        self.wpe = nn.Embedding(self.block, c)
        self.drop = nn.Dropout(float(cfg.get('dropout', 0.1)))
        self.layers = nn.ModuleList([Block(cfg) for _ in range(int(cfg['n_layer']))])
        self.ln_f = nn.LayerNorm(c, eps=1e-5)

    def forward(self, idx: torch.Tensor) -> torch.Tensor:
        b, length = idx.shape
        pos = torch.arange(length, device=idx.device)
        x = self.drop(self.wte(idx) + self.wpe(pos)[None, :, :])
        mask = torch.tril(torch.ones(length, length, device=idx.device, dtype=torch.bool))[None, None]
        for layer in self.layers:
            h = layer.ln1(x)
            qkv = layer.qkv(h)
            q, k, v = qkv.chunk(3, dim=-1)
            q = q.view(b, length, self.n_head, self.head_dim).transpose(1, 2)
            k = k.view(b, length, self.n_head, self.head_dim).transpose(1, 2)
            v = v.view(b, length, self.n_head, self.head_dim).transpose(1, 2)
            att = (q @ k.transpose(-2, -1)) * (1.0 / math.sqrt(self.head_dim))
            att = att.masked_fill(~mask[:, :, :length, :length], float('-inf'))
            att = F.softmax(att, dim=-1)
            att = self.drop(att)
            y = att @ v
            y = y.transpose(1, 2).contiguous().view(b, length, -1)
            x = x + self.drop(layer.attn_proj(y))
            h = layer.ln2(x)
            h = F.gelu(layer.fc(h))
            x = x + self.drop(layer.mlp_proj(h))
        x = self.ln_f(x)
        return x @ self.wte.weight.t()

    # ---- npz 读写 ----
    def load_npz_arrays(self, arrays: dict[str, np.ndarray]) -> None:
        state = {
            'wte.weight': arrays['wte'],
            'wpe.weight': arrays['wpe'],
            'ln_f.weight': arrays['ln_f_w'],
            'ln_f.bias': arrays['ln_f_b'],
        }
        for i, layer in enumerate(self.layers):
            state[f'layers.{i}.ln1.weight'] = arrays[f'{i}_ln1_w']
            state[f'layers.{i}.ln1.bias'] = arrays[f'{i}_ln1_b']
            state[f'layers.{i}.qkv.weight'] = arrays[f'{i}_attn_qkv_w']
            state[f'layers.{i}.qkv.bias'] = arrays[f'{i}_attn_qkv_b']
            state[f'layers.{i}.attn_proj.weight'] = arrays[f'{i}_attn_proj_w']
            state[f'layers.{i}.attn_proj.bias'] = arrays[f'{i}_attn_proj_b']
            state[f'layers.{i}.ln2.weight'] = arrays[f'{i}_ln2_w']
            state[f'layers.{i}.ln2.bias'] = arrays[f'{i}_ln2_b']
            state[f'layers.{i}.fc.weight'] = arrays[f'{i}_mlp_fc_w']
            state[f'layers.{i}.fc.bias'] = arrays[f'{i}_mlp_fc_b']
            state[f'layers.{i}.mlp_proj.weight'] = arrays[f'{i}_mlp_proj_w']
            state[f'layers.{i}.mlp_proj.bias'] = arrays[f'{i}_mlp_proj_b']
        self.load_state_dict({key: torch.from_numpy(np.ascontiguousarray(value)) for key, value in state.items()})

    def resize_vocab(self, new_size: int) -> None:
        """扩充字表：旧字保留原 embedding，新字用 N(0, 0.02) 初始化。"""
        old = self.wte.weight.data
        if new_size <= old.shape[0]:
            return
        emb = nn.Embedding(new_size, old.shape[1])
        emb.weight.data[:old.shape[0]].copy_(old)
        nn.init.normal_(emb.weight.data[old.shape[0]:], mean=0.0, std=0.02)
        self.wte = emb

    def to_npz_arrays(self) -> dict[str, np.ndarray]:
        def arr(tensor: torch.Tensor) -> np.ndarray:
            return np.ascontiguousarray(tensor.detach().cpu().numpy().astype(np.float32))

        arrays = {
            'wte': arr(self.wte.weight),
            'wpe': arr(self.wpe.weight),
            'ln_f_w': arr(self.ln_f.weight),
            'ln_f_b': arr(self.ln_f.bias),
        }
        for i, layer in enumerate(self.layers):
            arrays[f'{i}_ln1_w'] = arr(layer.ln1.weight)
            arrays[f'{i}_ln1_b'] = arr(layer.ln1.bias)
            arrays[f'{i}_attn_qkv_w'] = arr(layer.qkv.weight)
            arrays[f'{i}_attn_qkv_b'] = arr(layer.qkv.bias)
            arrays[f'{i}_attn_proj_w'] = arr(layer.attn_proj.weight)
            arrays[f'{i}_attn_proj_b'] = arr(layer.attn_proj.bias)
            arrays[f'{i}_ln2_w'] = arr(layer.ln2.weight)
            arrays[f'{i}_ln2_b'] = arr(layer.ln2.bias)
            arrays[f'{i}_mlp_fc_w'] = arr(layer.fc.weight)
            arrays[f'{i}_mlp_fc_b'] = arr(layer.fc.bias)
            arrays[f'{i}_mlp_proj_w'] = arr(layer.mlp_proj.weight)
            arrays[f'{i}_mlp_proj_b'] = arr(layer.mlp_proj.bias)
        return arrays


def load_model_npz(path: str) -> tuple[dict, list[str], dict[str, np.ndarray]]:
    with np.load(path, allow_pickle=False) as z:
        cfg = json.loads(str(z['config_json']))
        vocab = json.loads(str(z['vocab_json']))
        arrays = {key: np.ascontiguousarray(z[key]) for key in z.files if key not in ('config_json', 'vocab_json')}
    return cfg, vocab, arrays


def export_model(path: str, model: TinyGPT, cfg: dict, vocab: list[str], name: str) -> None:
    arrays = model.to_npz_arrays()
    cfg = dict(cfg)
    cfg['vocab_size'] = len(vocab)
    arrays['config_json'] = np.array(json.dumps(cfg, ensure_ascii=False))
    arrays['vocab_json'] = np.array(json.dumps(vocab, ensure_ascii=False))
    arrays['name'] = np.array(name)
    os.makedirs(os.path.dirname(path) or '.', exist_ok=True)
    np.savez(path, **arrays)


# ---------------------------------------------------------------------------
# 训练 / 验证
# ---------------------------------------------------------------------------
def batches(windows, batch_size, shuffle, seed):
    order = list(range(len(windows)))
    if shuffle:
        random.Random(seed).shuffle(order)
    for start in range(0, len(order), batch_size):
        chunk = [windows[i] for i in order[start:start + batch_size]]
        inp = torch.tensor([x[0] for x in chunk], dtype=torch.long)
        tgt = torch.tensor([x[1] for x in chunk], dtype=torch.long)
        mask = torch.tensor([x[2] for x in chunk], dtype=torch.float32)
        weight = torch.tensor([x[3] for x in chunk], dtype=torch.float32)
        yield inp, tgt, mask, weight


def loss_for(model, inp, tgt, mask, weight, label_smoothing, eos_id=None, eos_weight=1.0):
    logits = model(inp)
    loss = F.cross_entropy(logits.reshape(-1, logits.shape[-1]), tgt.reshape(-1),
                           reduction='none', ignore_index=IGNORE_INDEX, label_smoothing=label_smoothing)
    loss = loss.view(tgt.shape)
    token_weight = mask
    if eos_id is not None and eos_weight != 1.0:
        token_weight = token_weight * torch.where(tgt == eos_id, eos_weight, 1.0)
    w = token_weight * weight[:, None]
    return (loss * w).sum() / w.sum().clamp_min(1e-6)


@torch.no_grad()
def evaluate(model, windows, batch_size, label_smoothing=0.0):
    model.eval()
    total = 0.0
    count = 0.0
    for inp, tgt, mask, weight in batches(windows, batch_size, False, 0):
        logits = model(inp)
        loss = F.cross_entropy(logits.reshape(-1, logits.shape[-1]), tgt.reshape(-1),
                               reduction='none', ignore_index=IGNORE_INDEX, label_smoothing=label_smoothing)
        loss = loss.view(tgt.shape)
        w = mask * weight[:, None]
        total += float((loss * w).sum())
        count += float(w.sum())
    return total / max(count, 1e-6)


def lr_lambda(step, total_steps, warmup_steps):
    if step < warmup_steps:
        return (step + 1) / max(1, warmup_steps)
    progress = (step - warmup_steps) / max(1, total_steps - warmup_steps)
    return 0.5 * (1.0 + math.cos(math.pi * min(1.0, progress)))


def main():
    parser = argparse.ArgumentParser(description='热启动续训 Nyaumae-Storyteller 5.0M')
    parser.add_argument('--init', default=os.path.join('public', 'models', 'nyaumae-gpt', 'nyaumae-gpt-storyteller-5m.npz'))
    parser.add_argument('--corpus', default=os.path.join('tmp', 'corpus', 'nyaumae-corpus-v5-verA-clean.txt'))
    parser.add_argument('--out', default=os.path.join('tmp', 'nyaugpt-5m-v5.npz'))
    parser.add_argument('--epochs', type=int, default=120)
    parser.add_argument('--batch-size', type=int, default=24)
    parser.add_argument('--lr', type=float, default=4e-4)
    parser.add_argument('--weight-decay', type=float, default=0.1)
    parser.add_argument('--dropout', type=float, default=0.12)
    parser.add_argument('--label-smoothing', type=float, default=0.03)
    parser.add_argument('--val-ratio', type=float, default=0.1)
    parser.add_argument('--stride', type=int, default=64)
    parser.add_argument('--template-weight', type=float, default=0.2)
    parser.add_argument('--eos-weight', type=float, default=0.6, help='训练时 EOS 位置的损失权重，调低可缓解“一句就停”')
    parser.add_argument('--extra', action='append', default=[], help='额外语料 path:weight，可重复')
    parser.add_argument('--expand-vocab', action='store_true', help='按语料词频扩充字表')
    parser.add_argument('--vocab-size', type=int, default=2000, help='扩充后的字表上限')
    parser.add_argument('--drop-templates', action='store_true', help='丢弃模板句，只保留故事文本')
    parser.add_argument('--eval-every', type=int, default=5)
    parser.add_argument('--patience', type=int, default=12, help='以 eval 次数计的早停耐心')
    parser.add_argument('--seed', type=int, default=20261118)
    parser.add_argument('--dry-run', action='store_true')
    args = parser.parse_args()

    torch.manual_seed(args.seed)
    np.random.seed(args.seed)
    random.seed(args.seed)
    torch.set_num_threads(max(1, os.cpu_count() or 1))

    cfg, vocab, arrays = load_model_npz(args.init)
    cfg['dropout'] = args.dropout
    old_vocab_size = len(vocab)

    docs = parse_corpus(args.corpus)
    for doc in docs:
        if doc['kind'] == 'template':
            doc['weight'] = args.template_weight
    if args.drop_templates:
        docs = [doc for doc in docs if doc['kind'] != 'template']
    for spec in args.extra:
        path, weight = spec.rsplit(':', 1)
        docs.extend(parse_extra(path, float(weight), kind=f'extra:{os.path.basename(path)}'))

    if args.expand_vocab and len(vocab) < args.vocab_size:
        counter = Counter(''.join(doc['text'] for doc in docs))
        existing = set(vocab)
        for ch, _ in counter.most_common():
            if len(vocab) >= args.vocab_size:
                break
            if ch not in existing:
                vocab.append(ch)
                existing.add(ch)

    stoi = {ch: i for i, ch in enumerate(vocab)}
    bos = stoi['<|bos|>']
    eos = stoi['<|eos|>']
    unk = stoi.get('<|unk|>', 0)

    train_docs, val_docs = split_train_val(docs, args.val_ratio, args.seed)
    block = int(cfg['block_size'])
    train_windows, train_unknown = make_windows(train_docs, block, stoi, bos, eos, unk, args.stride)
    val_windows, val_unknown = make_windows(val_docs, block, stoi, bos, eos, unk, args.stride)

    print(f'模型：{cfg["n_layer"]} 层 / {cfg["n_embd"]} 隐层 / {cfg["n_head"]} 头 / 上下文 {block} / '
          f'字表 {old_vocab_size} → {len(vocab)}')
    print(f'语料：{len(docs)} 篇（训练 {len(train_docs)} / 验证 {len(val_docs)}），'
          f'字符 {sum(len(d["text"]) for d in docs):,}，未知字符 {train_unknown + val_unknown}')
    print(f'窗口：训练 {len(train_windows)} / 验证 {len(val_windows)}')
    kinds = {}
    for doc in docs:
        kinds[doc['kind']] = kinds.get(doc['kind'], 0) + len(doc['text'])
    print('各类字符占比：' + '，'.join(f'{k} {v:,}' for k, v in sorted(kinds.items(), key=lambda kv: -kv[1])))

    if args.dry_run:
        return

    model = TinyGPT(cfg, old_vocab_size)
    model.load_npz_arrays(arrays)
    if len(vocab) > old_vocab_size:
        model.resize_vocab(len(vocab))
    model.train()

    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr, betas=(0.9, 0.95),
                                  weight_decay=args.weight_decay)
    steps_per_epoch = max(1, math.ceil(len(train_windows) / args.batch_size))
    total_steps = steps_per_epoch * args.epochs
    warmup_steps = max(10, int(total_steps * 0.05))
    scheduler = torch.optim.lr_scheduler.LambdaLR(
        optimizer, lambda step: lr_lambda(step, total_steps, warmup_steps))

    best_val = float('inf')
    best_state = None
    best_epoch = 0
    bad_evals = 0
    step = 0
    started = time.time()

    for epoch in range(1, args.epochs + 1):
        total_loss = 0.0
        count = 0.0
        for inp, tgt, mask, weight in batches(train_windows, args.batch_size, True, args.seed + epoch):
            optimizer.zero_grad(set_to_none=True)
            loss = loss_for(model, inp, tgt, mask, weight, args.label_smoothing, eos, args.eos_weight)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            scheduler.step()
            total_loss += float(loss.detach()) * float(weight.sum())
            count += float(weight.sum())
            step += 1
        train_loss = total_loss / max(count, 1e-6)

        if epoch % args.eval_every == 0 or epoch == args.epochs:
            val_loss = evaluate(model, val_windows, args.batch_size)
            bits = val_loss / math.log(2)
            print(f'epoch {epoch:4d}/{args.epochs}  train {train_loss:.4f}  val {val_loss:.4f}  '
                  f'val {bits:.2f} bits/字  lr {scheduler.get_last_lr()[0]:.2e}  '
                  f'{time.time() - started:.0f}s')
            if val_loss < best_val - 1e-4:
                best_val = val_loss
                best_epoch = epoch
                best_state = {k: v.detach().clone() for k, v in model.state_dict().items()}
                bad_evals = 0
            else:
                bad_evals += 1
                if bad_evals >= args.patience:
                    print(f'验证集连续 {args.patience} 次没有改善，提前停止。')
                    break
        elif epoch % args.eval_every == 0:
            print(f'epoch {epoch:4d}/{args.epochs}  train {train_loss:.4f}')

    if best_state is not None:
        model.load_state_dict(best_state)
    export_model(args.out, model, cfg, vocab, 'nyaumae-gpt-storyteller-5m')
    print(f'\n最佳 epoch {best_epoch}，val {best_val:.4f}（{best_val / math.log(2):.2f} bits/字）')
    print(f'已导出：{args.out}（{os.path.getsize(args.out) / 1048576:.1f} MB）')


if __name__ == '__main__':
    main()
