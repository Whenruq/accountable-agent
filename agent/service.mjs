// HTTP service for the Accountable Agent.
//
//   GET /                     service info
//   GET /health               liveness
//   GET /query?protocol=aave  answer a DefiLlama protocol query, hash the
//                             answer, anchor the hash on Concordium testnet
//                             (Register Data), log the action
//   GET /actions              the action log (same data as web/actions.json)
//
// Run: node agent/service.mjs   (PORT env, default 8787)
import { createServer } from 'node:http';
import { AGENT_NAME, AGENT_TOKEN_ID, answerQuery, readLog } from './core.mjs';

const PORT = Number(process.env.PORT || 8787);

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj, null, 2);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(body);
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (req.method === 'GET' && url.pathname === '/') {
      return sendJson(res, 200, {
        agent: AGENT_NAME,
        agentTokenId: AGENT_TOKEN_ID,
        network: 'Concordium testnet',
        endpoints: {
          health: 'GET /health',
          query: 'GET /query?protocol=<defillama-slug>',
          actions: 'GET /actions',
        },
        verificationPage: 'https://whenruq.github.io/accountable-agent/web/',
        agentCard: 'https://whenruq.github.io/accountable-agent/card/agent-card.json',
      });
    }
    if (req.method === 'GET' && url.pathname === '/health') {
      return sendJson(res, 200, { status: 'ok' });
    }
    if (req.method === 'GET' && url.pathname === '/query') {
      const slug = url.searchParams.get('protocol');
      if (!slug) return sendJson(res, 400, { error: 'missing ?protocol=<slug>' });
      const entry = await answerQuery(slug);
      return sendJson(res, 200, {
        answer: entry.answer,
        answerSha256: entry.answerSha256,
        anchor: {
          status: entry.anchorStatus,
          data: entry.anchorData,
          txHash: entry.txHash,
          explorerUrl: entry.explorerUrl,
          error: entry.anchorError,
        },
      });
    }
    if (req.method === 'GET' && url.pathname === '/actions') {
      return sendJson(res, 200, readLog());
    }
    return sendJson(res, 404, { error: 'not found' });
  } catch (err) {
    return sendJson(res, 500, { error: String(err && err.message ? err.message : err) });
  }
});

server.listen(PORT, () => {
  console.log(`${AGENT_NAME} service listening on http://localhost:${PORT}`);
  console.log(`Try: curl "http://localhost:${PORT}/query?protocol=aave"`);
});
