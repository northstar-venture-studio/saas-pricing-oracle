# Receipt verifier

Zero-dependency Node.js (>= 18.4) helper that checks the Ed25519 signature on a SaaS Pricing & Hidden-Tier Extractor result against the public JWKS (kid `pricing-ed25519-2026-12`).

```bash
curl -s -X POST https://pricing.northstarventurestudio.com/v1/compare_saas_tco \
  -H 'content-type: application/json' \
  -d '{"vendors":["GitHub","Sentry","Notion","Linear"],"seats":25,"billing":"annual","required":{"sso":true}}' > result.json

node verify-receipt.mjs result.json
```

If no JWKS is given, the verifier fetches `https://pricing.northstarventurestudio.com/.well-known/pricing-jwks.json`. You can pass a JWKS file or URL as the second argument.

Output is JSON, for example `{"valid":true,"kid":"pricing-ed25519-2026-12"}`. Exit code 0 means valid, 1 means invalid or unverifiable, and 2 means a usage or input error.

The signature covers the canonical, key-sorted JSON of the result without its `receipt`, plus `receipt_id`, `receipt_kid`, and `issued_at` taken from the receipt.
