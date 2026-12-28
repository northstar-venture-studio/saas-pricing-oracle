// SaaS Pricing & Hidden-Tier Extractor — LangChain.js tools over the HTTP API, with x402 payment requirements surfaced.
// MIT. Node >= 18. Requires @langchain/core and zod (see package.json).
//
// These tools never pay automatically. While the free tier lasts, a call returns the signed result.
// After the free tier, the service answers HTTP 402; the tool returns the decoded x402 v2 payment
// requirements so the calling agent (or its wallet) can decide whether to pay.
import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import { pathToFileURL } from "node:url";

export const BASE_URL = process.env.SAAS_PRICING_ORACLE_BASE_URL || "https://pricing.northstarventurestudio.com";

function decodePaymentRequired(header) {
  if (!header) return null;
  try {
    return JSON.parse(Buffer.from(header, "base64").toString("utf8"));
  } catch {
    try {
      return JSON.parse(header);
    } catch {
      return { raw: header };
    }
  }
}

export async function callSaasPricingOracle(tool, input, { paymentSignature } = {}) {
  const headers = { "content-type": "application/json" };
  if (paymentSignature) headers["PAYMENT-SIGNATURE"] = paymentSignature;
  const res = await fetch(`${BASE_URL}/v1/${tool}`, { method: "POST", headers, body: JSON.stringify(input) });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text }; }
  if (res.status === 402) {
    return {
      status: 402,
      payment_required: true,
      payment: decodePaymentRequired(res.headers.get("payment-required")),
      body,
      note: "Free tier exhausted. Pay $0.005 USDC (extract_saas_pricing) or $0.010 USDC (compare_saas_tco) on Base via x402 and retry with a PAYMENT-SIGNATURE header.",
    };
  }
  return body;
}

const extractSchema = z.object({
  vendor: z.string().optional().describe("Vendor name or domain, e.g. Linear, linear.app."),
  pricing_url: z.string().optional().describe("Optional https pricing page URL to fetch and parse live (public hosts only)."),
  pricing_text: z.string().max(120000).optional().describe("Optional pricing page text or HTML the agent already fetched."),
  live: z.boolean().optional().describe("Parse live even when the vendor is curated."),
});

const compareSchema = z.object({
  vendors: z.array(z.union([z.string(), z.record(z.unknown())])).min(1).max(10).describe("1 to 10 vendor names/domains or normalized vendor objects."),
  seats: z.number().int().min(1).max(1000000).optional().describe("Seat (or host) count. Default 1."),
  billing: z.enum(["monthly", "annual"]).optional().describe("Billing cadence. Default annual."),
  required: z.object({ sso: z.boolean().optional(), audit_logs: z.boolean().optional(), hipaa: z.boolean().optional() }).optional().describe("Required enterprise features."),
  sso: z.boolean().optional().describe("Shorthand for required.sso."),
  audit_logs: z.boolean().optional().describe("Shorthand for required.audit_logs."),
  hipaa: z.boolean().optional().describe("Shorthand for required.hipaa."),
});

export const extractSaasPricing = new DynamicStructuredTool({
  name: "extract_saas_pricing",
  description:
    "Use when evaluating a SaaS signup: extract normalized tiers, prices, billing cadence and hidden enterprise gates such as the SSO tax. Returns sources and an Ed25519-signed receipt.",
  schema: extractSchema,
  func: async (input) => JSON.stringify(await callSaasPricingOracle("extract_saas_pricing", input)),
});

export const compareSaasTco = new DynamicStructuredTool({
  name: "compare_saas_tco",
  description:
    "Use when comparing SaaS vendors: compute 12-month TCO, the forced tier for required features and the enterprise-feature tax, ranked cheapest first. Returns an Ed25519-signed receipt.",
  schema: compareSchema,
  func: async (input) => JSON.stringify(await callSaasPricingOracle("compare_saas_tco", input)),
});

export const saasPricingOracleTools = [extractSaasPricing, compareSaasTco];

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(await extractSaasPricing.invoke({"vendor": "Linear"}));
  console.log(await compareSaasTco.invoke({"vendors": ["GitHub", "Sentry", "Notion", "Linear"], "seats": 25, "billing": "annual", "required": {"sso": true}}));
}
