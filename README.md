# SaaS Pricing & Hidden-Tier Extractor

SaaS pricing extraction for procurement and software-comparison agents, covering 40 curated B2B and developer SaaS vendors.

- **`extract_saas_pricing`**: looks up a known vendor, or parses a caller-supplied `pricing_url` (https, SSRF-guarded) or pasted `pricing_text`, into normalized tiers, seat and usage prices, monthly vs annual cadence, free-tier limits, overage signals, and hidden enterprise gates (SSO/SAML, audit logs, HIPAA/BAA, SOC 2, seat minimums), including an SSO-tax signal.
- **`compare_saas_tco`**: takes 1 to 10 vendors (names or normalized tiers), seats, billing cadence and required features (`sso`, `audit_logs`, `hipaa`), and returns the deterministic 12-month total cost of ownership, the tier each vendor forces you into to get those features, the dollar enterprise-feature tax versus the cheapest baseline tier, and a cheapest-first ranking.

Every result carries an Ed25519-signed receipt (kid `pricing-ed25519-2026-12`).

This repository is the free MIT integration pack: client configuration for Claude and Cursor, a LangChain / x402 example, curl examples, and a receipt verifier. The hosted server is the product; no API key is required for the free tier.

- Live service: https://pricing.northstarventurestudio.com
- MCP endpoint (Streamable HTTP): `https://pricing.northstarventurestudio.com/mcp`

## Tools and pricing

| Tool | Input | Direct API price |
| --- | --- | --- |
| `extract_saas_pricing` | `vendor` (name or domain, e.g. `Linear`, `linear.app`), or `pricing_url` / `pricing_text`; optional `live` | 10 free calls/day per IP, then $0.005 USDC |
| `compare_saas_tco` | `vendors` (1 to 10), optional `seats`, `billing`, `required` (or shorthand `sso`, `audit_logs`, `hipaa`) | 10 free calls/day per IP, then $0.010 USDC |

The direct free tier is shared across both tools and counted per IP per UTC day (IPv6 bucketed by /64). Paid direct calls settle in USDC on Base via x402 v2.

| Parameter | Tool | Meaning |
| --- | --- | --- |
| `vendor` | `extract_saas_pricing` | Vendor name or domain, looked up in the curated dated table |
| `pricing_url` | `extract_saas_pricing` | Optional https pricing page to fetch and parse live (public hosts only; private, loopback and IP-literal hosts are blocked) |
| `pricing_text` | `extract_saas_pricing` | Optional pricing page text or HTML the agent already fetched (up to 120,000 characters) |
| `live` | `extract_saas_pricing` | If `true` and `pricing_url` or `pricing_text` is supplied, parse live even when the vendor is curated |
| `vendors` | `compare_saas_tco` | 1 to 10 vendor names/domains, or normalized objects `{vendor, tiers:[...]}` |
| `seats` | `compare_saas_tco` | Seat (or host) count. Default 1 |
| `billing` | `compare_saas_tco` | `monthly` or `annual` (default) |
| `required` | `compare_saas_tco` | Required enterprise features: `sso`, `audit_logs`, `hipaa` |

## Install the MCP server

### Claude Code

```bash
claude mcp add --transport http saas-pricing-oracle https://pricing.northstarventurestudio.com/mcp
```

See [`integrations/claude-mcp`](integrations/claude-mcp/README.md) for Claude Desktop.

### Cursor

Add to `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global):

```json
{
  "mcpServers": {
    "saas-pricing-oracle": {
      "url": "https://pricing.northstarventurestudio.com/mcp"
    }
  }
}
```

See [`integrations/cursor-mcp`](integrations/cursor-mcp/README.md).

### VS Code (GitHub Copilot)

Add to `.vscode/mcp.json`:

```json
{
  "servers": {
    "saas-pricing-oracle": {
      "type": "http",
      "url": "https://pricing.northstarventurestudio.com/mcp"
    }
  }
}
```

## HTTP and x402

```bash
curl -s -X POST https://pricing.northstarventurestudio.com/v1/extract_saas_pricing \
  -H 'content-type: application/json' \
  -d '{"vendor":"Linear"}'

curl -s -X POST https://pricing.northstarventurestudio.com/v1/compare_saas_tco \
  -H 'content-type: application/json' \
  -d '{"vendors":["GitHub","Sentry","Notion","Linear"],"seats":25,"billing":"annual","required":{"sso":true}}'
```

After the free tier, the service returns HTTP 402 with a `PAYMENT-REQUIRED` header (x402 v2). Retry with a `PAYMENT-SIGNATURE` header; a settled response includes `PAYMENT-RESPONSE`.

## LangChain / x402

```js
import { extractSaasPricing, compareSaasTco } from "./integrations/langchain-x402/saas-pricing-oracle-tools.mjs";

const first = JSON.parse(await extractSaasPricing.invoke({"vendor": "Linear"}));
const result = JSON.parse(await compareSaasTco.invoke({"vendors": ["GitHub", "Sentry", "Notion", "Linear"], "seats": 25, "billing": "annual", "required": {"sso": true}}));
if (result.payment_required) {
  // result.payment lists the x402 requirements; nothing is paid automatically.
} else {
  console.log(result);
}
```

See [`integrations/langchain-x402`](integrations/langchain-x402/README.md) for installation.

## Integration kits

| Kit | Path | What it does |
| --- | --- | --- |
| Claude MCP | [`integrations/claude-mcp`](integrations/claude-mcp/README.md) | Adds the remote MCP server to Claude Code and Claude Desktop. |
| Cursor MCP | [`integrations/cursor-mcp`](integrations/cursor-mcp/README.md) | Adds the remote MCP server to Cursor, with a rule for agents. |
| LangChain / x402 | [`integrations/langchain-x402`](integrations/langchain-x402/README.md) | LangChain.js tools that surface x402 payment requirements instead of paying automatically. |
| curl | [`integrations/curl`](integrations/curl/README.md) | Plain HTTP and MCP JSON-RPC examples. |
| Receipt verifier | [`integrations/verify-receipt`](integrations/verify-receipt/README.md) | Verifies Ed25519 receipts against the public JWKS. |

## Verify a receipt

```bash
curl -s -X POST https://pricing.northstarventurestudio.com/v1/extract_saas_pricing \
  -H 'content-type: application/json' \
  -d '{"vendor":"Linear"}' > result.json

node integrations/verify-receipt/verify-receipt.mjs result.json https://pricing.northstarventurestudio.com/.well-known/pricing-jwks.json
```

Exit code 0 means the signature is valid for kid `pricing-ed25519-2026-12`.

## Discovery

- Agent discovery: [`/llms.txt`](https://pricing.northstarventurestudio.com/llms.txt), [`/.well-known/mcp.json`](https://pricing.northstarventurestudio.com/.well-known/mcp.json), [`/.well-known/agent.json`](https://pricing.northstarventurestudio.com/.well-known/agent.json), [`/.well-known/agent-card.json`](https://pricing.northstarventurestudio.com/.well-known/agent-card.json), [`/openapi.json`](https://pricing.northstarventurestudio.com/openapi.json)
- Vendor directory: [`/v1/vendors`](https://pricing.northstarventurestudio.com/v1/vendors)
- Health: [`/health`](https://pricing.northstarventurestudio.com/health)
- Receipt public key: [`/.well-known/pricing-jwks.json`](https://pricing.northstarventurestudio.com/.well-known/pricing-jwks.json)
- MCP Registry manifest: [`server.json`](server.json), name `io.github.northstar-venture-studio/saas-pricing-oracle`

## Data

The curated table covers 40 vendors from their own public pricing pages, fetched on 2026-12-28: GitHub, Vercel, Cloudflare, Supabase, Datadog, Linear, Notion, Slack, Figma, Stripe, Sentry, ChatGPT, Claude, PostHog, GitLab, Jira, Asana, ClickUp, Miro, Loom, Calendly, Zapier, Auth0, Clerk, Render, Railway, Fly.io, Neon, PlanetScale, MongoDB Atlas, DigitalOcean, Heroku, Netlify, Resend, Salesforce, Zendesk, Intercom, PagerDuty, monday.com, and Docker. Every row carries its source URL and last-verified date.

Vendors outside the table can be parsed live from a caller-supplied https `pricing_url` or `pricing_text`; those results are labeled with `result_source` and low confidence. Unconfirmed feature gates are `null`, not guessed. Prices are informational list prices, not vendor quotes.

## License

The integration pack in this repository is MIT licensed. See [LICENSE](LICENSE).
