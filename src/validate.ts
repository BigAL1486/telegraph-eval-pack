import fs from "node:fs";
import path from "node:path";

export interface EvalRow {
  intent_id?: string;
  label_kind?: "preference_pair" | "ground_truth" | "graded_exemplar" | "truth_source";
  prompt: string;
  truth?: string;
  chosen?: string;
  rejected?: string;
  provenance?: {
    source_kind?: string;
    source_url?: string;
    source_signer?: string;
    source_signature?: string;
  };
}

export interface ValidationReport {
  file: string;
  expectedIntent: string;
  totalRows: number;
  validRows: number;
  errors: string[];
  warnings: string[];
  maxPairwiseJaccard: number;
  uniqueDomains: string[];
}

const AI_SOURCE_KINDS = new Set(["llm", "synthetic", "generated", "model"]);

export function normalizeText(s: string): string {
  return s.normalize("NFC").replace(/\s+/g, " ").trim();
}

function tokenSet(s: string): Set<string> {
  return new Set(
    normalizeText(s)
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 3)
  );
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

export function validateJsonlFile(filePath: string, expectedIntent: string): ValidationReport {
  const raw = fs.readFileSync(filePath, "utf8");
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const errors: string[] = [];
  const warnings: string[] = [];
  const seenPrompts = new Set<string>();
  const promptTokens: Set<string>[] = [];
  const domains = new Set<string>();
  let aiRows = 0;
  let validRows = 0;

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const line = lines[i];
    if (line.includes("\u0000")) {
      errors.push(`row ${lineNum}: contains NUL byte`);
      continue;
    }
    if (Buffer.byteLength(line, "utf8") > 65536) {
      errors.push(`row ${lineNum}: exceeds 64 KiB node limit`);
      continue;
    }

    let row: EvalRow;
    try {
      row = JSON.parse(line) as EvalRow;
    } catch (e) {
      errors.push(`row ${lineNum}: invalid JSON (${String(e)})`);
      continue;
    }

    const rowErrors: string[] = [];
    if (row.intent_id && row.intent_id !== expectedIntent) {
      rowErrors.push(`intent_id mismatch: ${row.intent_id} != ${expectedIntent}`);
    }
    const kind = row.label_kind ?? "preference_pair";
    if (!row.prompt || typeof row.prompt !== "string") {
      rowErrors.push("prompt missing");
    } else {
      const pNorm = normalizeText(row.prompt);
      if (pNorm.length < 16 || pNorm.length > 16000) {
        rowErrors.push(`prompt length ${pNorm.length} outside [16, 16000]`);
      }
      if (pNorm.length > 400) {
        warnings.push(`row ${lineNum}: prompt exceeds 400-char judge window (${pNorm.length} chars)`);
      }
      if (seenPrompts.has(pNorm)) {
        rowErrors.push("exact duplicate normalized prompt");
      } else {
        seenPrompts.add(pNorm);
        promptTokens.push(tokenSet(pNorm));
      }
    }

    if (kind === "preference_pair") {
      if (!row.truth || normalizeText(row.truth).length === 0) {
        rowErrors.push("truth is required for preference_pair");
      } else if (normalizeText(row.truth).length > 700) {
        warnings.push(`row ${lineNum}: truth exceeds 700-char judge window`);
      }
      if (!row.chosen || normalizeText(row.chosen).length === 0) {
        rowErrors.push("chosen is required");
      }
      if (!row.rejected || normalizeText(row.rejected).length === 0) {
        rowErrors.push("rejected is required");
      }
      if (row.chosen && row.rejected && normalizeText(row.chosen) === normalizeText(row.rejected)) {
        rowErrors.push("chosen and rejected must differ");
      }
      if (row.truth && row.rejected && normalizeText(row.truth) === normalizeText(row.rejected)) {
        rowErrors.push("truth and rejected must differ");
      }
    }

    if (row.provenance) {
      if (row.provenance.source_kind && AI_SOURCE_KINDS.has(row.provenance.source_kind.toLowerCase())) {
        aiRows++;
      }
      if (row.provenance.source_url) {
        try {
          const u = new URL(row.provenance.source_url);
          if (u.protocol !== "https:" && u.protocol !== "http:") {
            rowErrors.push("provenance.source_url must be http(s)");
          } else {
            domains.add(u.hostname);
          }
        } catch {
          rowErrors.push("provenance.source_url is not a valid URL");
        }
      }
    }

    if (rowErrors.length > 0) {
      errors.push(`row ${lineNum}: ${rowErrors.join("; ")}`);
    } else {
      validRows++;
    }
  }

  if (aiRows > 0) {
    warnings.push(String(aiRows) + " AI-generated rows: Telegraph records their provenance as unverified");
  }

  let maxPairwiseJaccard = 0;
  for (let i = 0; i < promptTokens.length; i++) {
    for (let j = i + 1; j < promptTokens.length; j++) {
      const sim = jaccard(promptTokens[i], promptTokens[j]);
      if (sim > maxPairwiseJaccard) maxPairwiseJaccard = sim;
      if (sim > 0.6) {
        warnings.push(`rows ${i + 1} and ${j + 1} have high prompt overlap (Jaccard ${sim.toFixed(2)})`);
      }
    }
  }

  return {
    file: path.basename(filePath),
    expectedIntent,
    totalRows: lines.length,
    validRows,
    errors,
    warnings,
    maxPairwiseJaccard: Number(maxPairwiseJaccard.toFixed(3)),
    uniqueDomains: [...domains].sort(),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dataDir = path.resolve(process.cwd(), "data");
  const files = fs.readdirSync(dataDir).filter((f) => f.endsWith(".jsonl")).sort();
  let hadErrors = false;
  const reports: ValidationReport[] = [];
  for (const f of files) {
    const intent = f.replace(/\.jsonl$/, "");
    const rep = validateJsonlFile(path.join(dataDir, f), intent);
    reports.push(rep);
    if (rep.errors.length > 0) hadErrors = true;
  }
  console.log(JSON.stringify(reports, null, 2));
  if (hadErrors) process.exit(1);
}
