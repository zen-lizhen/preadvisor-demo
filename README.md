# MoneyAdvisor — Continuous Financial Setup Agent (Public Demo)

Public interactive prototype for **MoneyAdvisor**, a continuous financial specialist agent that monitors household tax, portfolio, and benefits setup—and prepares structured, evidence-backed items to confirm with a licensed CPA or CFP® professional.

**Live Public Demo:** https://preadvisor-demo.vercel.app

> **Educational Simulation Notice:** Uses fictional household data (*Maya & Devon Patel*, Married Filing Jointly, Denver, CO, snapshot dated **January 6, 2027**). No login, no bank credentials, approval-gated writes only. Not individualized tax, legal, or investment advice.

## What's Real vs. Simulated in This Public Web Demo

| Component | Status in Web Demo | Production / Agent Architecture |
|---|---|---|
| **Financial & Tax Math Engine** ([src/lib/financialModel.ts](src/lib/financialModel.ts)) | **Real & unit-tested** (`npm test`) — 401(k) match/cashflow, 110% Form 1040-ES safe harbor, OBBBA $7,500 DCFSA + FICA, TLH $3k ordinary offset + carryforward, Rev. Rul. 2008-5 wash-sale conflict detector, and exact ETF look-through + 23.2% stacked LTCG rebalance math. | Shared directly with the specialist skills layer. |
| **Household Ledger & Statements** | **Simulated fictional snapshot** (`Jan 6, 2027`) for Maya & Devon Patel. | Local-first plain-text `mifo` double-entry ledger (privately live-used since Oct 2026; public open-source release planned). |
| **Agent Execution Traces & Q&A** | **Simulated replay** of tool calls (`mifo.read_payroll`, `wash_sale_guard.check_pending_proposals`, etc.) so the public demo works with zero API keys or logins. | Live MCP / CLI tool execution inside an isolated private deploy or existing everyday agent. |
| **Decision Journal** | **Browser-persisted** (`localStorage`) with 3-stage lifecycle (`Approved → Done → Verified`). | Git-versioned plain-text entries committed to the local `mifo` ledger. |

## Highlights
- **Conversation-First Agent Demo (4-Scene Interactive Story):** No cluttered dashboard—watch **MoneyAdvisor** wake up proactively on a `mifo` paystub/W-2 import, explain new tax rules (IRS 110% Form 1040-ES safe harbor & OBBBA $7,500 DCFSA + FICA), listen to Maya & Devon's real-life constraints, save preferences to **Household Memory**, push back on trade-offs, catch a **Rev. Rul. 2008-5 IRA wash-sale conflict** across proposals, and confirm execution 2 weeks later without repeat nagging.
- **Interactive Branch Points & Inline Tools:** Try different household choices (6.0% buffer-first vs. 10.0% stretch 401(k); hold direct NVDA RSUs for $0 tax vs. $12k trim at 23.2% stacked tax), with inline quarantined 401(k) slider sandbox and ETF Look-Through X-Ray chart on demand.
- **Live Agent State Rail & Brief Export:** Quietly builds **Household Memory**, **Staged Plan + `mifo` dry-run diff**, and a **CPA / CFP® Brief** (Copy `.md`, Download `.md`, Print/PDF) as the conversation unfolds.
- **International Jury Friendly:** Hover/tap acronym glossary tooltips (`401(k)`, `DCFSA`, `ETF look-through`, `tax-loss harvest`, `NIIT`, `PFIC`, `FBAR`) plus a pluggable Jurisdiction Packs roadmap highlighting US citizens living in Dubai / UAE.

## Local Development & Tests

```bash
npm install
npm test        # Vitest unit tests for financialModel.ts
npm run dev     # Local dev server
npm run build   # TypeScript check + Vite production bundle
```

## Deployment

- **Do not enable Vercel GitHub auto-deployment.**
- Trigger production deployments explicitly via the Vercel CLI after every PR merge:

```bash
npm test && npm run build && vercel --prod
```

## License

MIT — see [LICENSE](LICENSE).
