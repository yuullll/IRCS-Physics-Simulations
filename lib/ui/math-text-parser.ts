// Deterministic mathematical text tokenizer for standard textbook notation.
// Eliminates combining arrow U+20D7 artifacts and code-style `_` / `^` formatting.

export type MathToken =
  | { type: 'text'; value: string }
  | { type: 'vec'; base: string; sub?: string; sup?: string }
  | { type: 'symbol'; base: string; sub?: string; sup?: string };

const COMBINING_ARROW = '\u20d7';

// Normalize common ASCII math shorthand & sanitize any combining arrow U+20D7 into \vec{...}
function normalizeMathInput(raw: string): string {
  let s = raw;
  // Convert any base char + U+20D7 (e.g. "B", "ℓ", "τ") into explicit \vec{X}
  s = s.replace(/([A-Za-zℓτΦℰωμrnvBFEAd])(\u20d7+)/g, (_m, ch: string) => `\\vec{${ch}}`);
  // Strip any stray orphaned combining arrows just in case
  s = s.replace(new RegExp(COMBINING_ARROW, 'g'), '');
  // Convert Unicode subscript/superscript clusters after a subscriptable/superscriptable math symbol
  // Leave clean Unicode math symbols intact (×, ·, −, ±, ≤, ≥, ≡, √, ∞, π, θ, φ, ω, τ, μ, ε, Φ, ℰ, ℓ, ∮, ∫)
  s = s.replace(/<=>/g, '⇔').replace(/<->/g, '↔').replace(/->/g, '→');
  s = s.replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/!=/g, '≠');
  return s;
}

function readScript(src: string, startIndex: number): { value: string; nextIndex: number } | null {
  if (startIndex >= src.length) return null;
  if (src[startIndex] === '{') {
    const closeIdx = src.indexOf('}', startIndex + 1);
    if (closeIdx !== -1) {
      return { value: src.slice(startIndex + 1, closeIdx), nextIndex: closeIdx + 1 };
    }
  }
  // Support parenthesized superscripts like e^(-t/τ) or e^(−2t/τ)
  if (src[startIndex] === '(' && startIndex > 0 && src[startIndex - 1] === '^') {
    const closeIdx = src.indexOf(')', startIndex + 1);
    if (closeIdx !== -1) {
      return { value: src.slice(startIndex + 1, closeIdx), nextIndex: closeIdx + 1 };
    }
  }
  // Unbraced script token: letters, digits, ⊥, ∥, +, -, comma when followed by A/B/0-9 (e.g. max,B)
  const slice = src.slice(startIndex);
  const m = slice.match(/^([A-Za-z0-9⊥∥₀₁₂₃₄₅₆₇₈₉]+(?:,[A-Za-z0-9]+)?|[+-](?![A-Za-z0-9])|[+-][A-Za-z0-9/τ]+)/);
  if (!m) return null;
  // Prevent eating a trailing operator like "- " in "I_0 - 1"
  let val = m[1];
  if ((val === '+' || val === '-') && startIndex > 0 && src[startIndex - 1] === '_') {
    return null;
  }
  // Trim trailing '+' or '-' unless it's a superscript like 0^+ or 0^-
  if (src[startIndex - 1] === '_' && /[+-]$/.test(val)) {
    val = val.slice(0, -1);
    if (!val) return null;
  }
  return { value: val, nextIndex: startIndex + val.length };
}

/**
 * Parses a human-readable physics string into structured math tokens supporting:
 * - Vector notation: \vec{B}, \vec{B}_ext, \vec{F}_{brake}, B_ext (auto-sanitized)
 * - Subscripts: Φ_B, L_sol, μ_core, R_eq, U_L, E_th, v_T, I_max,B, C_{eq}, (dI/dt)_0
 * - Superscripts: x^2, Q_0^2, I_max^2, e^{-t/τ}, 10^{-3}, 0^+, d^2q/dt^2
 */
export function parseMathTokens(raw: string): MathToken[] {
  const src = normalizeMathInput(raw);
  const tokens: MathToken[] = [];
  let textBuf = '';
  let i = 0;

  const flushText = () => {
    if (textBuf.length > 0) {
      tokens.push({ type: 'text', value: textBuf });
      textBuf = '';
    }
  };

  while (i < src.length) {
    // 1. Explicit \vec{...} with optional _sub and ^sup
    if (src.startsWith('\\vec{', i)) {
      const closeIdx = src.indexOf('}', i + 5);
      if (closeIdx !== -1) {
        flushText();
        const base = src.slice(i + 5, closeIdx);
        let j = closeIdx + 1;
        let sub: string | undefined;
        let sup: string | undefined;

        for (let pass = 0; pass < 2; pass++) {
          if (src[j] === '_' && !sub) {
            const res = readScript(src, j + 1);
            if (res) {
              sub = res.value;
              j = res.nextIndex;
            }
          } else if (src[j] === '^' && !sup) {
            const res = readScript(src, j + 1);
            if (res) {
              sup = res.value;
              j = res.nextIndex;
            }
          }
        }

        tokens.push({ type: 'vec', base, sub, sup });
        i = j;
        continue;
      }
    }

    // 2. Base math token followed immediately by `_` or `^`
    // Match single math symbol (Latin/Greek/digit/closing paren/bar `|`) or `dΦ`/`dℓ`/`dA`/`10`
    const nextChar = src[i];
    const peek1 = src[i + 1];

    // Check multi-char bases `10^...` or `dΦ_B`
    if (
      src.startsWith('10^', i) &&
      (i === 0 || !/[A-Za-z0-9]/.test(src[i - 1]))
    ) {
      const res = readScript(src, i + 3);
      if (res) {
        flushText();
        tokens.push({ type: 'symbol', base: '10', sup: res.value });
        i = res.nextIndex;
        continue;
      }
    }

    if (
      (peek1 === '_' || peek1 === '^') &&
      /[A-Za-z0-9ΦℰμτΩωεθΔφℓ|)\]]/.test(nextChar)
    ) {
      // Avoid transforming snake_case code identifiers (2+ lowercase letters immediately before `_`)
      const prevChar = i > 0 ? src[i - 1] : '';
      const looksLikeSnakeWord =
        peek1 === '_' && /[a-z]/.test(prevChar) && /[a-z]/.test(nextChar) && nextChar !== 'd';

      if (!looksLikeSnakeWord) {
        let j = i + 1;
        let sub: string | undefined;
        let sup: string | undefined;

        for (let pass = 0; pass < 2; pass++) {
          if (src[j] === '_' && !sub) {
            const res = readScript(src, j + 1);
            if (res) {
              sub = res.value;
              j = res.nextIndex;
            }
          } else if (src[j] === '^' && !sup) {
            const res = readScript(src, j + 1);
            if (res) {
              sup = res.value;
              j = res.nextIndex;
            }
          }
        }

        if (sub !== undefined || sup !== undefined) {
          flushText();
          tokens.push({ type: 'symbol', base: nextChar, sub, sup });
          i = j;
          continue;
        }
      }
    }

    textBuf += src[i];
    i += 1;
  }

  flushText();
  return tokens;
}

/**
 * Strips any U+20D7 combining arrows for plain-text accessibility labels (aria-label, SVG title).
 */
export function toAccessibleMathText(raw: string): string {
  return raw
    .replace(/\\vec\{([^}]+)\}/g, '$1')
    .replace(new RegExp(COMBINING_ARROW, 'g'), '')
    .replace(/([A-Za-zΦℰμτΩωε])_\{([^}]+)\}/g, '$1 $2')
    .replace(/([A-Za-zΦℰμτΩωε])_([A-Za-z0-9]+)/g, '$1 $2');
}
