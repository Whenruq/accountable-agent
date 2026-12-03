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

Day 1 scaffold (3 Dec 2026). Testnet only; test CCD from the faucet.
No real funds, no mainnet.
