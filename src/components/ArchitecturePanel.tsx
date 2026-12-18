import React, { useState } from 'react';
import { REPO_URLS } from '../data/householdData';
import { GlossaryTerm } from './GlossaryTerm';
import {
  BookOpen,
  Cloud,
  Cpu,
  Database,
  ExternalLink,
  FileCode2,
  GitBranch,
  Globe2,
  HardDrive,
  KeyRound,
  Lock,
  Puzzle,
  Server,
  ShieldCheck,
} from 'lucide-react';

type DeployMode = 'private' | 'hosted' | 'skills';
type ArtifactTab = 'ledger' | 'rules' | 'skill';

const DEPLOY_MODES: Record<
  DeployMode,
  {
    title: string;
    subtitle: string;
    badge: string;
    egress: string;
    credentials: string;
    models: string;
    writes: string;
  }
> = {
  private: {
    title: 'Isolated Private Deploy',
    subtitle: 'Run entirely on your own laptop, home server, or private VPC container.',
    badge: 'Ultimate Privacy',
    egress: 'Zero external financial data egress (local Ollama / vLLM or zero-retention API)',
    credentials: 'No bank logins — CSV / OFX / paystub PDFs parsed locally into mifo',
    models: 'Local weights (Llama, Qwen, Gemma) or BYO API key (Claude, Gemini, GPT)',
    writes: 'Approval-gated dry-run diffs; git-versioned commits in real local mifo CLI (simulated here in browser)',
  },
  hosted: {
    title: 'Managed Hosted Provider',
    subtitle: 'Zero-setup encrypted cloud workspace with automatic tax ruleset updates.',
    badge: 'Turnkey Setup',
    egress: 'Tenant-isolated encrypted vault; bring-your-own-key (BYOK) supported',
    credentials: 'Statement dropzone + optional read-only aggregator (never write-enabled)',
    models: 'Switch model provider anytime — zero lock-in to a single AI vendor',
    writes: 'Human-in-the-loop approval required before any ledger tag or export',
  },
  skills: {
    title: 'Skills in Existing Everyday Agent',
    subtitle: 'Install MoneyAdvisor specialist skills directly into your personal AI agent via MCP.',
    badge: 'Composable Skills',
    egress: 'Inherits your existing agent sandbox and data governance policies',
    credentials: 'Reads your local mifo ledger via standard MCP / CLI tool boundary',
    models: 'Runs on whatever model powers your daily agent (Antigravity, Claude, Codex)',
    writes: 'Emits structured proposals + CPA/CFP® briefs; ledger stays read-only by default',
  },
};

const ARTIFACT_SNIPPETS: Record<ArtifactTab, { filename: string; content: string }> = {
  ledger: {
    filename: 'mifo/journal/2027-01-06-proposed.diff',
    content: `# mifo local-first ledger (open-source release planned · read-only dry-run)
# Status: PENDING_USER_APPROVAL | Bank Credentials: NONE

+ 2027-01-06 * "2026 Safe-Harbor Q4 Payment Proposal (TAX-01)"
+   ; rule: IRS Form 1040-ES (110% required when prior AGI > $150k)
+   ; gap: $3,480.00 due 2027-01-15 (104.0% withheld vs 110.0%)
+   metadata:approval_state   "pending_human_signoff"
+   metadata:confirm_with     "CPA"

+ 2027-01-06 * "Cross-Alert Wash-Sale Substitution (PRT-03 <-> PRT-04)"
+   ; Rev. Rul. 2008-5: IRA buy of VXUS would permanently disallow loss
+   ; action: auto-substituted IXUS in Roth IRA rebalance proposal`,
  },
  rules: {
    filename: 'knowledge/us-tax-2027/obbba-dependent-care.yaml',
    content: `rule_id: us.irc.21+obbba.dcfsa
tax_year: "2026-filing / 2027-planning"
source_citation: "26 U.S.C. § 21 · H.R. 1 (OBBBA) $7,500 DCFSA Cap"
parameters:
  form_2441_cap_two_dependents: 6000
  form_2441_high_agi_floor_rate: 0.20   # applies at $330k AGI
  obbba_dcfsa_household_cap: 7500       # plan years after Dec 31, 2025
  fica_savings_check: "prefer_spouse_below_ss_wage_base"
confirm_with_professional:
  role: CPA
  checks:
    - "Confirm day-camp eligibility (exclude overnight camps)"
    - "Verify employer DCFSA plan adopted $7,500 OBBBA limit"`,
  },
  skill: {
    filename: 'skills/etf-lookthrough-xray/SKILL.md',
    content: `---
name: etf-lookthrough-xray
version: 0.5.0
permissions: [ledger:read, market_constituents:read, pending_proposals:read]
writes_allowed: false
model_agnostic: true
---
## Procedure
1. Read holdings across Taxable, Roth IRA, Trad IRA, and 401(k).
2. Expand ETFs (VTI, QQQ, VGT, VXUS) into issuer & sector weights.
3. Check pending proposals (e.g. PRT-03 TLH) for Rev. Rul. 2008-5 IRA wash sales.
4. Stage tax-aware Phase 1 (Roth IRA first, $0 tax) & report remaining Phase 2 gap honestly.
5. Output evidence, stacked LTCG+NIIT+state tax cost, and CFP® review questions.`,
  },
};

export const ArchitecturePanel: React.FC = () => {
  const [deployMode, setDeployMode] = useState<DeployMode>('private');
  const [artifactTab, setArtifactTab] = useState<ArtifactTab>('ledger');

  const activeDeploy = DEPLOY_MODES[deployMode];
  const activeSnippet = ARTIFACT_SNIPPETS[artifactTab];

  return (
    <section id="architecture-section" className="scroll-mt-24 space-y-6">
      {/* Intro Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-inset ring-teal-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Open &amp; Private Architecture · Data Protection First
            </div>
            <h2 className="mt-3 font-serif-editorial text-2xl font-semibold text-slate-900 sm:text-3xl">
              Own your ledger. Audit every rule. Choose your runtime.
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
              Unlike closed balance trackers that require bank logins or monetize financial product
              referrals, MoneyAdvisor separates financial state, auditable tax rules, and specialist
              skills into open layers—with approval-gated writes and zero model lock-in.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <a
              href={REPO_URLS.github}
              target="_blank"
              rel="noreferrer"
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-800 hover:border-teal-300 hover:bg-teal-50/50"
            >
              <GitBranch className="h-3.5 w-3.5 text-teal-700" />
              GitHub Repo (Demo)
              <ExternalLink className="h-3 w-3 text-slate-600" />
            </a>
            <a
              href={REPO_URLS.license}
              target="_blank"
              rel="noreferrer"
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-800 hover:border-teal-300 hover:bg-teal-50/50"
            >
              <Lock className="h-3.5 w-3.5 text-teal-700" />
              MIT License
              <ExternalLink className="h-3 w-3 text-slate-600" />
            </a>
            <a
              href={REPO_URLS.tests}
              target="_blank"
              rel="noreferrer"
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-800 hover:border-teal-300 hover:bg-teal-50/50"
            >
              <KeyRound className="h-3.5 w-3.5 text-teal-700" />
              Math Unit Tests
              <ExternalLink className="h-3 w-3 text-slate-600" />
            </a>
          </div>
        </div>

        {/* 4-Layer Open Stack */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-700 text-white">
              <Database className="h-4.5 w-4.5" />
            </div>
            <div className="mt-3 text-xs font-semibold uppercase tracking-wider text-teal-700">
              Layer 1 · Data
            </div>
            <h3 className="mt-0.5 text-sm font-bold text-slate-900">
              Local-First Ledger (mifo)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Plain-text double-entry ledger capturing paystubs, tax lots, and cashflows. Live-used
              privately since Oct 2026; public open-source release planned alongside the finals.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-700 text-white">
              <BookOpen className="h-4.5 w-4.5" />
            </div>
            <div className="mt-3 text-xs font-semibold uppercase tracking-wider text-indigo-700">
              Layer 2 · Knowledge
            </div>
            <h3 className="mt-0.5 text-sm font-bold text-slate-900">
              Pluggable Jurisdiction Rules
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Year-versioned, auditable tax rules (OBBBA $7,500 DCFSA, 110% safe harbor, Rev. Rul.
              2008-5 wash-sale logic) citing statutes instead of opaque LLM guesses.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Puzzle className="h-4.5 w-4.5" />
            </div>
            <div className="mt-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
              Layer 3 · Context Engineering
            </div>
            <h3 className="mt-0.5 text-sm font-bold text-slate-900">
              Modular Specialist Skills
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Context-engineered skills (<code className="font-mono-code text-[11px]">match-optimizer</code>,{' '}
              <code className="font-mono-code text-[11px]">tlh-washsale-guard</code>,{' '}
              <code className="font-mono-code text-[11px]">etf-lookthrough-xray</code>) enforcing
              cross-alert checks and professional briefs. Demo source is MIT-licensed on{' '}
              <a
                href={REPO_URLS.github}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-teal-800 underline"
              >
                GitHub
              </a>
              .
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-600 text-white">
              <Cpu className="h-4.5 w-4.5" />
            </div>
            <div className="mt-3 text-xs font-semibold uppercase tracking-wider text-amber-700">
              Layer 4 · Runtime
            </div>
            <h3 className="mt-0.5 text-sm font-bold text-slate-900">
              Private, Hosted, or Any Model
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Deploy isolated for total privacy, pick a managed host, swap any model API (or local
              weights), or install via MCP into your everyday agent.
            </p>
          </div>
        </div>
      </div>

      {/* Jurisdiction Packs Roadmap (Bridge to Dubai / UAE §4) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-700">
              <Globe2 className="h-4 w-4" />
              Pluggable Jurisdiction Knowledge Packs · Global &amp; Dubai Roadmap
            </div>
            <h3 className="mt-1 text-base font-bold text-slate-900 sm:text-lg">
              Starting narrow in the US—architected for cross-border &amp; UAE expat households next
            </h3>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800 ring-1 ring-indigo-200">
            Same agent core · Swappable rule pack
          </span>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-teal-900">Pack 1 · US Federal + States</span>
              <span className="rounded-full bg-teal-700 px-2 py-0.5 text-[11px] font-semibold text-white">
                Active Demo
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              401(k) match pacing, 110% Form 1040-ES safe harbor, OBBBA $7,500 DCFSA &amp; Form
              2441, Rev. Rul. 2008-5 wash-sale guard, and ETF constituent X-ray.
            </p>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-950">
                Pack 2 · US Citizens in Dubai / UAE
              </span>
              <span className="rounded-full bg-indigo-700 px-2 py-0.5 text-[11px] font-semibold text-white">
                Next Pack
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              Citizenship-based US filing + <GlossaryTerm term="FBAR" /> (FinCEN 114) threshold
              guard, <GlossaryTerm term="PFIC" /> trap detection on non-US ETFs, FEIE vs. Foreign
              Tax Credit modeling, and UAE End-of-Service Gratuity / DEWS planning.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">
                Pack 3 · UK &amp; GCC Multi-Currency
              </span>
              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                Planned
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              ISA / SIPP allowances, UK bed-and-breakfasting CGT rules, AED/USD/GBP portfolio
              currency concentration, and cross-border pension coordination.
            </p>
          </div>
        </div>
      </div>

      {/* Deployment Explorer + Inspectable Artifacts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
          <h3 className="text-sm font-bold text-slate-900">Choose Deployment &amp; Model Topology</h3>
          <p className="mt-1 text-xs text-slate-500">
            Select a topology to inspect how privacy, credentials, and model APIs behave.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setDeployMode('private')}
              className={`min-h-[44px] flex flex-col items-start rounded-xl border p-3 text-left transition ${
                deployMode === 'private'
                  ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <HardDrive
                className={`h-4 w-4 ${
                  deployMode === 'private' ? 'text-teal-700' : 'text-slate-500'
                }`}
              />
              <span className="mt-2 text-xs font-bold text-slate-900">Isolated Private</span>
              <span className="mt-0.5 text-xs text-slate-500">Local / VPC</span>
            </button>

            <button
              type="button"
              onClick={() => setDeployMode('hosted')}
              className={`min-h-[44px] flex flex-col items-start rounded-xl border p-3 text-left transition ${
                deployMode === 'hosted'
                  ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <Cloud
                className={`h-4 w-4 ${
                  deployMode === 'hosted' ? 'text-teal-700' : 'text-slate-500'
                }`}
              />
              <span className="mt-2 text-xs font-bold text-slate-900">Hosted Vault</span>
              <span className="mt-0.5 text-xs text-slate-500">Managed Cloud</span>
            </button>

            <button
              type="button"
              onClick={() => setDeployMode('skills')}
              className={`min-h-[44px] flex flex-col items-start rounded-xl border p-3 text-left transition ${
                deployMode === 'skills'
                  ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <Server
                className={`h-4 w-4 ${
                  deployMode === 'skills' ? 'text-teal-700' : 'text-slate-500'
                }`}
              />
              <span className="mt-2 text-xs font-bold text-slate-900">Agent Skills</span>
              <span className="mt-0.5 text-xs text-slate-500">BYO Agent / MCP</span>
            </button>
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-900">{activeDeploy.title}</h4>
              <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                {activeDeploy.badge}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">{activeDeploy.subtitle}</p>

            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                <dt className="font-semibold text-slate-500">Data Boundary</dt>
                <dd className="mt-0.5 text-slate-800">{activeDeploy.egress}</dd>
              </div>
              <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                <dt className="font-semibold text-slate-500">Bank &amp; Broker Access</dt>
                <dd className="mt-0.5 text-slate-800">{activeDeploy.credentials}</dd>
              </div>
              <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                <dt className="font-semibold text-slate-500">Model Freedom</dt>
                <dd className="mt-0.5 text-slate-800">{activeDeploy.models}</dd>
              </div>
              <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                <dt className="font-semibold text-slate-500">Write Governance</dt>
                <dd className="mt-0.5 text-slate-800">{activeDeploy.writes}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="min-w-0 flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <FileCode2 className="h-4 w-4 text-teal-700" />
                Inspect Sample Open Artifacts
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Plain-text, auditable files power every alert and recommendation.
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              {(
                [
                  ['ledger', 'mifo Diff'],
                  ['rules', 'Tax Rule'],
                  ['skill', 'Agent Skill'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setArtifactTab(key)}
                  className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition ${
                    artifactTab === key
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex-1 overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3.5 py-2">
              <span className="font-mono-code text-xs text-slate-300">
                {activeSnippet.filename}
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono-code text-[11px] uppercase text-teal-300">
                illustrative spec
              </span>
            </div>
            <pre className="font-mono-code overflow-x-auto p-4 text-xs leading-relaxed text-slate-200">
              <code>{activeSnippet.content}</code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
};
