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
