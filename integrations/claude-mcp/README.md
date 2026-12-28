# Claude MCP setup

SaaS Pricing & Hidden-Tier Extractor is a remote Streamable HTTP MCP server. No API key is needed for the free tier (10 calls/day per IP across both tools, then paid per call via x402 on Base).

Endpoint: `https://pricing.northstarventurestudio.com/mcp`

## Claude Code

```bash
claude mcp add --transport http saas-pricing-oracle https://pricing.northstarventurestudio.com/mcp
claude mcp list
```

## Claude Desktop

Add to `claude_desktop_config.json` (Settings, Developer, Edit Config). Claude Desktop connects to remote servers through `mcp-remote`:

```json
{
  "mcpServers": {
    "saas-pricing-oracle": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://pricing.northstarventurestudio.com/mcp"
      ]
    }
  }
}
```

Restart Claude Desktop after saving.

## Tools

- `extract_saas_pricing` — `{"vendor":"Linear"}`
- `compare_saas_tco` — `{"vendors":["GitHub","Sentry","Notion","Linear"],"seats":25,"billing":"annual","required":{"sso":true}}`

Ask, for example: "Which of GitHub, Sentry, Notion and Linear is cheapest for 25 seats on annual billing if we need SSO, and what is the SSO tax?"

Each result includes an Ed25519-signed receipt. Verify it with [`../verify-receipt`](../verify-receipt/README.md).
