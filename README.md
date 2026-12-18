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
- **Focused Pre-Tax-Season Scenario (Jan 6, 2027):** Urgent Jan 15 Form 1040-ES 110% safe-harbor check (`TAX-01`), 2026 Form 2441 + OBBBA $7,500 DCFSA comparison with FICA (`TAX-02`), 2027 401(k) match simulator (`BEN-01`), tax-loss harvest with cross-alert Rev. Rul. 2008-5 IRA wash-sale guard (`PRT-03`), and multi-phase ETF look-through X-ray (`PRT-04`).
- **Split Value KPIs & Sandbox Isolation:** Separates recurring value, 2026 filing one-offs, and tax deferrals; simulator sliders never leak into KPIs until approved.
- **CPA / CFP® Brief Export:** Copy Markdown, download `.md`, or print/save PDF (includes selected 401(k) rate, lifecycle statuses, dismissal reasons, and disclaimer).
- **International Jury Friendly:** Hover/tap acronym glossary tooltips (`401(k)`, `DCFSA`, `NIIT`, `PFIC`, `FBAR`, etc.) plus a pluggable Jurisdiction Packs roadmap highlighting US citizens living in Dubai / UAE.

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
