import assert from 'node:assert/strict';
import { decideV4OnlineDefault } from './v4-d0238-default-placement.js';

function simulate(categories, restartAfter = -1) {
  let state = {};
  return categories.map((category, index) => {
    if (index === restartAfter) state = JSON.parse(JSON.stringify(state));
    const rank = index + 1;
    const prior = state[category] ?? { placedCount: 0, lastDefaultRank: null };
    const result = decideV4OnlineDefault({ category, rank, ...prior });
    if (result.shouldDefault) {
      state[category] = { placedCount: prior.placedCount + 1, lastDefaultRank: rank };
    }
    return { rank, category, ...result };
  });
}

const source = [...Array(500).fill('on_time'), ...Array(167).fill('frequently_late')];
const result = simulate(source);
assert.deepEqual(result.filter(row => row.shouldDefault).map(row => row.rank), [500, 501, 584, 667]);
assert.equal(result[500].remainingDebt, 5);
assert.equal(result[501].remainingDebt, 5);
assert.equal(result[583].remainingDebt, 5);
assert.equal(result[82].fractionalRemainderPer1000, 166);
assert.deepEqual(simulate(source, 540), result);
assert.deepEqual(simulate(source.slice(0, 499)), result.slice(0, 499));
assert.throws(() => decideV4OnlineDefault({
  category: 'frequently_late', rank: 83, placedCount: 1, lastDefaultRank: 82,
}), /exceed/);
console.log('D-0238 online placement regression: PASS');
