const NODE = process.env.TELEGRAPH_NODE ?? "https://devnode.telegraphprotocol.com";
const INTENTS = ["CODE_REVIEW_GENERAL", "SECURITY_REVIEW_GENERAL"];

async function main() {
  const out = await Promise.all(
    INTENTS.map(async (intent) => {
      const res = await fetch(`${NODE}/api/evalpool/status?intent_id=${encodeURIComponent(intent)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${intent}`);
      const data = (await res.json()) as Record<string, unknown>;
      return {
        intent_id: intent,
        by_state: data.by_state,
        submitters: data.submitters,
        eligible_submitters: data.eligible_submitters,
        current_epoch: data.current_epoch,
      };
    })
  );
  console.log(JSON.stringify({ node: NODE, checkedAt: new Date().toISOString(), intents: out }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
