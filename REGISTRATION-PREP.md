# Registration prep — Agent Registry (testnet)

Status: EXECUTED 3 Dec 2026 (approved by Yusron). Repo pushed public,
GitHub Pages enabled, card generated via MCP `build_agent_card` and
hosted byte-exact, `register` transaction signed and finalized,
`verify_agent_card` returned match true.

Result:
- token_id: 1695 (CIS-8004 testnet `<12802,0>`, status Active)
- registration tx: `4d19c4cee8c62876f58d8d676e566d1fae9399c92865399c4f64f41c62dfb7b5`
- card: https://whenruq.github.io/accountable-agent/card/agent-card.json
- metadata_hash (SHA-256 of card bytes):
  `3a8fbba9d3d1e99e61d3167384e67049e929e8ea70546e93c46066d04a279966`

## Known values (public, verified day 1)

- Owner / sender account (dedicated testnet wallet):
  `4aik1bU699hqxNA3LoJvuLFsG7Ht6RE2KKXuvW65VCHvxez5rT` (20,000 test CCD)
- CIS-8004 testnet contract: `<12802,0>`; CIS-8 testnet: `<12801,0>`
- Testnet node: `grpc.testnet.concordium.com:20000`
- MCP endpoint: `https://agent-registry-mcp.concordium.com/mcp`
- Draft card inputs: `card/agent-card.draft.json`

## Steps (per official docs: "Use the Agent Registry")

1. `build_agent_card` — supply name, description, skills, owner account,
   and the final hosting URL. Returns the card JSON and its SHA-256
   (`metadata_hash_hex`). Save the returned bytes byte-exact to
   `card/agent-card.json`.
2. Host the card at the URL given in step 1 (GitHub Pages). The served
   bytes must match exactly; no reformatting.
3. `build_register` — pass `agent_uri` (the hosting URL),
   `metadata_hash_hex` (from step 1), and the sender account. Returns a
   sign-ready transaction payload. Save a summary of the payload (no
   keys) alongside this note.
4. Sign and submit the payload with the dedicated testnet wallet.
   On success an agent NFT is minted and a `token_id` is returned.
5. `verify_agent_card` with the `token_id` — expect `match: true`.

## Approvals needed from Yusron before steps 2 and 4

- Push this repo public to GitHub (Whenruq) and enable GitHub Pages so
  the card has a public URL. The tentative URL in the draft assumes the
  repo name `accountable-agent`.
- Send the testnet registration transaction (step 4). Testnet only,
  test CCD from the faucet, no real funds. The signing key stays in the
  VM wallet directory (mode 600), never in this repo.

## Open items

- Final hosting URL (depends on the push above).
- Provider field for the card (decide at generation time).
- Service endpoint URL (day-3 work; can be added later via
  `build_set_agent_uri` card update).
