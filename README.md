# Winspire MCP — Render deployment package

This package deploys the Winspire classroom gate and home MCP App as a remote Streamable HTTP MCP server.

## Endpoints

- `GET /healthz` — health check
- `GET /` — service metadata
- `POST /mcp` — MCP Streamable HTTP endpoint

## Local smoke test

Requires Node.js 20+.

```bash
npm install
npm test
npm start
```

Then open `http://localhost:10000/healthz`.

## Deploy to Render

1. Put this folder in a GitHub repository.
2. In Render choose **New → Blueprint** (because `render.yaml` is included), or create a **Web Service** manually.
3. If creating manually:
   - Runtime: Node
   - Build command: `npm install && npm test`
   - Start command: `npm start`
   - Health check path: `/healthz`
4. After deployment, Render gives you an HTTPS URL such as `https://winspire-mcp.onrender.com`.
5. Your MCP endpoint is then:

   `https://winspire-mcp.onrender.com/mcp`

## Production note

Render free web services can spin down after inactivity. That is fine for initial validation, but use an always-on paid service before a public plugin submission to avoid cold-start delays.

## Data/privacy behavior

The current server is stateless. It does not store learner messages, create profiles, or persist tool calls.
