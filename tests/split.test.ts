import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { planShards, splitJsonl } from '../src/split.ts';

const record = (id: number, kind: string): string => JSON.stringify({ id, kind });

test('planShards preserves order and uses every non-empty line', () => {
  const lines = [
    record(1, 'abi'),
    record(2, 'bytecode'),
    record(3, 'metadata'),
    record(4, 'storage'),
    record(5, 'events'),
  ];
  const plans = planShards(lines, 3);
  assert.equal(plans.length, 3);
  assert.deepEqual(plans.flatMap((plan) => plan.lines), lines);
  const plannedBytes = plans.reduce((sum, plan) => sum + plan.bytes, 0);
  const inputBytes = lines.reduce((sum, line) => sum + Buffer.byteLength(line + '\n', 'utf8'), 0);
  assert.equal(plannedBytes, inputBytes);
});

test('planShards limits output when records are fewer than shards', () => {
  const plans = planShards([record(1, 'abi'), record(2, 'abi')], 5);
  assert.equal(plans.length, 2);
});

test('planShards rejects invalid shard counts', () => {
  assert.throws(() => planShards([record(1, 'abi')], 0), /positive integer/);
  assert.throws(() => planShards([record(1, 'abi')], 1.5), /positive integer/);
});

test('splitJsonl writes numbered shard files and ignores blank lines', () => {
  const root = mkdtempSync(join(tmpdir(), 'jsplit-'));
  try {
    const input = join(root, 'input.jsonl');
    const outDir = join(root, 'parts');
    const body = `${record(1, 'abi')}\n\n${record(2, 'abi')}\n${record(3, 'abi')}\n`;
    writeFileSync(input, body, 'utf8');
    const summary = splitJsonl({ inputPath: input, outDir, shards: 2 });
    assert.equal(summary.shards, 2);
    assert.equal(summary.files.length, 2);
    const names = readdirSync(outDir).sort();
    assert.deepEqual(names, ['part-0001.jsonl', 'part-0002.jsonl']);
    const combined = names.map((name) => readFileSync(join(outDir, name), 'utf8')).join('');
    const expected = `${record(1, 'abi')}\n${record(2, 'abi')}\n${record(3, 'abi')}\n`;
    assert.equal(combined, expected);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
