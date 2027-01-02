// Global text colorization utilities for Neural Connection
// Ensures ALL chess piece names/letters use tier colors, and general text is semantically colored
import React from 'react';

import { pieceClasses } from '@/game/chess/catalog';
export const pieceTierColorMap: Record<string,string> = pieceClasses;

// All searchable piece names, sorted longest-first for greedy matching
const PIECE_NAMES = Object.keys(pieceTierColorMap).filter(k => /[\u4e00-\u9fff]/.test(k));
PIECE_NAMES.sort((a, b) => b.length - a.length);

// Single letters that are piece codes (exclude common words)
const PIECE_LETTERS = Object.keys(pieceTierColorMap).filter(
  k => /^[a-zA-Z]$/.test(k) && !['a', 'A', 'i', 'I'].includes(k)
);

// Two-letter codes
const PIECE_CODES = Object.keys(pieceTierColorMap).filter(k => /^[a-zA-Z]{2}$/.test(k));

// ===== CORE: colorizePieces =====
// Scans ANY text and colors ALL piece names/letters with their tier colors
export function colorizePieces(text: string): React.ReactNode[] {
  if (!text) return [];
  const parts: React.ReactNode[] = [];
  let key = 0;
  let i = 0;

  while (i < text.length) {
    let matched = false;

    // 1. Try 2-letter codes first (IW, IZ)
    const two = text.substring(i, i + 2);
    if (PIECE_CODES.includes(two)) {
      const color = pieceTierColorMap[two];
      parts.push(
        <span key={key++} className={`${color} font-bold`}>{two}</span>
      );
      i += 2;
      continue;
    }

    // 2. Try Chinese piece names (longest first)
    for (const name of PIECE_NAMES) {
      if (text.substring(i, i + name.length) === name) {
        const color = pieceTierColorMap[name];
        parts.push(
          <span key={key++} className={`${color} font-medium`}>{name}</span>
        );
        i += name.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    // 3. Try single letters
    const one = text[i];
    if (PIECE_LETTERS.includes(one)) {
      const color = pieceTierColorMap[one];
      parts.push(
        <span key={key++} className={`${color} font-bold`}>{one}</span>
      );
      i += 1;
      continue;
    }

    // 4. Numbers (with optional units) → gold
    if (/\d/.test(one)) {
      let numStr = one;
      let j = i + 1;
      while (j < text.length && (/[\d.%°²³₀₁₂₃₄₅₆₇₈₉]/.test(text[j]) || /[格回合次级枚个条]+/.test(text[j]))) {
        numStr += text[j];
        j++;
      }
      parts.push(<span key={key++} className="text-nc-gold font-medium">{numStr}</span>);
      i = j;
      continue;
    }

    // 5. Default: push plain char
    parts.push(one);
    i += 1;
  }

  return parts;
}

// ===== colorizePiecesMultiline =====
// Handles text with newlines (preserves line breaks)
export function colorizePiecesMultiline(text: string): React.ReactNode[] {
  if (!text) return [];
  const lines = text.split('\n');
  const result: React.ReactNode[] = [];
  let key = 0;

  lines.forEach((line, idx) => {
    if (idx > 0) result.push(<br key={`br-${key++}`} />);
    result.push(
      <span key={`line-${key++}`}>{colorizePieces(line)}</span>
    );
  });

  return result;
}

// ===== SEMANTIC COLOR MAPS =====

// Cheese colors
const CHEESE_NAMES: Record<string, string> = {
  '黄奶酪': 'text-amber-400',
  '橙奶酪': 'text-orange-400',
  '蓝奶酪': 'text-blue-400',
  '紫奶酪': 'text-purple-400',
  '黑奶酪': 'text-gray-400',
  '变形奶酪': 'text-pink-400',
};
const CHEESE_CODES: Record<string, string> = {
  'CY': 'text-amber-400',
  'CO': 'text-orange-400',
  'CB': 'text-blue-400',
  'CP': 'text-purple-400',
  'CK': 'text-gray-400',
  'CM': 'text-pink-400',
};

// ===== FULL COLORIZE: pieces + semantics =====
export function fullColorize(text: string): React.ReactNode[] {
  if (!text) return [];
  const parts: React.ReactNode[] = [];
  let key = 0;
  let i = 0;

  while (i < text.length) {
    let matched = false;

    // 1. Chess piece names (Chinese, longest first)
    for (const name of PIECE_NAMES) {
      if (text.substring(i, i + name.length) === name) {
        const color = pieceTierColorMap[name];
        parts.push(<span key={key++} className={`${color} font-medium`}>{name}</span>);
        i += name.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    // 2. Two-letter codes (IW, IZ)
    const two = text.substring(i, i + 2);
    if (PIECE_CODES.includes(two)) {
      parts.push(<span key={key++} className={`${pieceTierColorMap[two]} font-bold`}>{two}</span>);
      i += 2;
      continue;
    }

    // 3. Single letters
    const one = text[i];
    if (PIECE_LETTERS.includes(one)) {
      parts.push(<span key={key++} className={`${pieceTierColorMap[one]} font-bold`}>{one}</span>);
      i += 1;
      continue;
    }

    // 4. Cheese names
    for (const [cheese, color] of Object.entries(CHEESE_NAMES)) {
      if (text.substring(i, i + cheese.length) === cheese) {
        parts.push(<span key={key++} className={`${color} font-medium`}>{cheese}</span>);
        i += cheese.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    // 5. Cheese codes
    for (const [code, color] of Object.entries(CHEESE_CODES)) {
      if (text.substring(i, i + code.length) === code) {
        parts.push(<span key={key++} className={`${color} font-bold`}>{code}</span>);
        i += code.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    // 6. Numbers (with units) → gold
    if (/\d/.test(one)) {
      let numStr = one;
      let j = i + 1;
      while (j < text.length && (/[\d.%°²³₀₁₂₃₄₅₆₇₈₉]/.test(text[j]) || /[格回合次级枚个条次]+/.test(text[j]))) {
        numStr += text[j];
        j++;
      }
      parts.push(<span key={key++} className="text-nc-gold font-medium">{numStr}</span>);
      i = j;
      continue;
    }

    // 7. Math symbols
    const mathSymbols: Record<string, string> = {
      '∫': 'text-nc-cyan', '₀': 'text-nc-gold', '₁': 'text-nc-gold', '₂': 'text-nc-gold',
      '₃': 'text-nc-gold', '₄': 'text-nc-gold', '₅': 'text-nc-gold', '⌊': 'text-nc-gold',
      '⌋': 'text-nc-gold', 'Γ': 'text-nc-gold', 'γ': 'text-nc-gold', '∞': 'text-nc-gold',
      '∧': 'text-nc-violet', '∨': 'text-nc-violet', '×': 'text-nc-gold', '÷': 'text-nc-gold',
      '√': 'text-nc-gold', '±': 'text-nc-gold', '≤': 'text-nc-gold', '≥': 'text-nc-gold',
      '≠': 'text-nc-gold', '≈': 'text-nc-gold', 'π': 'text-nc-gold', 'μ': 'text-nc-gold',
      'σ': 'text-nc-gold', 'δ': 'text-nc-gold', 'Σ': 'text-nc-gold', '∂': 'text-nc-gold',
      '→': 'text-nc-text-secondary', '←': 'text-nc-text-secondary', '↑': 'text-nc-text-secondary', '↓': 'text-nc-text-secondary',
    };
    if (mathSymbols[one]) {
      parts.push(<span key={key++} className={`${mathSymbols[one]} font-medium`}>{one}</span>);
      i += 1;
      continue;
    }

    // 8. Default
    parts.push(one);
    i += 1;
  }

  return parts;
}

// ===== MULTILINE FULL COLORIZE =====
export function fullColorizeMultiline(text: string): React.ReactNode[] {
  if (!text) return [];
  const lines = text.split('\n');
  const result: React.ReactNode[] = [];
  let key = 0;

  lines.forEach((line, idx) => {
    if (idx > 0) result.push(<br key={`br-${key++}`} />);
    result.push(<span key={`line-${key++}`}>{fullColorize(line)}</span>);
  });

  return result;
}
