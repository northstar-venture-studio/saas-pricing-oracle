# curl examples

Base URL: `https://pricing.northstarventurestudio.com`

## Health and discovery

```bash
curl -s https://pricing.northstarventurestudio.com/health
curl -s https://pricing.northstarventurestudio.com/llms.txt
curl -s https://pricing.northstarventurestudio.com/v1/vendors
curl -s https://pricing.northstarventurestudio.com/.well-known/pricing-jwks.json
```

## extract_saas_pricing

```bash
curl -s -X POST https://pricing.northstarventurestudio.com/v1/extract_saas_pricing \
  -H 'content-type: application/json' \
  -d '{"vendor":"Linear"}'
```

## compare_saas_tco

```bash
curl -s -X POST https://pricing.northstarventurestudio.com/v1/compare_saas_tco \
  -H 'content-type: application/json' \
  -d '{"vendors":["GitHub","Sentry","Notion","Linear"],"seats":25,"billing":"annual","required":{"sso":true}}'
```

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

## MCP over JSON-RPC

```bash
curl -s https://pricing.northstarventurestudio.com/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"curl","version":"1.0"}}}'

curl -s https://pricing.northstarventurestudio.com/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"extract_saas_pricing","arguments":{"vendor":"Linear"}}}'
```

## Paid calls (x402 v2)

The tools share 10 free calls/day per IP, then cost $0.005 USDC (`extract_saas_pricing`) or $0.010 USDC (`compare_saas_tco`) per call on Base. Once the free tier is used, the service returns HTTP 402 with a `PAYMENT-REQUIRED` header. A paying client retries with a `PAYMENT-SIGNATURE` header, and a settled response includes `PAYMENT-RESPONSE`.
