# Winspire MCP v2.4.0 — Submission-Ready Server

Public Streamable HTTP MCP server for Winspire discovery learning.

## Endpoints

- MCP: `/mcp`
- Health: `/healthz`
- Status: `/` or `/status`
- About: `/about`
- Privacy: `/privacy`
- Terms: `/terms`
- Support: `/support`
- OpenAI domain challenge: `/.well-known/openai-apps-challenge`

## Required environment variables before public submission

### `SUPPORT_EMAIL`
Set this to the public email address you want users and reviewers to use. The support, privacy, and terms pages will display it. Do not submit while the support page says the contact is not configured.

### `OPENAI_APPS_CHALLENGE`
Leave unset until the OpenAI plugin submission portal gives you a domain-verification token. Then set the variable to the exact token and redeploy. The challenge endpoint returns only that token as plain text.

## Render

The included `render.yaml` remains on `plan: free` for development/testing. Before public directory submission, move the running service to production-grade always-on compute so the MCP server does not sleep between requests.

## Tests

`npm test` runs classroom-gate checks plus discovery-controller tests.

## New controlled discovery tool
`winspire_discovery_step` implements a friction-only pilot with signed stateless progression tokens: predict → observe → explain → apply → complete. A bare MCQ letter cannot unlock the next stage, and completion cannot be continued. Tokens expire after six hours and are invalidated by server restarts if WINSPIRE_SESSION_SECRET is not configured. Set a secure WINSPIRE_SESSION_SECRET environment variable on Render for stable progress across instances/restarts. Do not disclose it. No student answers or profiles are stored server-side by this tool.

The tool **does not** score conceptual correctness or guarantee ChatGPT will call it. Deploy to staging and inspect MCP tool calls before promoting. For other science subjects the server only provides the earlier classroom scope gate; this is not universal curriculum progression.

## Rollback
Keep the existing v2.3.2 Render deployment and source package. Deploy v2.4.0 as a separate staging service, test multi-turn flows, then replace only when satisfied. Do not replace the old service blindly.
