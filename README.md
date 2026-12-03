# Accountable Agent

An accountable AI agent on Concordium testnet, built for the Concordium
Trusted Agents Hackathon (Encode Club).

The agent answers structured queries from a public, keyless API. Every
answer it serves is hashed (SHA-256) and anchored on Concordium testnet
with a Register Data transaction, so anyone can verify what the agent
did. The agent itself is registered in the Concordium Agent Registry
(CIS-8004) with an ERC-8004 / A2A Agent Card whose SHA-256 hash is
stored on-chain.

## Layout

- `agent/` — small Node service: HTTP query endpoint, deterministic
  JSON answers, SHA-256 hashing, Register Data anchoring, local JSONL
  action log.
- `card/agent-card.json` — the Agent Card, hosted byte-exact (the
  on-chain hash is computed over the raw bytes).
- `web/` — static verification page: agent card, registry status,
  action log with CCDExplorer links.

## How it works

1. **Query** — `GET /query?protocol=<slug>` (or the CLI) fetches protocol
   data from the public, keyless DefiLlama API
   (`https://api.llama.fi/protocol/<slug>`).
2. **Deterministic answer** — the agent extracts a fixed set of fields
   (name, symbol, category, chains, latest TVL, 7-day TVL change,
   market cap) and serializes the answer canonically (JSON, object keys
   sorted recursively, no whitespace).
3. **Hash** — SHA-256 over the canonical answer bytes.
4. **Anchor** — a Register Data transaction on Concordium testnet with
   data `accountable-agent/sha256/<hash>`, sent by the agent wallet.
5. **Log** — every action is appended to `agent/actions.jsonl` and
   exported to `web/actions.json` for the verification page.

## Run it

```bash
npm install
node agent/service.mjs            # HTTP service on :8787
curl "http://localhost:8787/query?protocol=aave"
curl "http://localhost:8787/actions"

node agent/run-query.mjs uniswap  # one-shot CLI
node agent/anchor-pending.mjs     # anchor any logged-but-unanchored answers
```

The wallet seed is read from `ACCOUNTABLE_AGENT_WALLET_DIR`
(default `~/workspace/concordium/.wallet/`, file `seed.hex`, mode 600).
It is never committed and never printed.

## Verify it yourself

- Verification page: https://whenruq.github.io/accountable-agent/web/
  (recomputes the Agent Card hash and every answer hash in your browser)
- Agent Card bytes: `curl -s https://whenruq.github.io/accountable-agent/card/agent-card.json | sha256sum`
  must equal the on-chain hash below.
- Each finalized action links to its Register Data transaction on
  CCDExplorer; the transaction data is `accountable-agent/sha256/<hash>`.

## Status

Registered on Concordium testnet (3 Dec 2026):

- Agent Registry (CIS-8004 `<12802,0>`): **token_id 1695**, status Active
- Owner account: `4aik1bU699hqxNA3LoJvuLFsG7Ht6RE2KKXuvW65VCHvxez5rT`
- Registration tx:
  [`4d19c4cee8c62876f58d8d676e566d1fae9399c92865399c4f64f41c62dfb7b5`](https://ccdexplorer.io/testnet/transaction/4d19c4cee8c62876f58d8d676e566d1fae9399c92865399c4f64f41c62dfb7b5)
- Agent Card: https://whenruq.github.io/accountable-agent/card/agent-card.json
  (SHA-256 `3a8fbba9d3d1e99e61d3167384e67049e929e8ea70546e93c46066d04a279966`,
  verified on-chain via the Agent Registry MCP `verify_agent_card`:
  match true)

Testnet only; test CCD from the faucet. No real funds, no mainnet. The
testnet identity is issued without document verification, so the badge
on testnet rests on a test identity, same as for every testnet
participant.

Service + verification page built 3 Dec 2026. Five real queries are in
the action log (aave, uniswap, lido, curve-dex, compound-v3) with
verified answer hashes, and all five Register Data anchors are
finalized on testnet:

- aave: [`701b66683fb3dc65f6e237b52723571fa1a28d3ef57678bc9c221c8c2eb16600`](https://ccdexplorer.io/testnet/transaction/701b66683fb3dc65f6e237b52723571fa1a28d3ef57678bc9c221c8c2eb16600)
- uniswap: [`eeb6ee8b2ea6c6a202fa520a2394b18303a7ade0e763b2ac20279b059442b3a6`](https://ccdexplorer.io/testnet/transaction/eeb6ee8b2ea6c6a202fa520a2394b18303a7ade0e763b2ac20279b059442b3a6)
- lido: [`e11f838662a154c442d83c765979101638958e32eb12dcba35c06963b2c61580`](https://ccdexplorer.io/testnet/transaction/e11f838662a154c442d83c765979101638958e32eb12dcba35c06963b2c61580)
- curve-dex: [`5f41bf9650b3c5441ab09a9eccaace1f9c8ba9a6cd6d106454d3c325ecd2645e`](https://ccdexplorer.io/testnet/transaction/5f41bf9650b3c5441ab09a9eccaace1f9c8ba9a6cd6d106454d3c325ecd2645e)
- compound-v3: [`df4f024ea4fd9874953b09acf96e5ed236bffab9f0f9536014b981aee614f0c8`](https://ccdexplorer.io/testnet/transaction/df4f024ea4fd9874953b09acf96e5ed236bffab9f0f9536014b981aee614f0c8)
