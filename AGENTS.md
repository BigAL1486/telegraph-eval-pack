# AGENTS.md

Verification guide for Telegraph Season II Part 2 reviewers.

```bash
npm install && npm run build && npm test && npm run validate && npm run status && npm run upload -- data/CODE_REVIEW_GENERAL.jsonl --dry-run
```

Expected results:
- `npm test` passes 3 tests confirming 30/30 valid rows, one expected provenance warning per file because the rows are labeled synthetic, low pairwise Jaccard overlap (0.28 and 0.40), and valid EIP-191 recovery.
- `npm run status` queries live `https://devnode.telegraphprotocol.com/api/evalpool/status` for both intents.
- `npm run upload ... --dry-run` builds and signs the exact 5-line Telegraph v1 payload using an ephemeral key without mutating the live pool.
