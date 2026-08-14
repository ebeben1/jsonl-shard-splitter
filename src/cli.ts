#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import { splitJsonl } from './split.ts';

export interface CliOptions {
  inputPath: string;
  outDir: string;
  shards: number;
}

export function usage(): string {
  return [
    'Usage: jsplit <input.jsonl> [--shards N] [--out DIR]',
    '',
    'Split a JSONL file into byte-balanced shards.',
    '',
    'Options:',
    '  --shards N   Maximum shard count (default: 1)',
    '  --out DIR    Output directory (default: parts)',
    '  -h, --help   Show this message',
  ].join('\n');
}

export function parseCli(argv: string[]): CliOptions {
  let inputPath = '';
  let outDir = 'parts';
  let shards = 1;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--shards') {
      const value = argv[index + 1];
      if (!value) {
        throw new Error('--shards requires a value');
      }
      shards = Number(value);
      index += 1;
      continue;
    }
    if (arg === '--out') {
      const value = argv[index + 1];
      if (!value) {
        throw new Error('--out requires a value');
      }
      outDir = value;
      index += 1;
      continue;
    }
    if (arg.startsWith('-')) {
      throw new Error(`unknown option: ${arg}`);
    }
    if (inputPath.length > 0) {
      throw new Error(`unexpected argument: ${arg}`);
    }
    inputPath = arg;
  }
  if (inputPath.length === 0) {
    throw new Error('input JSONL path is required');
  }
  if (!Number.isInteger(shards) || shards < 1) {
    throw new Error('--shards must be a positive integer');
  }
  return { inputPath, outDir, shards };
}

function run(): void {
  const argv = process.argv.slice(2);
  if (argv.includes('-h') || argv.includes('--help')) {
    console.log(usage());
    return;
  }
  try {
    const options = parseCli(argv);
    const summary = splitJsonl(options);
    console.log(`Wrote ${summary.shards} shard(s) from ${summary.totalBytes} bytes to ${options.outDir}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    if (!message.startsWith('Usage:')) {
      console.error(usage());
    }
    process.exitCode = 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run();
}
