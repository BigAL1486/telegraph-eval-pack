import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { verifyMessage, Wallet } from "ethers";
import { validateJsonlFile } from "../src/validate.js";
import { buildSubmissionMessage } from "../src/upload.js";

describe("Telegraph Eval Pack validation", () => {
  it("validates CODE_REVIEW_GENERAL.jsonl with 0 errors and high diversity", () => {
    const rep = validateJsonlFile(
      path.resolve(process.cwd(), "data/CODE_REVIEW_GENERAL.jsonl"),
      "CODE_REVIEW_GENERAL"
    );
    assert.equal(rep.totalRows, 15);
    assert.equal(rep.validRows, 15);
    assert.deepEqual(rep.errors, []);
    assert.deepEqual(rep.warnings, ["15 AI-generated rows: Telegraph records their provenance as unverified"]);
    assert.ok(rep.maxPairwiseJaccard < 0.5, `expected low overlap, got ${rep.maxPairwiseJaccard}`);
    assert.ok(rep.uniqueDomains.length >= 4);
  });

  it("validates SECURITY_REVIEW_GENERAL.jsonl with 0 errors and high diversity", () => {
    const rep = validateJsonlFile(
      path.resolve(process.cwd(), "data/SECURITY_REVIEW_GENERAL.jsonl"),
      "SECURITY_REVIEW_GENERAL"
    );
    assert.equal(rep.totalRows, 15);
    assert.equal(rep.validRows, 15);
    assert.deepEqual(rep.errors, []);
    assert.deepEqual(rep.warnings, ["15 AI-generated rows: Telegraph records their provenance as unverified"]);
    assert.ok(rep.maxPairwiseJaccard < 0.5, `expected low overlap, got ${rep.maxPairwiseJaccard}`);
    assert.ok(rep.uniqueDomains.length >= 3);
  });

  it("builds and recovers a valid EIP-191 submission v1 signature", async () => {
    const wallet = Wallet.createRandom();
    const { message } = buildSubmissionMessage({
      intentId: "CODE_REVIEW_GENERAL",
      bodyBytes: Buffer.from('{"prompt":"test"}\n'),
      nonce: "1234567890abcdef",
      chainId: 11155111,
    });
    const sig = await wallet.signMessage(message);
    assert.equal(verifyMessage(message, sig), wallet.address);
    assert.equal(message.split("\n").length, 5);
  });
});
