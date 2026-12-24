// The scenery of the houses (src/js/ui/scenery.js), without a screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../tools/files.mjs';

const nothing = () => {};
const { moon } = new Function('window', 'document', 'calmMotion', 'PetPlay', 'Clock', read('src/js/ui/scenery.js') + '\n;return { moon };')(
  { addEventListener: nothing }, { fonts: { addEventListener: nothing } }, () => false, {}, {});

test('the moon finds a clear place at the top or stays out, whatever is written over the scene', () => {
  const at = (no, base) => {
    const seen = [];
    moon({ w: 195, no, s: (_, x, y) => seen.push(['big', x, y]), o: (x, y) => seen.push(['small', x, y]), r: nothing }, 150, base);
    return seen[0];
  };
  for (let base = 10; base <= 46; base++) { // with 18 and 26 it used to look at the same place forever
    assert.deepEqual(at([], base), ['big', 150, base]);
    assert.equal(at([[0, 0, 195, 90]], base), undefined, 'no room at all');
    const [size, x] = at([[100, 0, 195, 90]], base);
    assert.ok(size === 'big' && x + 22 <= 100, 'beside what is written');
  }
});
