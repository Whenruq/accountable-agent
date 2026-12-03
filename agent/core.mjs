// Core logic for the Accountable Agent.
//
// Flow: structured query -> public DefiLlama API (keyless) -> deterministic
// JSON answer (canonical serialization, sorted keys) -> SHA-256 of the exact
// answer bytes -> anchor the hash on Concordium testnet with a Register Data
// transaction -> append to the local action log (JSONL) and export
// web/actions.json for the static verification page.
//
// The signing key is read from the wallet directory inside this process and
// is never printed or logged. Testnet only.
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sdk from '@concordium/web-sdk';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(HERE, '..');
export const LOG_PATH = join(HERE, 'actions.jsonl');
export const ACTIONS_JSON_PATH = join(REPO_ROOT, 'web', 'actions.json');

export const AGENT_NAME = 'Accountable Agent';
export const AGENT_TOKEN_ID = 1695; // CIS-8004 testnet <12802,0>
export const SENDER = '4aik1bU699hqxNA3LoJvuLFsG7Ht6RE2KKXuvW65VCHvxez5rT';
const WALLET_DIR =
  process.env.ACCOUNTABLE_AGENT_WALLET_DIR || '/home/hatch/workspace/concordium/.wallet/';
const NODE_URL = 'https://grpc.testnet.concordium.com';
const NODE_PORT = 20000;
export const EXPLORER_TX = (hash) => `https://ccdexplorer.io/testnet/transaction/${hash}`;

// ---------- deterministic JSON ----------

export function canonicalStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonicalStringify).join(',') + ']';
  const keys = Object.keys(value).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalStringify(value[k])).join(',') + '}';
}

export function sha256Hex(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

const round2 = (x) => Math.round(x * 100) / 100;

// ---------- DefiLlama query ----------

export async function fetchProtocol(slug) {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`invalid protocol slug: ${slug}`);
  const url = `https://api.llama.fi/protocol/${slug}`;
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`DefiLlama HTTP ${res.status} for ${url}`);
  return { url, data: await res.json() };
}

export function buildAnswer(slug, url, data) {
  const tvlSeries = Array.isArray(data.tvl) ? data.tvl : [];
  const last = tvlSeries[tvlSeries.length - 1] || null;
  let change7dPct = null;
  if (last) {
    const target = last.date - 7 * 86400;
    let prev = null;
    for (const point of tvlSeries) {
      if (point.date <= target) prev = point;
      else break;
    }
    if (prev && prev.totalLiquidityUSD > 0) {
      change7dPct = round2(((last.totalLiquidityUSD - prev.totalLiquidityUSD) / prev.totalLiquidityUSD) * 100);
    }
  }
  const rawChains =
    Array.isArray(data.chains) && data.chains.length > 0
      ? data.chains
      : Object.keys(data.currentChainTvls || {});
  // currentChainTvls mixes in accounting buckets ("Ethereum-borrowed",
  // "borrowed", "staking", ...); keep only real chain names.
  const chains = rawChains
    .filter(
      (c) =>
        !['borrowed', 'staking', 'pool2'].includes(c) &&
        !['-borrowed', '-staking', '-pool2'].some((s) => c.endsWith(s))
    )
    .sort();
  return {
    agent: AGENT_NAME,
    agentTokenId: AGENT_TOKEN_ID,
    query: { type: 'protocol', slug },
    source: url,
    result: {
      name: data.name ?? null,
      symbol: data.symbol ?? null,
      category: data.category ?? null,
      chains,
      latestTvlUsd: last ? last.totalLiquidityUSD : null,
      tvlDate: last ? new Date(last.date * 1000).toISOString() : null,
      change7dPct,
      mcapUsd: typeof data.mcap === 'number' ? round2(data.mcap) : null,
    },
  };
}

// ---------- Concordium anchoring (Register Data) ----------

let clientSingleton = null;
function getClient() {
  if (!clientSingleton) clientSingleton = new sdk.ConcordiumGRPCWebClient(NODE_URL, NODE_PORT);
  return clientSingleton;
}

function getSigner() {
  const seed = readFileSync(join(WALLET_DIR, 'seed.hex'), 'utf8').trim();
  const wallet = sdk.ConcordiumHdWallet.fromHex(seed, 'Testnet');
  const signingKey = wallet.getAccountSigningKey(0, 0, 0).toString('hex');
  return sdk.buildAccountSigner(signingKey);
}

export function anchorDataString(answerSha256) {
  return `accountable-agent/sha256/${answerSha256}`;
}

// Sends a Register Data transaction carrying the answer hash and waits for
// finalization. Returns { txHash, explorerUrl, data }.
export async function anchorHash(answerSha256) {
  const client = getClient();
  const senderAddress = sdk.AccountAddress.fromBase58(SENDER);
  const { nonce } = await client.getNextAccountNonce(senderAddress);
  const dataString = anchorDataString(answerSha256);
  const transaction = {
    header: {
      sender: senderAddress,
      nonce,
      expiry: sdk.TransactionExpiry.futureMinutes(10),
    },
    payload: {
      data: new sdk.DataBlob(new TextEncoder().encode(dataString).buffer),
    },
    type: sdk.AccountTransactionType.RegisterData,
  };
  const signature = await sdk.signTransaction(transaction, getSigner());
  const txHash = await client.sendAccountTransaction(transaction, signature);
  const hashHex = txHash.toString();
  await client.waitForTransactionFinalization(txHash, 180_000);
  return { txHash: hashHex, explorerUrl: EXPLORER_TX(hashHex), data: dataString };
}

// ---------- action log ----------

export function readLog() {
  if (!existsSync(LOG_PATH)) return [];
  return readFileSync(LOG_PATH, 'utf8')
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .map((line) => JSON.parse(line));
}

export function writeLog(entries) {
  writeFileSync(LOG_PATH, entries.map((e) => JSON.stringify(e)).join('\n') + (entries.length ? '\n' : ''));
  exportActionsJson(entries);
}

export function exportActionsJson(entries = readLog()) {
  writeFileSync(ACTIONS_JSON_PATH, JSON.stringify(entries, null, 2) + '\n');
}

function appendLog(entry) {
  appendFileSync(LOG_PATH, JSON.stringify(entry) + '\n');
  exportActionsJson();
}

// Serialize anchor attempts so nonces never collide.
let anchorChain = Promise.resolve();
function withAnchorLock(fn) {
  const run = anchorChain.then(fn, fn);
  anchorChain = run.then(
    () => {},
    () => {}
  );
  return run;
}

// ---------- full query flow ----------

// Answers one protocol query, logs it, and anchors the answer hash on
// testnet. If anchoring fails (e.g. node unreachable), the entry is still
// logged with anchorStatus "pending" and the error message; run
// agent/anchor-pending.mjs later to complete it.
export async function answerQuery(slug) {
  const { url, data } = await fetchProtocol(slug);
  const answer = buildAnswer(slug, url, data);
  const canonical = canonicalStringify(answer);
  const answerSha256 = sha256Hex(canonical);

  const entry = {
    timestamp: new Date().toISOString(),
    query: answer.query,
    answer,
    answerSha256,
    anchorData: anchorDataString(answerSha256),
    anchorStatus: 'pending',
    txHash: null,
    explorerUrl: null,
    anchorError: null,
  };
  appendLog(entry);

  try {
    const anchored = await withAnchorLock(() => anchorHash(answerSha256));
    entry.anchorStatus = 'finalized';
    entry.txHash = anchored.txHash;
    entry.explorerUrl = anchored.explorerUrl;
    entry.anchorError = null;
  } catch (err) {
    entry.anchorError = String(err && err.message ? err.message : err);
  }
  // Persist the updated entry (replace by hash).
  const entries = readLog().map((e) => (e.answerSha256 === answerSha256 ? entry : e));
  writeLog(entries);
  return entry;
}

// Anchors every log entry that has no finalized transaction yet.
// Returns a summary array of { answerSha256, status, txHash?, error? }.
export async function anchorPending() {
  const entries = readLog();
  const results = [];
  for (const entry of entries) {
    if (entry.anchorStatus === 'finalized' && entry.txHash) {
      results.push({ answerSha256: entry.answerSha256, status: 'already-finalized', txHash: entry.txHash });
      continue;
    }
    try {
      const anchored = await withAnchorLock(() => anchorHash(entry.answerSha256));
      entry.anchorStatus = 'finalized';
      entry.txHash = anchored.txHash;
      entry.explorerUrl = anchored.explorerUrl;
      entry.anchorError = null;
      results.push({ answerSha256: entry.answerSha256, status: 'finalized', txHash: anchored.txHash });
    } catch (err) {
      entry.anchorError = String(err && err.message ? err.message : err);
      results.push({ answerSha256: entry.answerSha256, status: 'failed', error: entry.anchorError });
    }
    writeLog(entries);
  }
  return results;
}
