# jsonl-shard-splitter

`jsonl-shard-splitter` is a small JSONL shard splitter for archival and downstream batch work. It partitions a single newline-delimited JSON file into contiguous output files whose byte sizes are approximately balanced. The implementation uses only Node.js built-ins and erasable TypeScript.

## Quick start

```sh
node --experimental-strip-types src/cli.ts big.jsonl --shards 4 --out parts/
```

The command writes `parts/part-0001.jsonl` through `parts/part-0004.jsonl` when the input has at least four non-empty records. Blank lines are ignored during planning and are not copied.

## Flags

| Flag | Required | Default | Description |
| --- | --- | --- | --- |
| `<input.jsonl>` | yes | none | Positional path to the source JSONL file. |
| `--shards N` | no | `1` | Maximum number of output shards. Must be a positive integer. |
| `--out DIR` | no | `parts` | Directory for generated shard files. Created recursively. |
| `--help`, `-h` | no | none | Print usage and exit successfully. |

There are no environment variables.

## Output format

Each output file contains complete input lines in their original order, terminated by `\n`. A line is never split across shards. The planner uses UTF-8 byte counts, so multibyte records affect balance in the same way they affect file size.

If the input contains fewer non-empty lines than the requested shard count, the splitter emits one shard per available line rather than creating empty files.

## Sample

Input `events.jsonl`:

```json
{"id":1,"kind":"abi"}
{"id":2,"kind":"bytecode"}
{"id":3,"kind":"metadata"}
```

Command:

```sh
node --experimental-strip-types src/cli.ts events.jsonl --shards 2 --out out/
```

Observed output:

```text
Wrote 2 shard(s) from 78 bytes to out
```

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | All planned shards were written. |
| `2` | Invalid arguments or an input/output error. The message is printed to stderr. |

## Tests

```sh
npm test
```

The test suite uses `node:test` and covers planning order, byte accounting, blank-line handling, and filesystem output.
