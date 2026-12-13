import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMathTokens, toAccessibleMathText } from './math-text-parser';

test('parseMathTokens eliminates U+20D7 combining arrows and converts to clean vec tokens', () => {
  const tokens = parseMathTokens('B\u20d7_ext Field · Lenz B\u20d7_ind / Coil · v\u20d7 · F\u20d7_brake');
  // Zero U+20D7 anywhere in emitted token strings
  for (const t of tokens) {
    const serialized = JSON.stringify(t);
    assert.equal(serialized.includes('\u20d7'), false, `Found leaked U+20D7 in ${serialized}`);
  }
  const vecs = tokens.filter((t) => t.type === 'vec');
  assert.equal(vecs.length, 4);
  assert.deepEqual(vecs[0], { type: 'vec', base: 'B', sub: 'ext', sup: undefined });
  assert.deepEqual(vecs[1], { type: 'vec', base: 'B', sub: 'ind', sup: undefined });
  assert.deepEqual(vecs[2], { type: 'vec', base: 'v', sub: undefined, sup: undefined });
  assert.deepEqual(vecs[3], { type: 'vec', base: 'F', sub: 'brake', sup: undefined });
});

test('parseMathTokens parses subscripts, superscripts, and combined sub+sup notation cleanly', () => {
  const tokens = parseMathTokens('L_sol = μ_core N^2 A / ℓ · Q_0^2/(2C) = ½ L I_max^2 · t = 0^+ · e^{-t/τ} · e^(−t/τ)');
  const syms = tokens.filter((t) => t.type === 'symbol');
  assert.ok(syms.some((s) => s.base === 'L' && s.sub === 'sol'));
  assert.ok(syms.some((s) => s.base === 'μ' && s.sub === 'core'));
  assert.ok(syms.some((s) => s.base === 'N' && s.sup === '2'));
  assert.ok(syms.some((s) => s.base === 'Q' && s.sub === '0' && s.sup === '2'));
  assert.ok(syms.some((s) => s.base === 'I' && s.sub === 'max' && s.sup === '2'));
  assert.ok(syms.some((s) => s.base === '0' && s.sup === '+'));
  assert.ok(syms.some((s) => s.base === 'e' && s.sup === '-t/τ'));
  assert.ok(syms.some((s) => s.base === 'e' && s.sup === '−t/τ'));

  // Zero stray underscores in text tokens
  for (const t of tokens) {
    if (t.type === 'text') {
      assert.equal(t.value.includes('_'), false, `Unexpected raw underscore in "${t.value}"`);
      assert.equal(t.value.includes('^'), false, `Unexpected raw caret in "${t.value}"`);
    }
  }
});

test('parseMathTokens handles vector integrals, compound subscripts, and scientific notation', () => {
  const tokens = parseMathTokens('∮ \\vec{E} · d\\vec{ℓ} = −dΦ_B/dt · I_max,B / I_max,A · 10^{-3} H');
  assert.ok(tokens.some((t) => t.type === 'vec' && t.base === 'E'));
  assert.ok(tokens.some((t) => t.type === 'vec' && t.base === 'ℓ'));
  assert.ok(tokens.some((t) => t.type === 'symbol' && t.base === 'Φ' && t.sub === 'B'));
  assert.ok(tokens.some((t) => t.type === 'symbol' && t.base === 'I' && t.sub === 'max,B'));
  assert.ok(tokens.some((t) => t.type === 'symbol' && t.base === '10' && t.sup === '-3'));

  const accessible = toAccessibleMathText('\\vec{B}_{ext} and Φ_B');
  assert.equal(accessible, 'B ext and Φ B');
});
