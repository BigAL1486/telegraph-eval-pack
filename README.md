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

## License

MIT
