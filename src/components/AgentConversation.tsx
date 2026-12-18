import React, { useEffect, useRef, useState } from 'react';
import {
  Choice401k,
  ChoiceNvda,
  SIM_10PCT,
  ToolCallTrace,
} from '../data/conversationScript';
import {
  DEPENDENT_CARE_CALC,
  NVDA_TRIM_AMOUNT,
  NVDA_TRIM_EST_GAIN,
  NVDA_TRIM_STACKED_TAX,
  PORTFOLIO_CURRENT,
  PORTFOLIO_PHASE1A,
  PORTFOLIO_PHASE1AB,
  RECOMMENDED_401K_SIM,
  SAFE_HARBOR_CALC,
  TLH_CALC,
} from '../lib/financialModel';
import { GlossaryTerm } from './GlossaryTerm';
import { MatchSimulator } from './MatchSimulator';
import { EtfLookthroughChart } from './EtfLookthroughChart';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FastForward,
  FileText,
  GitCompareArrows,
  Layers,
  Lock,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';

interface AgentConversationProps {
  currentBeat: number;
  choice401k: Choice401k;
  choiceNvda: ChoiceNvda;
  approved: boolean;
  preview401kRate: number;
  onPreview401kChange: (rate: number) => void;
  onAdvanceBeat: (targetBeat: number) => void;
  onSelect401k: (choice: Choice401k) => void;
  onSelectNvda: (choice: ChoiceNvda) => void;
  onApprovePlan: () => void;
  onDownloadBrief: () => void;
  onOpenBriefTab: () => void;
  onReplay: () => void;
}

const ToolTraceBlock: React.FC<{
  title: string;
  traces: ToolCallTrace[];
  defaultOpen?: boolean;
}> = ({ title, traces, defaultOpen = false }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="mb-2.5 overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-slate-100">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[38px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition hover:bg-slate-900"
      >
        <span className="flex items-center gap-1.5 font-mono-code text-teal-300">
          <Terminal className="h-3.5 w-3.5 shrink-0" />
          <span>{title}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-slate-300">
          <span>{traces.length} calls</span>
          {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </span>
      </button>
      {open && (
        <div className="space-y-1.5 border-t border-slate-800 px-3 py-2.5 font-mono-code text-xs">
          {traces.map((t, i) => (
            <div
              key={i}
              className={`rounded-lg px-2.5 py-1.5 ${
                t.highlight ? 'bg-teal-950/80 ring-1 ring-teal-700/70' : 'bg-slate-900/80'
              }`}
            >
              <div className="text-teal-300">{t.tool}</div>
              <div className="mt-0.5 text-slate-200">↳ {t.result}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const AgentBubble: React.FC<{
  timestamp: string;
  children: React.ReactNode;
}> = ({ timestamp, children }) => (
  <div className="flex items-start gap-3">
    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs">
      <Bot className="h-4.5 w-4.5" />
    </div>
    <div className="min-w-0 flex-1">
      <div className="mb-1 flex items-center gap-2 text-xs">
        <span className="font-bold text-slate-900">MoneyAdvisor</span>
        <span className="text-slate-600">{timestamp}</span>
      </div>
      <div className="rounded-2xl rounded-tl-sm border border-slate-200/90 bg-white p-4 shadow-xs text-sm leading-relaxed text-slate-800 space-y-3">
        {children}
      </div>
    </div>
  </div>
);

const HumanBubble: React.FC<{
  speaker: 'Maya Patel' | 'Devon Patel';
  timestamp: string;
  children: React.ReactNode;
}> = ({ speaker, timestamp, children }) => (
  <div className="flex justify-end">
    <div className="max-w-[90%] sm:max-w-[82%]">
      <div className="mb-1 flex items-center justify-end gap-2 text-xs">
        <span className="text-slate-600">{timestamp}</span>
        <span className="font-semibold text-slate-800">{speaker}</span>
      </div>
      <div className="rounded-2xl rounded-tr-sm bg-slate-900 px-4 py-3 text-sm leading-relaxed text-slate-50 shadow-xs">
        {children}
      </div>
    </div>
  </div>
);

const EventDivider: React.FC<{ label: string; highlight?: boolean }> = ({
  label,
  highlight = false,
}) => (
  <div className="flex items-center gap-3 py-2">
    <div className="h-px flex-1 bg-slate-200" />
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        highlight
          ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
          : 'bg-slate-100 text-slate-700 ring-1 ring-slate-200'
      }`}
    >
      <Zap className="h-3 w-3" />
      {label}
    </span>
    <div className="h-px flex-1 bg-slate-200" />
  </div>
);

const MemorySavedBadge: React.FC<{ text: string }> = ({ text }) => (
  <div className="flex items-start gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs text-indigo-950">
    <Brain className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" />
    <div>
      <span className="font-bold text-indigo-900">Saved to Household Memory:</span> {text}
    </div>
  </div>
);

export const AgentConversation: React.FC<AgentConversationProps> = ({
  currentBeat,
  choice401k,
  choiceNvda,
  approved,
  preview401kRate,
  onPreview401kChange,
  onAdvanceBeat,
  onSelect401k,
  onSelectNvda,
  onApprovePlan,
  onDownloadBrief,
  onOpenBriefTab,
  onReplay,
}) => {
  const [showInlineSim, setShowInlineSim] = useState(false);
  const [showInlineXray, setShowInlineXray] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (currentBeat > 0 && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [currentBeat]);

  const simChosen401k = choice401k === '6pct' ? RECOMMENDED_401K_SIM : SIM_10PCT;
  const chosen401kRateNum = choice401k === '6pct' ? 6.0 : 10.0;

  const nvdaCurrent = PORTFOLIO_CURRENT.breakdown[0].totalPct;
  const aaplCurrent = PORTFOLIO_CURRENT.breakdown[1].totalPct;
  const nvda1a = PORTFOLIO_PHASE1A.breakdown[0].totalPct;
  const aapl1a = PORTFOLIO_PHASE1A.breakdown[1].totalPct;
  const nvda1ab = PORTFOLIO_PHASE1AB.breakdown[0].totalPct;
  const aapl1ab = PORTFOLIO_PHASE1AB.breakdown[1].totalPct;

  return (
    <div className="space-y-5">
      {/* SCENE 1 — BEAT 0: PROACTIVE WAKE-UP */}
      <EventDivider label="Jan 6, 2027 · 8:42 AM · Weekly check triggered by W-2 & PP01 import into mifo" />

      <AgentBubble timestamp="Jan 6, 8:42 AM">
        <ToolTraceBlock
          title="Proactive trigger · mifo.file_imported('2026-w2', 'devon-2027-pp01')"
          defaultOpen
          traces={[
            {
              tool: 'mifo.read_tax_return("2025-form-1040")',
              result: `2025 AGI $${SAFE_HARBOR_CALC.priorYearAgi.toLocaleString()} (> $150k) · Prior tax $${SAFE_HARBOR_CALC.priorYearTax.toLocaleString()}`,
            },
            {
              tool: 'rules.load("us.irs.1040es.safe_harbor")',
              result: `110% safe harbor required = $${SAFE_HARBOR_CALC.requiredSafeHarborAmount.toLocaleString()} (withheld $${SAFE_HARBOR_CALC.ytdWithholding.toLocaleString()} = 104.0% → $${SAFE_HARBOR_CALC.shortfall.toLocaleString()} gap)`,
              highlight: true,
            },
            {
              tool: 'mifo.read_payroll("devon-2027-pp01")',
              result: `Devon 401(k) 3.5% vs 6.0% match cap (no true-up) → $${RECOMMENDED_401K_SIM.deltaMatch.toLocaleString()}/yr gap`,
            },
          ]}
        />

        <p>
          Morning Maya &amp; Devon — nobody had to log in, I just noticed your 2026 W-2 totals and
          Devon’s first 2027 paystub land in <code className="font-mono-code text-xs">mifo</code>.
          Two time-sensitive items before next week:
        </p>

        <ol className="space-y-2 pl-4 list-decimal text-slate-800">
          <li>
            <strong>Jan 15 deadline (9 days):</strong> Your 2026 federal withholding reached{' '}
            <strong className="tabular-nums">104% ($60,320)</strong> of 2025 tax—which sounds safe,
            except above $150k AGI the IRS <GlossaryTerm term="1040-ES" /> safe harbor is{' '}
            <strong>110% ($63,800)</strong>. That leaves a{' '}
            <strong className="tabular-nums text-rose-700">$3,480 gap</strong> (~$183 estimated
            penalty risk).
          </li>
          <li>
            <strong>Next paycheck (PP02):</strong> Devon’s 2027 <GlossaryTerm term="401(k)" /> is
            still at <strong>3.5%</strong>. Because Acme Cloud matches <strong>100% up to 6.0%</strong>{' '}
            with <em>no year-end true-up</em>, you’re leaving{' '}
            <strong className="tabular-nums text-teal-800">
              ${RECOMMENDED_401K_SIM.deltaMatch.toLocaleString()}/yr
            </strong>{' '}
            of employer match behind starting this month.
          </li>
        </ol>

        <p>Want to talk through these before I stage anything for your <GlossaryTerm term="CPA" /> or <GlossaryTerm term="CFP®" />?</p>

        {/* Disclaimer right next to the first recommendation */}
        <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>
            <strong>Educational simulation on fictional data.</strong> Not tax, legal, or investment
            advice. Confirm every action with a licensed professional.
          </span>
        </div>
      </AgentBubble>

      {/* Prompt to advance Beat 0 -> Beat 1 */}
      {currentBeat === 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onAdvanceBeat(1)}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-left text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
          >
            <span>
              Reply as Maya: “Wait—104% isn’t enough? And didn’t we spend a lot on childcare?”
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-teal-300" />
          </button>
        </div>
      )}

      {/* SCENE 2 — BEAT 1: NEW TAX RULE (OBBBA $7,500 DCFSA + FORM 2441) */}
      {currentBeat >= 1 && (
        <>
          <HumanBubble speaker="Maya Patel" timestamp="Jan 6, 8:44 AM">
            Wait—we withheld 104% of last year’s tax and we’re still short? Also, before we send
            extra cash to the IRS, didn’t we spend a lot on after-school care last year?
          </HumanBubble>

          <AgentBubble timestamp="Jan 6, 8:44 AM">
            <ToolTraceBlock
              title="Tax rule & expense scan · OBBBA $7,500 DCFSA + Form 2441"
              traces={[
                {
                  tool: 'mifo.query_expenses(category="childcare", year=2026)',
                  result: `11 ACH entries to Oakridge Youth Care (EIN XX-XXX0482) = $${DEPENDENT_CARE_CALC.annualChildcareSpend.toLocaleString()}`,
                },
                {
                  tool: 'mifo.read_payroll_deductions(code="DCFSA", year=2026)',
                  result: '$0 elected by Maya or Devon in 2026',
                },
                {
                  tool: 'rules.load("us.irc.21+obbba_dcfsa_7500")',
                  result: `2026 Form 2441 = $${DEPENDENT_CARE_CALC.form2441Credit2026.toLocaleString()} credit; H.R. 1 (OBBBA) raised DCFSA cap to $${DEPENDENT_CARE_CALC.obbbaDcfsaLimit.toLocaleString()}`,
                  highlight: true,
                },
                {
                  tool: 'tax.compare_dcfsa_spouse(maya=$188k, devon=$142k)',
                  result: `Devon (< SS cap) saves $${DEPENDENT_CARE_CALC.dcfsaIncomeTaxSavings.toLocaleString()} income tax + $${DEPENDENT_CARE_CALC.dcfsaFicaSavings} FICA = $${DEPENDENT_CARE_CALC.dcfsaTotalSavings.toLocaleString()}/yr`,
                },
              ]}
            />

            <p>
              Right—the 100% rule only covers up to $150k AGI. At your $315k prior-year AGI, the IRS
              requires <strong>110%</strong>, <em>unless</em> your CPA confirms $60,320 already
              covers <strong>90% of your actual 2026 tax</strong>.
            </p>

            <p>
              And good catch on childcare—I found{' '}
              <strong className="tabular-nums">$7,400</strong> paid to Oakridge Youth Care across 11
              ledger entries in 2026 with $0 in a <GlossaryTerm term="DCFSA" />:
            </p>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3 text-xs">
                <div className="font-bold uppercase tracking-wider text-teal-800">
                  2026 Return (Due Apr 15)
                </div>
                <div className="mt-1 tabular-nums text-base font-bold text-teal-900">
                  +${DEPENDENT_CARE_CALC.form2441Credit2026.toLocaleString()} Form 2441 Credit
                </div>
                <p className="mt-1 text-slate-700">
                  20% × $6,000 two-child cap (high earners stay at 20% floor). Also helps your CPA
                  check that 90% safe-harbor test before Jan 15.
                </p>
              </div>
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 text-xs">
                <div className="font-bold uppercase tracking-wider text-indigo-800">
                  New Rule · <GlossaryTerm term="OBBBA" /> $7,500 DCFSA
                </div>
                <div className="mt-1 tabular-nums text-base font-bold text-indigo-950">
                  +${DEPENDENT_CARE_CALC.dcfsaTotalSavings.toLocaleString()}/yr via Devon
                </div>
                <p className="mt-1 text-slate-700">
                  Limit jumped $5k → <strong>$7,500</strong>. Routing $7,400 via Devon’s payroll
                  (&lt; SS cap) saves $2,102 tax + $566 <GlossaryTerm term="FICA" /> (+$1,468/yr
                  better). 2027 enrollment is closed—queued for Nov 2027 (or{' '}
                  <GlossaryTerm term="QLE" />).
                </p>
              </div>
            </div>

            <MemorySavedBadge text="Queued Nov 2027 open-enrollment reminder for $7,400 OBBBA DCFSA on Devon’s payroll (and staged CPA check for 90% test + Form 2441 receipts)." />
          </AgentBubble>
        </>
      )}

      {/* BRANCH POINT A — CHOOSE DEVON'S 401(k) RESPONSE */}
      {currentBeat === 1 && (
        <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-teal-800">
            Interactive Choice 1 of 2 · Reply as Devon (Test Agent Memory &amp; Trade-Off Pushback)
          </div>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onSelect401k('6pct')}
              className="min-h-[44px] rounded-xl border border-slate-900 bg-slate-900 p-3.5 text-left text-xs leading-relaxed text-white shadow-xs transition hover:bg-slate-800"
            >
              <div className="font-bold text-teal-300">Option A1 · Cash Buffer First (6.0%)</div>
              <p className="mt-1 text-slate-100">
                “Hold on—we’re building our cash reserve from 4.5 to 6 months and saving for summer
                travel. Don’t max my 401(k); just bump me to 6% for the match.”
              </p>
            </button>
            <button
              type="button"
              onClick={() => onSelect401k('10pct')}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white p-3.5 text-left text-xs leading-relaxed text-slate-800 shadow-xs transition hover:border-teal-600 hover:bg-teal-50/30"
            >
              <div className="font-bold text-indigo-700">Option A2 · Catch Up Faster (10.0%)</div>
              <p className="mt-1 text-slate-700">
                “Let’s push harder and jump straight to 10% so we catch up on retirement faster.”
              </p>
            </button>
          </div>
        </div>
      )}

      {/* SCENE 3A — BEAT 2: DEVON'S RATIONALIZATION + MEMORY + TRADE-OFF PUSHBACK */}
      {currentBeat >= 2 && (
        <>
          <HumanBubble speaker="Devon Patel" timestamp="Jan 6, 8:46 AM">
            {choice401k === '6pct'
              ? 'Hold on—we’re trying to grow our emergency fund from 4.5 to 6 months and keep cash for summer family travel. Let’s NOT max my 401(k). Just bump me to 6% to capture the match.'
              : 'Actually, let’s push harder and bump me straight to 10% to catch up on retirement faster.'}
          </HumanBubble>

          <AgentBubble timestamp="Jan 6, 8:46 AM">
            <ToolTraceBlock
              title={`Trade-off check & memory write · sim.devon_401k(${chosen401kRateNum.toFixed(1)}%)`}
              traces={[
                {
                  tool: `sim.devon_401k(rate=${chosen401kRateNum.toFixed(1)}%)`,
                  result: `${simChosen401k.biweeklyTakeHomeChange}/paycheck net · +$${simChosen401k.deltaMatch.toLocaleString()}/yr match · +$${simChosen401k.annualTaxDeferral.toLocaleString()}/yr tax deferral · 12-mo cash = ${simChosen401k.reserve12MoMonths} mo`,
                },
                {
                  tool:
                    choice401k === '6pct'
                      ? 'memory.write("household.cash_priority")'
                      : 'memory.write("household.retirement_priority")',
                  result:
                    choice401k === '6pct'
                      ? 'Saved: cap Devon 401(k) at 6.0% until liquid reserve reaches 6.0 mo ($72k)'
                      : 'Saved: stretch to 10.0%; watch if cash reserve dips below 4.0 mo',
                  highlight: true,
                },
              ]}
            />

            {choice401k === '6pct' ? (
              <>
                <p>
                  Makes total sense—I’ve <strong>saved your 6-month buffer &amp; travel priority to memory</strong>{' '}
                  so I won’t keep nudging you to max out 401(k) until cash hits $72,000.
                </p>
                <p>
                  Here’s the exact trade-off at <strong>6.0%</strong>: your take-home drops only{' '}
                  <strong className="tabular-nums">-$98 per paycheck</strong> (-$212/mo after the
                  28.4% pre-tax shield), you capture the full{' '}
                  <strong className="tabular-nums text-teal-800">+$3,550/yr match</strong> plus{' '}
                  <strong className="tabular-nums">$1,008/yr tax deferral</strong> (projected{' '}
                  <strong className="tabular-nums">+$98,097</strong> over 10 years), and your
                  12-month emergency reserve still reaches <strong>5.8 months</strong> (~6 weeks
                  later to hit 6.0 mo).
                </p>
              </>
            ) : (
              <>
                <p>
                  <strong>Quick trade-off pushback before I stage 10.0%:</strong> jumping to 10%
                  raises your 10-year retirement projection to{' '}
                  <strong className="tabular-nums text-indigo-800">
                    +${SIM_10PCT.tenYearReserveDelta.toLocaleString()}
                  </strong>
                  , <em>but</em> cuts biweekly take-home by{' '}
                  <strong className="tabular-nums text-amber-800">
                    ${SIM_10PCT.biweeklyTakeHomeChange}/paycheck
                  </strong>{' '}
                  (-${Math.abs(SIM_10PCT.monthlyTakeHomeChange)}/mo), slowing your 12-month cash
                  reserve build to <strong>{SIM_10PCT.reserve12MoMonths} months</strong> (vs. 5.8 mo
                  at 6%).
                </p>
                <p>
                  I’ve saved 10.0% for now—you can switch back to 6.0% below anytime, and I’ll watch
                  your liquid reserve floor.
                </p>
              </>
            )}

            <MemorySavedBadge
              text={
                choice401k === '6pct'
                  ? 'household.cash_priority — Cap Devon 401(k) at 6.0% match until cash reaches 6.0 mo ($72k).'
                  : 'household.retirement_priority — Devon 401(k) at 10.0%; monitor 4.0-mo cash reserve floor.'
              }
            />

            {/* Switch choice OR open inline quarantined simulator */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onSelect401k(choice401k === '6pct' ? '10pct' : '6pct')}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Try {choice401k === '6pct' ? '10.0% pushback' : '6.0% buffer-first'} branch
              </button>
              <button
                type="button"
                onClick={() => setShowInlineSim((v) => !v)}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {showInlineSim ? 'Hide' : 'Open'} interactive 401(k) slider sandbox
              </button>
            </div>

            {showInlineSim && (
              <div className="pt-2">
                <MatchSimulator
                  ratePct={preview401kRate}
                  appliedRatePct={chosen401kRateNum}
                  onRateChange={onPreview401kChange}
                  onResetPreview={() => onPreview401kChange(chosen401kRateNum)}
                  isApproved={approved}
                />
              </div>
            )}
          </AgentBubble>
        </>
      )}

      {/* Advance Beat 2 -> Beat 3 */}
      {currentBeat === 2 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onAdvanceBeat(3)}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
          >
            <span>Reply as Maya: “Great—anything hiding in our investments?”</span>
            <ArrowRight className="h-4 w-4 shrink-0 text-teal-300" />
          </button>
        </div>
      )}

      {/* SCENE 3B — BEAT 3: PORTFOLIO TLH + HIDDEN ETF OVERLAP */}
      {currentBeat >= 3 && (
        <>
          <HumanBubble speaker="Maya Patel" timestamp="Jan 6, 8:48 AM">
            Great—anything hiding in our investments while we’re at it?
          </HumanBubble>

          <AgentBubble timestamp="Jan 6, 8:48 AM">
            <ToolTraceBlock
              title="Portfolio scan · tax lots + ETF constituent look-through"
              traces={[
                {
                  tool: 'mifo.scan_tax_lots(loss_min=1500)',
                  result: `Lot #${TLH_CALC.lotId}: 655 sh VXUS at -$${TLH_CALC.absLoss.toLocaleString()} ST loss (≈$${TLH_CALC.currentYearTaxDeferral} deferral + $${TLH_CALC.carryforwardLoss.toLocaleString()} c/f); DRIP ON`,
                },
                {
                  tool: 'market.expand_etf_constituents(["VTI","QQQ","VGT","VXUS"])',
                  result: `NVDA ${nvdaCurrent}% (vs 5.0% surface!), AAPL ${aaplCurrent}%, Top-3 ${PORTFOLIO_CURRENT.top3CombinedPct}%, Tech ${PORTFOLIO_CURRENT.techSectorPct}% (IPS cap 28%)`,
                  highlight: true,
                },
              ]}
            />

            <p>Two things stand out across your $475,000 portfolio:</p>
            <ul className="space-y-2 pl-4 list-disc">
              <li>
                <strong>
                  <GlossaryTerm term="tax-loss harvest">Tax-loss harvest</GlossaryTerm> (`PRT-03`):
                </strong>{' '}
                Taxable Lot <code className="font-mono-code text-xs">#{TLH_CALC.lotId}</code> of{' '}
                <strong>VXUS</strong> sits at{' '}
                <strong className="tabular-nums text-rose-700">-$4,847</strong> short-term loss
                (≈<strong>$852</strong> tax deferral on the $3,000 ordinary cap +{' '}
                <strong>$1,847</strong> carryforward). Zero trailing 30-day buys across 6 accounts,
                but <strong>VXUS <GlossaryTerm term="DRIP" /> is ON</strong>—pause it before
                swapping into <strong>IXUS</strong>.
              </li>
              <li>
                <strong>
                  Hidden <GlossaryTerm term="ETF look-through">ETF look-through</GlossaryTerm>{' '}
                  overlap (`PRT-04`):
                </strong>{' '}
                Your brokerage shows direct <strong>NVDA at 5.0%</strong>, but expanding VTI, QQQ,
                and your Roth IRA’s VGT pushes <strong>NVDA to {nvdaCurrent}%</strong> ($53.7k),{' '}
                <strong>AAPL to {aaplCurrent}%</strong>, and{' '}
                <strong>Tech to {PORTFOLIO_CURRENT.techSectorPct}%</strong> (IPS cap: 28%).
              </li>
            </ul>
            <p>How aggressively do you want to reduce the NVDA / Tech overlap?</p>
          </AgentBubble>
        </>
      )}

      {/* BRANCH POINT B — CHOOSE MAYA'S NVDA RATIONALIZATION */}
      {currentBeat === 3 && (
        <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-teal-800">
            Interactive Choice 2 of 2 · Reply as Maya (Rationalize Tax vs. Risk Trade-Off)
          </div>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onSelectNvda('hold-nvda')}
              className="min-h-[44px] rounded-xl border border-slate-900 bg-slate-900 p-3.5 text-left text-xs leading-relaxed text-white shadow-xs transition hover:bg-slate-800"
            >
              <div className="font-bold text-teal-300">Option B1 · Hold Direct NVDA ($0 Tax Now)</div>
              <p className="mt-1 text-slate-100">
                “I don’t want to sell our direct NVDA RSUs and pay a big tax bill right now. Just
                rebalance inside the Roth IRA for $0 tax and revisit NVDA later.”
              </p>
            </button>
            <button
              type="button"
              onClick={() => onSelectNvda('trim-nvda')}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white p-3.5 text-left text-xs leading-relaxed text-slate-800 shadow-xs transition hover:border-teal-600 hover:bg-teal-50/30"
            >
              <div className="font-bold text-indigo-700">
                Option B2 · Trim $12k NVDA Too (Cut Risk Faster)
              </div>
              <p className="mt-1 text-slate-700">
                “Let’s trim $12k of direct NVDA RSUs too—what’s the actual all-in tax hit?”
              </p>
            </button>
          </div>
        </div>
      )}

      {/* SCENE 3B REPLY — BEAT 4: MEMORY + HONEST TRADE-OFF + CROSS-ALERT REV. RUL. 2008-5 CATCH */}
      {currentBeat >= 4 && (
        <>
          <HumanBubble speaker="Maya Patel" timestamp="Jan 6, 8:50 AM">
            {choiceNvda === 'hold-nvda'
              ? 'Honestly, I don’t want to sell our direct NVDA RSUs and trigger a big tax bill right now. Can we just rebalance inside the Roth IRA for $0 tax and revisit NVDA later?'
              : 'Let’s trim $12,000 of direct NVDA RSUs too alongside the Roth IRA rebalance—what’s the actual all-in tax hit?'}
          </HumanBubble>

          <AgentBubble timestamp="Jan 6, 8:50 AM">
            <ToolTraceBlock
              title="Cross-alert wash-sale guard & rebalance simulation"
              defaultOpen
              traces={[
                {
                  tool: 'wash_sale_guard.check_pending_proposals(sell="VXUS", ira_buy="VXUS")',
                  result:
                    'CONFLICT CAUGHT: Buying VXUS in Roth IRA within ±30d of PRT-03 triggers Rev. Rul. 2008-5 permanent disallowance → Auto-substituted IXUS ($20k)',
                  highlight: true,
                },
                {
                  tool:
                    choiceNvda === 'hold-nvda'
                      ? 'sim.rebalance("phase1a_roth_ira_only")'
                      : 'sim.rebalance("phase1ab", stacked_ltcg=0.232)',
                  result:
                    choiceNvda === 'hold-nvda'
                      ? `$0 tax · NVDA 11.3% → ${nvda1a}% · AAPL ${aapl1a}% · Tech ${PORTFOLIO_PHASE1A.techSectorPct}%`
                      : `$${NVDA_TRIM_STACKED_TAX.toLocaleString()} stacked tax (23.2% on ~$${NVDA_TRIM_EST_GAIN.toLocaleString()} gain) · NVDA 11.3% → ${nvda1ab}% · Tech ${PORTFOLIO_PHASE1AB.techSectorPct}%`,
                },
                {
                  tool:
                    choiceNvda === 'hold-nvda'
                      ? 'memory.write("portfolio.nvda_rsu_hold")'
                      : 'memory.write("portfolio.nvda_staged_trim")',
                  result: 'Preference stored; Q3 2027 DAF review scheduled; 31-day VXUS lock active',
                },
              ]}
            />

            {/* Cross-Alert Catch Highlight */}
            <div className="flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-xs leading-relaxed text-teal-950">
              <GitCompareArrows className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <div>
                <strong className="uppercase tracking-wider text-teal-800">
                  Cross-Alert Wash-Sale Catch (Rev. Rul. 2008-5):
                </strong>{' '}
                Because we’re harvesting <strong>VXUS</strong> in your taxable account, I routed the
                Roth IRA’s $20k international slice into <strong>IXUS</strong>—<em>not</em> VXUS.
                Buying VXUS inside an IRA within 30 days permanently disallows the taxable loss with
                no cost-basis adjustment.
              </div>
            </div>

            {choiceNvda === 'hold-nvda' ? (
              <p>
                Understood—I’ve <strong>saved your preference to hold direct NVDA shares</strong>{' '}
                and avoid the <strong>23.2% stacked tax rate</strong> (15% Fed{' '}
                <GlossaryTerm term="LTCG" /> + 3.8% <GlossaryTerm term="NIIT" /> + 4.4% CO).
                Rotating $50k of <code className="font-mono-code text-xs">VGT</code> inside your
                Roth IRA into $30k VTI + $20k IXUS costs <strong>$0 tax</strong> and brings MSFT
                under 6%, <strong>but honestly:</strong> NVDA stays at{' '}
                <strong className="tabular-nums text-amber-800">{nvda1a}%</strong> and AAPL at{' '}
                <strong className="tabular-nums text-amber-800">{aapl1a}%</strong> (still above your
                6% cap). I won’t nag you next week—I’ve set a <strong>Q3 check-in</strong> to review
                Donor-Advised Fund (DAF) gifting with your CFP®.
              </p>
            ) : (
              <p>
                Here’s the honest all-in cost: trimming{' '}
                <strong className="tabular-nums">${NVDA_TRIM_AMOUNT.toLocaleString()}</strong> of
                legacy NVDA (~${NVDA_TRIM_EST_GAIN.toLocaleString()} embedded gain) incurs roughly{' '}
                <strong className="tabular-nums text-amber-800">
                  ${NVDA_TRIM_STACKED_TAX.toLocaleString()}
                </strong>{' '}
                at your <strong>23.2% stacked rate</strong> (15% Fed LTCG + 3.8% NIIT + 4.4% CO).
                Combined with the $0-tax Roth IRA VGT trim, NVDA drops from 11.3% →{' '}
                <strong className="tabular-nums">{nvda1ab}%</strong> and Tech from 47.1% →{' '}
                <strong>{PORTFOLIO_PHASE1AB.techSectorPct}%</strong>—meaning Phase 2 is still needed
                to get NVDA &amp; AAPL ≤6.0%.
              </p>
            )}

            <MemorySavedBadge
              text={
                choiceNvda === 'hold-nvda'
                  ? 'portfolio.nvda_rsu_hold — Hold direct NVDA until Q3 DAF check-in; 31-day VXUS wash-sale lock active.'
                  : 'portfolio.nvda_staged_trim — Phase 1b $12k NVDA trim staged; revisit Phase 2 in Q3; 31-day VXUS lock active.'
              }
            />

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onSelectNvda(choiceNvda === 'hold-nvda' ? 'trim-nvda' : 'hold-nvda')}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Try {choiceNvda === 'hold-nvda' ? '$12k NVDA trim' : '$0-tax Roth IRA only'} branch
              </button>
              <button
                type="button"
                onClick={() => setShowInlineXray((v) => !v)}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
              >
                <Layers className="h-3.5 w-3.5" />
                {showInlineXray ? 'Hide' : 'Inspect'} ETF Look-Through X-Ray chart
              </button>
            </div>

            {showInlineXray && (
              <div className="pt-2">
                <EtfLookthroughChart compact />
              </div>
            )}
          </AgentBubble>
        </>
      )}

      {/* APPROVAL GATE CTA — BEAT 4 -> BEAT 5 */}
      {currentBeat === 4 && (
        <div className="rounded-2xl border border-teal-300 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-800">
                <Lock className="h-3.5 w-3.5" />
                Approval Gate · Zero Autonomous Writes
              </div>
              <p className="mt-1 text-xs text-slate-700">
                Approving stages a read-only <code className="font-mono-code">mifo</code> diff and
                generates your 1-page CPA / CFP® Brief. No bank or brokerage credentials are used.
              </p>
            </div>
            <button
              type="button"
              onClick={onApprovePlan}
              className="min-h-[44px] shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800"
            >
              <CheckCircle2 className="h-4 w-4" />
              Approve Plan &amp; Build CPA / CFP® Brief
            </button>
          </div>
        </div>
      )}

      {/* SCENE 4 — BEAT 5: APPROVED + HANDOFF BRIEF */}
      {currentBeat >= 5 && (
        <>
          <HumanBubble speaker="Maya Patel" timestamp="Jan 6, 8:52 AM">
            Approved! Stage the plan in mifo and put together the brief for our CPA &amp; CFP®.
          </HumanBubble>

          <AgentBubble timestamp="Jan 6, 8:52 AM">
            <ToolTraceBlock
              title="Approval committed · mifo dry-run diff + CPA/CFP® Brief generated"
              traces={[
                {
                  tool: 'mifo.stage_diff("2027-01-06-approved.diff")',
                  result: '5 approval-gated proposals staged (0 bank credentials used)',
                },
                {
                  tool: 'brief.generate("moneyadvisor-cpa-cfp-brief.md")',
                  result: `Compiled 5 professional questions + ${chosen401kRateNum.toFixed(1)}% 401(k) choice + saved household memory`,
                  highlight: true,
                },
                {
                  tool: 'schedule.watch(["devon-2027-pp02", "2027-09-15-daf", "2027-11-01-dcfsa"])',
                  result: 'Armed next-paystub confirmation check & future calendar triggers',
                },
              ]}
            />

            <p>
              <strong>Logged and staged—nothing was executed automatically.</strong> Your 1-page{' '}
              <strong>CPA / CFP® Brief</strong> is ready in the side rail (or download below), and
              I’ll watch for Devon’s next paystub to confirm the{' '}
              <strong>{chosen401kRateNum.toFixed(1)}%</strong> election landed.
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onDownloadBrief}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                Download CPA / CFP® Brief (.md)
              </button>
              <button
                type="button"
                onClick={onOpenBriefTab}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
              >
                <FileText className="h-3.5 w-3.5" />
                View Full Brief &amp; mifo Diff
              </button>
            </div>
          </AgentBubble>
        </>
      )}

      {/* EPILOGUE CTA — BEAT 5 -> BEAT 6 */}
      {currentBeat === 5 && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => onAdvanceBeat(6)}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-emerald-700 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800"
          >
            <FastForward className="h-4 w-4" />
            Fast-Forward 2 Weeks → Jan 20, 2027 (PP02 Paystub Arrives)
          </button>
        </div>
      )}

      {/* EPILOGUE — BEAT 6: 2-WEEK CONTINUITY & MEMORY RESTRAINT */}
      {currentBeat >= 6 && (
        <>
          <EventDivider
            label="2 Weeks Later · Jan 20, 2027 · devon-2027-pp02.pdf imported into mifo"
            highlight
          />

          <AgentBubble timestamp="Jan 20, 7:15 AM">
            <ToolTraceBlock
              title="Continuity check · paystub confirmation + memory suppression"
              defaultOpen
              traces={[
                {
                  tool: 'mifo.check_expected("BEN-01", paystub="devon-2027-pp02")',
                  result:
                    choice401k === '6pct'
                      ? 'CONFIRMED (simulated): Employer match rose $191.15 → $327.69/paycheck (+$3,550/yr pace)'
                      : 'CONFIRMED (simulated): 10.0% deferral active; full $327.69/paycheck match landed',
                  highlight: true,
                },
                {
                  tool: 'memory.read("portfolio.nvda_rsu_hold")',
                  result: 'Active preference until Q3 2027 → suppressed repeat NVDA concentration alert',
                },
                {
                  tool: 'memory.read("benefits.dcfsa_2028_queue")',
                  result: 'Armed for Nov 1, 2027 open enrollment ($7,400 OBBBA DCFSA via Devon)',
                },
              ]}
            />

            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <div>
                <strong>BEN-01 Confirmed in Simulated Sync:</strong> Devon’s PP02 paystub shows the{' '}
                <strong>{chosen401kRateNum.toFixed(1)}%</strong> election took effect—employer match
                jumped from <strong>$191.15 → $327.69/paycheck</strong>. I’ve closed BEN-01 in your
                journal.
              </div>
            </div>

            <p className="text-slate-700">
              <strong>What I intentionally did NOT bother you about:</strong>{' '}
              {choiceNvda === 'hold-nvda'
                ? `NVDA is still at ${nvda1a}% after your Roth IRA rotation, per your saved preference—I’ll stay quiet until our Q3 DAF check-in.`
                : `Your Phase 1b NVDA trim is logged; I’ll wait until Q3 to review Phase 2 rather than re-alerting weekly.`}{' '}
              Next scheduled check: <strong>April 1</strong> (2026 return packet &amp; IRA/HSA
              deadline).
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={onReplay}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Sparkles className="h-3.5 w-3.5 text-teal-700" />
                Replay From Scene 1
              </button>
              <button
                type="button"
                onClick={onDownloadBrief}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                Download Final Brief (.md)
              </button>
            </div>
          </AgentBubble>
        </>
      )}

      <div ref={bottomRef} />
    </div>
  );
};
