import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Wallet } from "ethers";
import { validateJsonlFile } from "./validate.js";

/**
 * Signs and optionally uploads a Telegraph Evaluation Pool JSONL file using
 * EIP-191 personal_sign per Telegraph eval-pool submission v1:
 *   Telegraph eval-pool submission v1
 *   intent_id: <INTENT>
 *   body_sha256: <lower-case hex sha256 of exact request body>
 *   nonce: <8..128 char unique nonce>
 *   chain_id: <11155111 for Sepolia testnet>
 */
export function buildSubmissionMessage(params: {
  intentId: string;
  bodyBytes: Buffer;
  nonce: string;
  chainId: number;
}): { bodySha256: string; message: string } {
  const bodySha256 = crypto.createHash("sha256").update(params.bodyBytes).digest("hex");
  const message = [
    "Telegraph eval-pool submission v1",
    `intent_id: ${params.intentId}`,
    `body_sha256: ${bodySha256}`,
    `nonce: ${params.nonce}`,
    `chain_id: ${params.chainId}`,
  ].join("\n");
  return { bodySha256, message };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const fileArg = args.find((a) => !a.startsWith("--"));
  if (!fileArg) {
    console.error("Usage: npm run upload -- data/CODE_REVIEW_GENERAL.jsonl [--dry-run]");
    process.exit(1);
  }

  const resolved = path.resolve(process.cwd(), fileArg);
  const intentId = path.basename(resolved, ".jsonl");
  const report = validateJsonlFile(resolved, intentId);
  if (report.errors.length > 0) {
    console.error("Validation failed; refusing to upload:", report.errors);
    process.exit(1);
  }

  const node = process.env.TELEGRAPH_NODE ?? "https://devnode.telegraphprotocol.com";
  const chainId = Number(process.env.TELEGRAPH_CHAIN_ID ?? "11155111");
  const bodyBytes = fs.readFileSync(resolved);
  const nonce = crypto.randomBytes(16).toString("hex");
  const { bodySha256, message } = buildSubmissionMessage({ intentId, bodyBytes, nonce, chainId });

  if (dryRun) {
    const ephemeral = Wallet.createRandom();
    const signature = await ephemeral.signMessage(message);
    console.log(
      JSON.stringify(
        {
          dryRun: true,
          intentId,
          rows: report.validRows,
          bodySha256,
          nonce,
          chainId,
          ephemeralSigner: ephemeral.address,
          signaturePreview: signature.slice(0, 18) + "...",
          endpoint: `${node}/api/evalpool/submissions?intent_id=${intentId}&submitter=${ephemeral.address}`,
        },
        null,
        2
      )
    );
    return;
  }

  const pk = process.env.CONTRIBUTOR_PRIVATE_KEY;
  if (!pk) {
    console.error("Set CONTRIBUTOR_PRIVATE_KEY (0x...) to upload, or pass --dry-run to test signing.");
    process.exit(1);
  }

  const wallet = new Wallet(pk);
  const signature = await wallet.signMessage(message);
  const url = `${node}/api/evalpool/submissions?intent_id=${encodeURIComponent(intentId)}&submitter=${encodeURIComponent(wallet.address)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-ndjson",
      "X-Evalpool-Signature": signature,
      "X-Evalpool-Nonce": nonce,
    },
    body: bodyBytes,
  });

  const text = await res.text();
  console.log(`HTTP ${res.status}`);
  console.log(text);
  if (!res.ok) process.exit(1);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
