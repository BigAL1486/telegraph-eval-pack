# Telegraph Eval Pack

Validated Evaluation Pool Material batches and an EIP-191 submission CLI for Telegraph Hackathon Season II, Part 2, Mission 10: Model Economy. Built by LoopedIn Labs.

Live overview: https://telegraph-eval-pack.surge.sh

## What is in this repo

Two JSONL datasets ready for Telegraph's `POST /api/evalpool/submissions` endpoint, plus a TypeScript validator and signer:

1. `data/CODE_REVIEW_GENERAL.jsonl`: 15 distinct `preference_pair` rows covering Python, Go, TypeScript, React, Rust, and PostgreSQL design, resource leaks, concurrency, and pagination flaws. Every row includes a concise `prompt` under 400 characters, an expert `truth` reference under 700 characters, a stronger `chosen` answer, a plausible-but-flawed `rejected` answer, and a primary documentation `source_url` across 8 official domains.
2. `data/SECURITY_REVIEW_GENERAL.jsonl`: 15 distinct `preference_pair` rows covering SQL injection, SSRF, missing JWT signature verification, path traversal, timing attacks, OS command injection, credentialed CORS reflection, unsafe YAML loading, weak password hashing, open redirects, IDOR, mass assignment, prototype pollution, insecure cookies, and React XSS. Backed by OWASP, Node.js, and PortSwigger references.

## Why these two intents

Mission 10 focuses on evaluating software engineering and cybersecurity intelligence. Both `CODE_REVIEW_GENERAL` and `SECURITY_REVIEW_GENERAL` are active canonical judgment intents on `devnode.telegraphprotocol.com` with 26 and 53 active miners respectively. Many generic eval rows fail node checks by missing the new required `truth` field, running past the 400-character prompt or 700-character truth window, or repeating near-duplicate prompts. This kit checks every constraint locally before signing.

## How to run

Requires Node 20 or later. No secrets or fees are needed to validate, test, or check live devnode pool status.

```bash
npm install
npm run build
npm test
npm run validate
npm run status
npm run upload -- data/CODE_REVIEW_GENERAL.jsonl --dry-run
```

## Uploading to Telegraph devnode (Sepolia testnet, zero gas)

Uploading evaluation pool rows requires an EVM key to sign the 5-line `Telegraph eval-pool submission v1` message with EIP-191 `personal_sign`. No gas or deposit is required for eval-pool uploads.

```bash
export CONTRIBUTOR_PRIVATE_KEY=0xYOUR_KEY
npm run upload -- data/CODE_REVIEW_GENERAL.jsonl
npm run upload -- data/SECURITY_REVIEW_GENERAL.jsonl
```

## Live proof

Both files were uploaded to Telegraph's devnode on Sepolia, chain ID 11155111, on December 31, 2026, from `0x5662dC9e9798c97ce639b61D89C6Ce61A5aaCFA2`. Neither upload had duplicates or rejected rows. The node did not return batch IDs, so the table gives one admitted row hash from each file.

| Intent | Accepted | Admitted | Held for review | Example row hash |
| --- | ---: | ---: | ---: | --- |
| `CODE_REVIEW_GENERAL` | 15 of 15 | 12 | 3 | `c532c34cdff3a8e8f664ec7f86ce18487eb0b964465a9c66e91e9af9938f1fff` |
| `SECURITY_REVIEW_GENERAL` | 15 of 15 | 9 | 6 | `c8b6fe59402de0c1b005f551eaf50b4b54d079c800a0b212e0eb4773b50130e3` |

All 30 rows and their current states are listed at https://devnode.telegraphprotocol.com/api/evalpool/submissions/mine?submitter=0x5662dC9e9798c97ce639b61D89C6Ce61A5aaCFA2. The required Telegraph MCP request is still pending.

## License

MIT
