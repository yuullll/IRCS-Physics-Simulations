import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UNIT_SHOWCASE_COPY,
  computeScrollProgress,
  computeShowcaseLayerTransform,
  computeTargetScrollTop,
} from './showcase-data';

test('UNIT_SHOWCASE_COPY covers all 13 AP Physics C units with concise editorial copy', () => {
  for (let u = 1; u <= 13; u++) {
    const entry = UNIT_SHOWCASE_COPY[u];
    assert.ok(entry, `Missing showcase copy for Unit ${u}`);
    assert.equal(entry.unitNumber, u);
    assert.ok(entry.headline.length >= 16 && entry.headline.length <= 54, `Headline length for Unit ${u}`);
    assert.ok(entry.overview.length >= 70 && entry.overview.length <= 240, `Overview length for Unit ${u}`);
    assert.ok(entry.interactionCue.length > 8, `Missing interaction cue for Unit ${u}`);
    assert.ok(entry.ctaLabel.startsWith('Open '), `Expected active-voice CTA for Unit ${u}`);
  }
});

test('computeScrollProgress and computeTargetScrollTop round-trip cleanly across unit indices', () => {
  const trackTop = 1200;
  const viewportHeight = 900;
  const unitCount = 7;
  const trackHeight = 7 * 1050; // 7350

  // Before track clamps to 0
  const before = computeScrollProgress(400, trackTop, trackHeight, viewportHeight, unitCount);
  assert.equal(before.progress, 0);
  assert.equal(before.activeIndex, 0);

  // Every unit target scrollTop maps back to its exact index
  for (let i = 0; i < unitCount; i++) {
    const target = computeTargetScrollTop(i, trackTop, trackHeight, viewportHeight, unitCount);
    const result = computeScrollProgress(target, trackTop, trackHeight, viewportHeight, unitCount);
    assert.equal(result.activeIndex, i);
    assert.ok(Math.abs(result.progress - i) < 1e-6);
  }

  // Past end clamps to last unit
  const after = computeScrollProgress(99999, trackTop, trackHeight, viewportHeight, unitCount);
  assert.equal(after.activeIndex, unitCount - 1);
  assert.equal(after.normalized, 1);
});

test('computeShowcaseLayerTransform produces full focus at delta=0, smooth crossfade, and respects reducedMotion', () => {
  const focused = computeShowcaseLayerTransform(2, 2.0, false);
  assert.equal(focused.visible, true);
  assert.equal(focused.interactive, true);
  assert.equal(focused.textOpacity, 1);
  assert.equal(focused.stageOpacity, 1);
  assert.equal(focused.stageScale, 1);
  assert.equal(focused.textTranslateY, 0);

  const far = computeShowcaseLayerTransform(0, 2.5, false);
  assert.equal(far.visible, false);
  assert.equal(far.interactive, false);
  assert.equal(far.stageOpacity, 0);

  // Midpoint transition: entering unit approaches from below (+translateY), departing moves up (-translateY)
  const departing = computeShowcaseLayerTransform(1, 1.4, false);
  const entering = computeShowcaseLayerTransform(2, 1.4, false);
  assert.ok(departing.textTranslateY < 0);
  assert.ok(entering.textTranslateY > 0);
  assert.ok(departing.stageOpacity > 0 && departing.stageOpacity < 1);
  assert.ok(entering.stageOpacity > 0 && entering.stageOpacity < 1);

  // Reduced motion snaps cleanly with zero parallax translation
  const rmActive = computeShowcaseLayerTransform(3, 3.2, true);
  const rmInactive = computeShowcaseLayerTransform(3, 3.7, true);
  assert.equal(rmActive.visible, true);
  assert.equal(rmActive.textTranslateY, 0);
  assert.equal(rmActive.stageScale, 1);
  assert.equal(rmInactive.visible, false);
  assert.equal(rmInactive.interactive, false);
});
