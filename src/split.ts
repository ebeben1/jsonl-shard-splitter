import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export interface SplitOptions {
  inputPath: string;
  outDir: string;
  shards: number;
}

export interface ShardPlan {
  lines: string[];
  bytes: number;
}

export interface SplitSummary {
  shards: number;
  totalBytes: number;
  files: string[];
}

const NEWLINE = '\n';

function nonEmptyLines(text: string): string[] {
  const lines = text.split(/\r?\n/);
  if (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }
  return lines.filter((line) => line.length > 0);
}

export function planShards(lines: string[], shardCount: number): ShardPlan[] {
  if (!Number.isInteger(shardCount) || shardCount < 1) {
    throw new Error('shardCount must be a positive integer');
  }
  const entries = lines
    .filter((line) => line.length > 0)
    .map((line) => ({ line, bytes: Buffer.byteLength(line + NEWLINE, 'utf8') }));
  const targetCount = Math.min(shardCount, entries.length);
  if (targetCount === 0) {
    return [];
  }
  let remainingBytes = entries.reduce((sum, entry) => sum + entry.bytes, 0);
  let remainingShards = targetCount;
  let currentLines: string[] = [];
  let currentBytes = 0;
  const plans: ShardPlan[] = [];
  for (const entry of entries) {
    const target = Math.ceil(remainingBytes / remainingShards);
    const shouldFlush =
      currentLines.length > 0 &&
      currentBytes + entry.bytes > target &&
      remainingShards > 1;
    if (shouldFlush) {
      plans.push({ lines: currentLines, bytes: currentBytes });
      remainingBytes -= currentBytes;
      remainingShards -= 1;
      currentLines = [];
      currentBytes = 0;
    }
    currentLines.push(entry.line);
    currentBytes += entry.bytes;
  }
  if (currentLines.length > 0) {
    plans.push({ lines: currentLines, bytes: currentBytes });
  }
  return plans;
}

export function splitJsonl(options: SplitOptions): SplitSummary {
  const text = readFileSync(options.inputPath, 'utf8');
  const plans = planShards(nonEmptyLines(text), options.shards);
  mkdirSync(options.outDir, { recursive: true });
  const files = plans.map((plan, index) => {
    const name = `part-${String(index + 1).padStart(4, '0')}.jsonl`;
    const target = join(options.outDir, name);
    const body = plan.lines.map((line) => line + NEWLINE).join('');
    writeFileSync(target, body, 'utf8');
    return target;
  });
  return {
    shards: files.length,
    totalBytes: plans.reduce((sum, plan) => sum + plan.bytes, 0),
    files,
  };
}
