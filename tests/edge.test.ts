import test from 'node:test';
import assert from 'node:assert/strict';
import { planShards } from '../src/split.ts';

test('planShards returns no plans for empty input', () => {
  assert.deepEqual(planShards([], 4), []);
});

test('planShards keeps oversized records intact', () => {
  const huge = 'x'.repeat(500);
  const plans = planShards(['a'.repeat(10), huge, 'b'.repeat(10)], 3);
  assert.equal(plans.length, 3);
  assert.deepEqual(plans.map((plan) => plan.lines.length), [1, 1, 1]);
  assert.equal(plans[1].lines[0], huge);
});
