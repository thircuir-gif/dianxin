const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const page = fs.readFileSync(process.env.STUDIO_PAGE || path.join(__dirname, '..', 'index.html'), 'utf8');
const core = page.split('<script id="core">')[1].split('</script>')[0];
const DS = Function(core.replace('return { build, plan,', 'return { model, build, plan,') + ';return DS;')();
const p = { ...DS.defaults('xlb'), seed: 5, pour: false };

test('Fine and Very fine resolve the capture grid regardless of scale', () => {
  for (const scale of [.5, 1, 1.7]) for (const dia of [28, 50, 81]) {
    const q = { ...p, scale, dia };
    assert.ok(DS.exportStep(q, '0.3') <= DS.stepOf(q, true));
    assert.ok(DS.exportStep(q, '0.22') < DS.exportStep(q, '0.3'));
    assert.equal(DS.exportStep(q, '0.45'), .45);
  }
});

test('the last pinch is confined to the knot and preserves the outer folds', () => {
  DS.TYPES.control = DS.TYPES.xlb;
  const knot = DS.model(p), plain = DS.model({ ...p, type: 'control' });
  let shifted = 0;
  for (const r of [3.5, 14, 19]) for (let i = 0; i < 36; i++) {
    const a = i * Math.PI / 18, x = r * Math.cos(a), y = r * Math.sin(a);
    knot.col(x, y); plain.col(x, y);
    const diff = Math.abs(knot.at(30) - plain.at(30));
    if (r === 3.5 && diff > .05) shifted++;
    if (r > 10) assert.ok(diff < .0001);
  }
  assert.ok(shifted >= 8);
});

test('a strongly pulled knot continues above the 9 mm dome cutoff', () => {
  const q = { ...p, peak: 14, open: 0, knot: 1, depth: 3 };
  const m = DS.build(q, { h: .38, check: true, keep: true });
  assert.ok(m.info.size[2] > q.hgt + 11);
  assert.equal(m.info.open, 0);
  assert.equal(m.info.catches, 0);
  const blocks = DS.molds(m.E);
  assert.deepEqual(blocks.map(b => b.name), ['top', 'bottom']);
  for (const block of blocks) {
    assert.equal(block.step, .38);
    assert.ok(block.volume > 0 && block.pos.every(Number.isFinite));
  }
});
