import { useState, type FormEvent } from 'react';
import { ReadingRoom } from '@/game/femmeLibrary/ReadingRoom';
import { book, floors, syntax, type Question } from '@/game/femmeLibrary/questions';
import { passed, proofTypes } from '@/game/femmeLibrary/grader';
import {
  captions,
  catalog,
  cost,
  effect,
  newGame,
  onward,
  papersOn,
  phases,
  playCard,
  rank,
  reason,
  replace,
  risk,
  seal,
  selectPaper,
  settle,
  skills,
  type Game,
} from '@/game/femmeLibrary/engine';
import './FemmeLibrary.css';

const positions = ['左', '中', '右'];
const steps = ['定卷', '盲选', '作答', '结算'];
const strengths = ['Ⅰ', 'Ⅱ', 'Ⅲ'];
type Mode = 'match' | 'catalog' | 'cards';
type Action = (mutate: (draft: Game) => void) => void;
type PlayProps = { game: Game; act: Action };
const labels: Record<Mode, string> = { match: '图书馆对决', catalog: '楼层题册', cards: '技能卡' };
const kindNames: Record<string, string> = {
  rat: '数值填空',
  tuple: '有序多空',
  set: '完整解集',
  counter: '反例与因子',
  bag: '限重选取',
  split: '双人分配',
  path: '最短路线',
  lights: '最少操作',
  matrix: '矩阵构造',
  sq2: '不等式证明',
  sq3: '最优常数证明',
  sphere: '球面点数证明',
  dual: '极值构造与证明',
};
const examples = catalog
  .filter((q, index) => catalog.findIndex((other) => other.type === q.type) === index)
  .sort((a, b) => a.floor - b.floor || a.tier - b.tier);

function Header({ game: g, caption }: { game: Game; caption: string }) {
  return (
    <header className="hall">
      <ReadingRoom />
      <div className="headcopy">
        <div className="eyebrow">FEMME · LIBRARY</div>
        <h2 className="hall-title">卷王女神的图书馆</h2>
        <small className="stage-number">{caption}</small>
      </div>
      <div
        className="board"
        aria-live="polite"
        aria-label={`卷王累计扣 ${g.her} 分，上限 100。你累计扣 ${g.you} 分，上限 ${g.max}。点亮 ${g.lights} 盏灯。`}
      >
        <div className={g.result?.burst ? 'lamps burst' : 'lamps'}>
          {positions.map((id, i) => (
            <i key={id} className={i < g.lights ? 'lit' : ''} />
          ))}
        </div>
        <span>FEMME</span>
        <span>YOU</span>
        <b>{g.her}</b>
        <b>{g.you}</b>
        <em>100</em>
        <em>{g.max}</em>
      </div>
    </header>
  );
}

// Only trusted, bundled question markup is rendered as HTML. Responses stay plain text.
function Prompt({ item }: { item: Question }) {
  return <div className="q" dangerouslySetInnerHTML={{ __html: item.body }} />;
}
function Review({ item, attempt }: { item: Question; attempt?: string }) {
  const [open, setOpen] = useState(false);
  const proof = proofTypes.includes(item.type);
  return (
    <div className="explain">
      <button className="sub" type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? '收起解析' : '查看解析'}
      </button>
      {open && (
        <div className="answer">
          {attempt !== undefined && (
            <>
              <Prompt item={item} />
              <div className="attempt">你的作答 {attempt}</div>
            </>
          )}
          <span className={'anskey' + (proof ? ' code' : '')}>
            {proof ? '可行证明 ' : item.type === 'matrix' ? '可行构造 ' : '参考答案 '}
            {item.key}
          </span>
          <div dangerouslySetInnerHTML={{ __html: item.why }} />
        </div>
      )}
    </div>
  );
}
function AnswerField({ item }: { item: Question }) {
  const proof = proofTypes.includes(item.type);
  const attrs = {
    id: `fl-entry-${item.id}`,
    name: `paper-${item.id}`,
    required: true,
    autoComplete: 'off',
    spellCheck: false,
    'aria-label': item.title + '的答案',
  };
  return (
    <div className="work entry">
      {proof ? (
        <>
          <label htmlFor={attrs.id} className="format">
            {syntax}
          </label>
          <textarea {...attrs} rows={2} maxLength={1100} placeholder="填写证明" />
        </>
      ) : (
        <>
          <label
            htmlFor={attrs.id}
            className="format"
            dangerouslySetInnerHTML={{ __html: item.format || '填写数值，可用整数、有限小数或分数。' }}
          />
          {item.type === 'matrix' ? (
            <textarea {...attrs} rows={2} maxLength={1100} placeholder="填写矩阵" />
          ) : (
            <input {...attrs} type="text" maxLength={180} placeholder="填写答案" />
          )}
        </>
      )}
    </div>
  );
}
function Practice({ item, solved, onSolve }: { item: Question; solved: boolean; onSolve: () => void }) {
  const [open, setOpen] = useState(false);
  const [verdict, setVerdict] = useState<boolean | 'empty' | null>(null);
  const checked = typeof verdict === 'boolean';
  const guarded = proofTypes.includes(item.type) || item.type === 'matrix';
  function check(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get(`paper-${item.id}`) ?? '');
    if (!value.trim()) {
      setVerdict('empty');
      return;
    }
    const ok = passed(item, value);
    if (ok) onSolve();
    setVerdict(ok);
  }
  return (
    <article className="paper">
      <div className="meta">
        <span className={'ribbon r' + item.tier}>{captions[item.tier]}</span>
        <h3>{item.title}</h3>
        <span className="kind">
          第 {item.floor} 层 · {kindNames[item.type]}
        </span>
        {solved && <span className="tagged">✓ 答对</span>}
        <span className="risk">
          你答错 +{cost[item.tier][0]} 她选 +{cost[item.tier][1]}
        </span>
      </div>
      <Prompt item={item} />
      <div className="archive-actions">
        <button
          type="button"
          className="go"
          aria-expanded={open}
          onClick={() => {
            setVerdict(null);
            setOpen(!open);
          }}
        >
          {open ? '收起试答' : '试答'}
        </button>
        {(!guarded || checked) && <Review item={item} />}
      </div>
      {open && (
        <form onSubmit={check} onInput={() => setVerdict(null)}>
          <AnswerField item={item} />
          <div className="playrow">
            <span role="status">
              {verdict === 'empty' ? '请先作答。' : checked ? (verdict ? '答对了。' : '未通过。') : ''}
            </span>
            <button className="go" type="submit">
              核对
            </button>
          </div>
        </form>
      )}
    </article>
  );
}
function Gallery({ game }: { game: Game }) {
  return (
    <>
      <p className="desc">
        你的累计扣分决定卡牌强度。Ⅰ 为 0–34 分，Ⅱ 为 35–69 分，Ⅲ 从 70 分起。每种卡每回合可用一次。
      </p>
      {[0, 3].map((start) => (
        <section key={start}>
          <div className="floorhead">
            <h2>{start ? '七宗罪' : '常规技能'}</h2>
            <span className="summary">{start ? '从同一牌池抽取' : '做完一套题抽一张卡'}</span>
          </div>
          <div className="cardList">
            {skills.slice(start, start ? 10 : 3).map(([name, symbol, values], k) => (
              <div key={name} className={start ? 'ability sin' : 'ability'}>
                <div className="art" aria-hidden="true">
                  {symbol}
                </div>
                <div>
                  <h3>{name}</h3>
                  {values.map((text, j) => (
                    <div key={j} className={'line' + (rank(game) === j ? ' current' : '')}>
                      {strengths[j]} {text}
                    </div>
                  ))}
                  {k + start === 2 && <div className="alert">每次使用，上限永久减 3</div>}
                  {k + start === 4 && <div className="desc">按分差向上取整</div>}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
function Hand({ game: g, act }: PlayProps) {
  const [focus, setFocus] = useState<number | null>(null);
  const available = g.phase === 'pick' && !g.mine.length;
  const items = Array.from(new Set(g.hand));
  const level = rank(g);
  const selected = focus !== null && items.includes(focus) ? focus : null;
  return (
    <div className="holdings">
      <div className="summary">
        手牌 {g.hand.length} · 强度 {strengths[level]} · {available ? '选卷前可使用' : '洗乱后使用'}
      </div>
      <div className="cardsline">
        {items.map((i) => {
          const count = g.hand.filter((id) => id === i).length;
          return (
            <button
              type="button"
              key={i}
              className={'handitem' + (i >= 3 ? ' sin' : '')}
              aria-pressed={i === selected}
              onClick={() => setFocus(selected === i ? null : i)}
            >
              {skills[i][0]}
              {count > 1 ? ' ×' + count : ''}
              <small>{strengths[level]}</small>
            </button>
          );
        })}
      </div>
      {selected !== null && (
        <div className="handinfo">
          <span>
            {effect(selected, level)}。{available && reason(g, selected)}
          </span>
          {available && (
            <button
              type="button"
              className="go"
              disabled={!!reason(g, selected)}
              onClick={() => {
                act((draft) => playCard(draft, selected));
                setFocus(null);
              }}
            >
              使用{skills[selected][0]}
            </button>
          )}
        </div>
      )}
      {g.used.length > 0 && (
        <div className="activeinfo">已用 {g.used.map((id) => skills[id][0]).join('、')}</div>
      )}
      {available && (
        <div className="activeinfo" role="status">
          {g.message}
        </div>
      )}
    </div>
  );
}
function Table({ game: g, act }: PlayProps) {
  const deal = g.phase === 'deal';
  const [mixing, setMixing] = useState(false);
  return (
    <>
      <div className="desk">
        <div className="deskTop">
          <span>{deal ? '题面封存' : g.seen.length ? '预习后保留已翻开的试卷' : '已洗乱 · 位置未知'}</span>
          <span>
            {deal
              ? '答对 +0 · 答错按卷扣分'
              : '错扣档位 ' + g.pool.map((id) => '+' + risk(g, id)).join(' / ')}
          </span>
        </div>
        <div className={'dealgrid' + (mixing ? ' shuffling' : '')} inert={mixing}>
          {positions.map((name, i) => {
            const known = deal || g.seen.includes(i),
              chosen = g.mine.includes(i);
            if (known && !chosen) {
              const id = deal ? g.pool[i] : g.sealed[i],
                tier = book[id].tier;
              const content = (
                <>
                  <strong>{deal ? captions[tier] : name + ' · ' + captions[tier]}</strong>
                  <span className="loss">+{risk(g, id)}</span>
                  <small>她选 +{cost[tier][1] + g.rage}</small>
                </>
              );
              if (deal)
                return (
                  <div key={i} className="sheet" data-tier={tier}>
                    {content}
                  </div>
                );
              return (
                <button
                  type="button"
                  key={i}
                  className="sheet"
                  data-tier={tier}
                  disabled={g.peeks > 0}
                  aria-label={'选' + name + '卷'}
                  onClick={() => act((next) => selectPaper(next, i))}
                >
                  {content}
                </button>
              );
            }
            const label = chosen ? '已选' : (g.peeks > 0 ? '预习' : '选') + name + '卷';
            return (
              <button
                type="button"
                key={i}
                className="sheet blind"
                aria-label={label}
                disabled={chosen}
                onClick={() => act((next) => selectPaper(next, i))}
              >
                <span className="seal" aria-hidden="true">
                  {strengths[i]}
                </span>
                <strong>{label}</strong>
              </button>
            );
          })}
        </div>
      </div>
      {deal ? (
        <div className="playrow">
          <span className="left summary" role="status">
            {g.message || '确认后隐藏档次，三套题随机换位。'}
          </span>
          <button className="sub" type="button" disabled={!g.coins} onClick={() => act(replace)}>
            换一组 · 1 币
          </button>
          <button
            className="go"
            type="button"
            onClick={() => {
              if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                setMixing(true);
                window.setTimeout(() => setMixing(false), 520);
              }
              act(seal);
            }}
          >
            确认并洗乱
          </button>
        </div>
      ) : (
        <>
          <div className="turnText" role="status">
            {g.peeks
              ? '选一套卷预习，还能看 ' + g.peeks + ' 套。'
              : g.mine.length
                ? '再选一套，剩下的归卷王。'
                : g.need === 2
                  ? '你先选两套，她拿最后一套。'
                  : '你先选一套，卷王再从剩下的两套里选。'}
          </div>
          {g.peeks > 0 && g.seen.length > 0 && (
            <button
              className="sub"
              type="button"
              onClick={() =>
                act((d) => {
                  d.peeks = 0;
                })
              }
            >
              结束预习，开始选卷
            </button>
          )}
          {g.seen.map((slot) => (
            <section key={slot} className="answer">
              <div className="activeinfo">预习 · {positions[slot]}卷</div>
              <Prompt item={book[g.sealed[slot]]} />
            </section>
          ))}
          {g.shield > 0 && <div className="activeinfo">第一套答错的卷子少扣 {g.shield} 分。</div>}
        </>
      )}
      {!g.mine.length && <Hand game={g} act={act} />}
    </>
  );
}
function Exam({ game: g, submit }: { game: Game; submit: (answers: string[]) => void }) {
  const [message, setMessage] = useState('');
  const their = book[g.sealed[g.hers]];
  const handle = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const entries = g.mine.map((slot) => String(fd.get('paper-' + g.sealed[slot]) ?? ''));
    if (entries.some((s) => !s.trim())) {
      setMessage('请填完再交卷。');
      return;
    }
    submit(entries);
  };
  return (
    <form onSubmit={handle}>
      <p className="turnText">
        你选了{g.mine.map((i) => positions[i] + '卷').join('和')}，她选了{positions[g.hers]}
        卷。交卷后双方一起记分。
      </p>
      <p className="desc">
        她拿到{captions[their.tier]}卷，必扣 {cost[their.tier][1] + g.rage} 分。
        {g.bonus > 0 && '你全对时，她再扣 ' + g.bonus + ' 分。'}
        {g.shield > 0 &&
          (g.need === 1 ? '错扣已减 ' + g.shield + ' 分。' : '第一套答错的卷子少扣 ' + g.shield + ' 分。')}
      </p>
      {g.mine.map((slot) => {
        const item = book[g.sealed[slot]];
        const n = Math.max(1, risk(g, item.id) - (g.need === 1 ? g.shield : 0));
        return (
          <article className="inplay" key={slot}>
            <div className="qinfo">
              <span className={'ribbon r' + item.tier}>{captions[item.tier]}</span>
              <h3>
                {positions[slot]}卷 · {item.title}
              </h3>
              <span className="risk">
                答对 +0 {g.shield > 0 && g.need === 2 ? '错扣原值' : '答错'} +{n}
              </span>
            </div>
            <Prompt item={item} />
            <AnswerField item={item} />
          </article>
        );
      })}
      <div className="playrow">
        <span className="left summary">每回合只交一次卷，按最终答案计分。</span>
        <span role="alert" className="formerr">
          {message}
        </span>
        <button type="submit" className="go">
          {g.need === 2 ? '提交两套答案' : '交卷'}
        </button>
      </div>
    </form>
  );
}

function Settlement({ game: g, attempts, advance }: { game: Game; attempts: string[]; advance: () => void }) {
  const r = g.result;
  if (!r) return null;
  return (
    <>
      <div className="pageTitle" role="status">
        {r.outcome || (r.rows.every((row) => row.ok) ? '你答对了，零扣分' : '本回合已结算')}
      </div>
      <div className="outcomes">
        <div className="out">
          你<strong className={r.you ? 'plus' : ''}>+{r.you}</strong>
          <div>
            {r.rows
              .map((v, j) => positions[g.mine[j]] + '卷' + (v.ok ? '答对' : '答错') + ' +' + v.delta)
              .join('，')}
          </div>
        </div>
        <div className="out">
          卷王<strong className="plus">+{r.her}</strong>
          <div>
            {positions[g.hers]}卷 · {captions[book[g.sealed[g.hers]].tier]}
          </div>
        </div>
      </div>
      <div className="activeinfo">
        抽到手牌 {r.rows.map((v) => '「' + skills[v.card][0] + '」').join(' ')}
      </div>
      {r.burst && !r.done ? (
        <div className="alert">
          三灯亮齐，卷王发动「加试」。灯已清空，下回合每套答错多扣 10 分，答对仍为 0。
        </div>
      ) : (
        !r.done && <p className="desc">卷王已点亮 {g.lights} / 3 盏灯。</p>
      )}
      <div className="playrow">
        <button className="go" type="button" onClick={advance}>
          {r.done ? '再来一局' : '下一回合'}
        </button>
      </div>
      {r.rows.map((row, i) => (
        <div className="paper" key={row.id}>
          <h3>
            {book[row.id].title} · {row.ok ? '答对' : '答错'}
          </h3>
          <Review item={book[row.id]} attempt={attempts[i]} />
        </div>
      ))}
    </>
  );
}

export default function FemmeLibrary() {
  const [params] = useState(() => new URLSearchParams(window.location.search));
  const view = params.get('view');
  const requested = Number(params.get('floor'));
  const floor = Number.isInteger(requested) && requested > 0 && requested <= floors.length ? requested : null;
  const [game, setGame] = useState(() => newGame(floor ?? 8));
  const [tab, setTab] = useState<Mode>(
    view === 'examples' || view === 'catalog' ? 'catalog' : view === 'cards' ? 'cards' : 'match',
  );
  const [stage, setStage] = useState(view === 'examples' ? 0 : tab === 'catalog' ? (floor ?? 1) : game.floor);
  const [attempts, setAttempts] = useState<string[]>([]);
  const [solved, setSolved] = useState<Set<number>>(() => new Set());
  const locked = game.phase === 'pick' || game.phase === 'answer';
  const fresh = game.phase === 'deal' && game.turn === 1 && game.coins === 3;
  const mark = (ids: number[]) => setSolved((previous) => new Set([...previous, ...ids]));

  // Engine actions mutate only a detached draft. Random draws happen once in the
  // event handler, not in a React state updater that Strict Mode can run twice.
  const act: Action = (run) => {
    const next = structuredClone(game);
    run(next);
    setGame(next);
  };
  const submit = (entries: string[]) => {
    const next = structuredClone(game);
    if (!settle(next, entries) || !next.result) return;
    setAttempts(entries);
    mark(next.result.rows.filter((row) => row.ok).map((row) => row.id));
    setGame(next);
  };
  const advance = () => {
    setAttempts([]);
    if (game.result?.done) setGame(newGame(game.floor));
    else act(onward);
  };
  const caption =
    tab === 'catalog'
      ? stage
        ? '第 ' + stage + ' 层 · 题册'
        : '题型示例 · ' + examples.length + ' 种'
      : tab === 'cards'
        ? '技能卡 · 10 张'
        : '第 ' + game.floor + ' 层 · 第 ' + game.turn + ' 回合';
  return (
    <section id="femme-atelier" lang="zh-CN" aria-label="卷王女神的图书馆">
      <Header game={game} caption={caption} />
      <div className="bar">
        {(['match', 'catalog', 'cards'] as const).map((mode) => (
          <button
            type="button"
            key={mode}
            aria-pressed={tab === mode}
            disabled={mode === 'catalog' && locked}
            onClick={() => {
              if (mode === 'catalog' && tab === 'match') setStage(game.floor);
              setTab(mode);
            }}
          >
            {labels[mode]}
            {mode !== 'match' && <span>{mode === 'catalog' ? catalog.length : skills.length}</span>}
          </button>
        ))}
        <div className="counter" aria-live="polite">
          {tab === 'match'
            ? '代币 × ' + game.coins
            : tab === 'catalog'
              ? solved.size + ' / ' + catalog.length
              : '强度 ' + strengths[rank(game)]}
        </div>
      </div>
      {/* Keep draft fields mounted when inspecting cards. Never mount the answer library during a draw. */}
      <div className="folio" hidden={tab !== 'match'}>
        <div className="roundtop">
          {fresh ? (
            <select
              aria-label="选择对局楼层"
              value={game.floor}
              onChange={(event) => setGame(newGame(Number(event.target.value)))}
            >
              {floors.map((name, i) => (
                <option key={i} value={i + 1}>
                  第 {i + 1} 层 · {name}
                </option>
              ))}
            </select>
          ) : (
            <div className="pageTitle">
              第 {game.floor} 层 · {floors[game.floor - 1]}
            </div>
          )}
          <span className="summary">
            {fresh ? '双方从 0 开始，扣到 100 淘汰' : '第 ' + game.turn + ' 回合'}
          </span>
        </div>
        <div className="stephead">
          {phases.map((p, i) => (
            <span key={p}>
              {p === game.phase ? (
                <strong aria-current="step">
                  {i + 1} {steps[i]}
                </strong>
              ) : (
                i + 1 + ' ' + steps[i]
              )}
            </span>
          ))}
        </div>
        {game.hot && game.phase !== 'result' && (
          <div className="alert">加试生效 · 各套错扣已加 10，答对仍为 0。</div>
        )}
        {(game.phase === 'deal' || game.phase === 'pick') && <Table game={game} act={act} />}
        {game.phase === 'answer' && <Exam game={game} submit={submit} />}
        {game.phase === 'result' && <Settlement game={game} attempts={attempts} advance={advance} />}
        <details className="duel-rules">
          <summary>对局规则</summary>
          <p>
            选好楼层后，每回合出现三套题。你能先看到每套的扣分，换一组花一枚代币。确认后试卷会被洗乱，位置和题面一同隐藏。
          </p>
          <p>
            第一次选卷前可以用手牌。你先选，卷王从剩下的卷子里选一套。双方选好后开卷，你必须提交答案才会结算。使用「内卷」时，两套题分别判分。
          </p>
          <p>你答对不扣分，答错按卷扣分。卷王每套必扣少量分。先达到各自上限的人淘汰，同时达到算平局。</p>
          <p>
            每做完一套题抽一张卡，扣分越多，卡牌越强。卷王每做完一套点亮一盏灯，三灯亮齐会立即清空，下轮每套答错额外扣
            10 分。
          </p>
        </details>
      </div>
      {tab === 'cards' && (
        <div className="folio">
          <Gallery game={game} />
        </div>
      )}
      {tab === 'catalog' && !locked && (
        <>
          <nav className="picker" aria-label="选择题册楼层">
            {floors.map((name, i) => (
              <button
                type="button"
                key={i}
                aria-pressed={stage === i + 1}
                aria-label={'第 ' + (i + 1) + ' 层，' + name}
                onClick={() => setStage(i + 1)}
              >
                {i + 1}
              </button>
            ))}
          </nav>
          <div className="folio">
            <div className="floorhead">
              <h2>{stage ? '第 ' + stage + ' 层 ' + floors[stage - 1] : '题型示例'}</h2>
              <span className="summary">练习不计分，不发牌</span>
              <button
                className="sub example-switch"
                type="button"
                aria-pressed={!stage}
                onClick={() => setStage(stage ? 0 : game.floor)}
              >
                {stage ? '查看全部 ' + examples.length + ' 种题型' : '回到对局楼层'}
              </button>
              {stage > 0 && fresh && (
                <button
                  className="go"
                  type="button"
                  onClick={() => {
                    if (game.floor !== stage) setGame(newGame(stage));
                    setTab('match');
                  }}
                >
                  用本层开局
                </button>
              )}
            </div>
            {(stage ? papersOn(stage) : examples).map((item) => (
              <Practice
                key={item.id}
                item={item}
                solved={solved.has(item.id)}
                onSolve={() => mark([item.id])}
              />
            ))}
          </div>
        </>
      )}
      {tab === 'match' && (
        <div className="notes">每套题抽一张卡。卷王三灯亮齐后，下轮加试。双方同时达到上限算平局。</div>
      )}
    </section>
  );
}
