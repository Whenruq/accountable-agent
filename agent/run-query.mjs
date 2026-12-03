// One-shot CLI: answer one DefiLlama protocol query, hash the answer,
// anchor the hash on Concordium testnet, log the action.
//
// Usage: node agent/run-query.mjs <defillama-slug>
// Example: node agent/run-query.mjs aave
import { answerQuery } from './core.mjs';

const slug = process.argv[2];
if (!slug) {
  console.error('usage: node agent/run-query.mjs <defillama-slug>');
  process.exit(2);
}

const entry = await answerQuery(slug);
console.log(JSON.stringify(entry, null, 2));
if (entry.anchorStatus !== 'finalized') {
  console.error(`\nanchor pending (run agent/anchor-pending.mjs to retry): ${entry.anchorError}`);
  process.exitCode = 1;
}
