# Winspire MCP v2.3.2 — Submission-Ready Server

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

`npm test` runs the deterministic classroom-gate self-tests.
