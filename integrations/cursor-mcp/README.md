# Cursor MCP setup

Endpoint (Streamable HTTP, no API key for the free tier): `https://pricing.northstarventurestudio.com/mcp`

## Add the server

Add to `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global). A copy is in [`mcp.snippet.json`](mcp.snippet.json).

```json
{
  "mcpServers": {
    "saas-pricing-oracle": {
      "url": "https://pricing.northstarventurestudio.com/mcp"
    }
  }
}
```

Then open Cursor Settings, MCP, and confirm `saas-pricing-oracle` shows its two tools.

## Optional rule

Copy [`saas-pricing.mdc`](saas-pricing.mdc) to `.cursor/rules/saas-pricing.mdc` so the agent uses SaaS Pricing & Hidden-Tier Extractor at the right moment.

## Tools

- `extract_saas_pricing` — `vendor` (name or domain, e.g. `Linear`, `linear.app`), or `pricing_url` / `pricing_text`; optional `live`
- `compare_saas_tco` — `vendors` (1 to 10), optional `seats`, `billing`, `required` (or shorthand `sso`, `audit_logs`, `hipaa`)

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

Free tier: 10 calls/day per IP across both tools, then paid per call via x402 on Base.
