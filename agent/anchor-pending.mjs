// Anchors every action-log entry whose Register Data transaction has not
// been finalized yet (e.g. logged while the testnet node was unreachable).
//
// Usage: node agent/anchor-pending.mjs
import { anchorPending } from './core.mjs';

const results = await anchorPending();
for (const r of results) {
  if (r.status === 'finalized') console.log(`finalized ${r.answerSha256} tx ${r.txHash}`);
  else if (r.status === 'already-finalized') console.log(`already finalized ${r.answerSha256} tx ${r.txHash}`);
  else console.log(`FAILED ${r.answerSha256}: ${r.error}`);
}
if (results.some((r) => r.status === 'failed')) process.exitCode = 1;
