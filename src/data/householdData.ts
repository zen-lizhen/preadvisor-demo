import {
  AgentAlert,
  AgentRunRecord,
  CannedQuestion,
  ChecklistItem,
  JournalEntry,
} from '../types';
import {
  CO_529_TAX_SAVINGS,
  COMBINED_INCOME,
  CURRENT_CASH_MONTHS,
  DEPENDENT_CARE_CALC,
  HOUSEHOLD_CONSTANTS,
  MAYA_401K_EMPLOYEE,
  NVDA_TRIM_AMOUNT,
  NVDA_TRIM_EST_GAIN,
  NVDA_TRIM_STACKED_TAX,
  PHASE1A_DRAWDOWN_SAVINGS,
  PHASE1AB_DRAWDOWN_SAVINGS,
  PORTFOLIO_CURRENT,
  PORTFOLIO_PHASE1A,
  PORTFOLIO_PHASE1AB,
  PRIOR_CASH_SWEEP_GAIN,
  RECOMMENDED_401K_SIM,
  SAFE_HARBOR_CALC,
  TARGET_CASH_RESERVE,
  TLH_CALC,
  TOTAL_PORTFOLIO_VALUE,
} from '../lib/financialModel';

export const REPO_URLS = {
  github: 'https://github.com/zen-lizhen/preadvisor-demo',
  license: 'https://github.com/zen-lizhen/preadvisor-demo/blob/main/LICENSE',
  agentsRules: 'https://github.com/zen-lizhen/preadvisor-demo/blob/main/AGENTS.md',
  financialModel:
    'https://github.com/zen-lizhen/preadvisor-demo/blob/main/src/lib/financialModel.ts',
  tests: 'https://github.com/zen-lizhen/preadvisor-demo/blob/main/src/lib/financialModel.test.ts',
};

export const HOUSEHOLD_PROFILE = {
  ...HOUSEHOLD_CONSTANTS,
  combinedIncome: COMBINED_INCOME,
  liquidCashMonths: CURRENT_CASH_MONTHS,
  targetCashReserve: TARGET_CASH_RESERVE,
  totalPortfolioValue: TOTAL_PORTFOLIO_VALUE,
};

const nvdaCurrent = PORTFOLIO_CURRENT.breakdown.find((b) => b.ticker === 'NVDA')!;
const aaplCurrent = PORTFOLIO_CURRENT.breakdown.find((b) => b.ticker === 'AAPL')!;
const nvda1ab = PORTFOLIO_PHASE1AB.breakdown.find((b) => b.ticker === 'NVDA')!;
const aapl1ab = PORTFOLIO_PHASE1AB.breakdown.find((b) => b.ticker === 'AAPL')!;

export const INITIAL_ALERTS: AgentAlert[] = [
  {
    id: 'alert-safe-harbor',
    code: 'TAX-01',
    category: 'tax',
    severity: 'high',
    deadlineLabel: `Due ${SAFE_HARBOR_CALC.dueDate} (9 days)`,
    title: '2026 Safe-Harbor Withholding Shortfall (110% Rule)',
    subtitle: `2026 YTD federal withholding ($${SAFE_HARBOR_CALC.ytdWithholding.toLocaleString()}) reached ${SAFE_HARBOR_CALC.ytdPctOfPriorYear}% of 2025 tax—short of the 110% safe harbor ($${SAFE_HARBOR_CALC.requiredSafeHarborAmount.toLocaleString()}) required when prior-year AGI exceeds $150,000.`,
    headlineValue: `~$${SAFE_HARBOR_CALC.estimatedPenaltyAvoided} penalty risk`,
    valueBucket: 'filing-2026',
    ruleTag: 'IRS Form 1040-ES · 110% Rule',
    ledgerRef: 'mifo:tax/2026-w2-withholding',
    evidence: [
      {
        label: '2025 Prior-Year AGI & Tax',
        value: `$${SAFE_HARBOR_CALC.priorYearAgi.toLocaleString()} AGI · $${SAFE_HARBOR_CALC.priorYearTax.toLocaleString()} tax`,
        source: '2025 Form 1040 (imported)',
      },
      {
        label: 'Required Safe-Harbor Threshold',
        value: `110% = $${SAFE_HARBOR_CALC.requiredSafeHarborAmount.toLocaleString()}`,
        source: 'IRS Form 1040-ES (AGI > $150k)',
      },
      {
        label: '2026 Total W-2 Withholding',
        value: `$${SAFE_HARBOR_CALC.ytdWithholding.toLocaleString()} (${SAFE_HARBOR_CALC.ytdPctOfPriorYear}%)`,
        source: 'Year-end PP26 paystubs',
      },
      {
        label: 'Safe-Harbor Gap (Q4 Due Jan 15)',
        value: `$${SAFE_HARBOR_CALC.shortfall.toLocaleString()} shortfall`,
        source: 'Tax computation engine',
      },
    ],
    impacts: [
      {
        dimension: 'Take-Home Pay',
        value: `-$${SAFE_HARBOR_CALC.shortfall.toLocaleString()} cash`,
        tone: 'caution',
        detail: 'Paid from liquid cash (credited toward final 2026 tax bill)',
      },
      {
        dimension: 'Tax Liability',
        value: `~$${SAFE_HARBOR_CALC.estimatedPenaltyAvoided} saved`,
        tone: 'positive',
        detail: 'Helps avoid IRS Form 2210 underpayment penalty (~7% rate)',
      },
      {
        dimension: 'Risk Profile',
        value: 'Safe-harbor protection',
        tone: 'positive',
        detail: 'Meets 110% prior-year rule unless 90% current-year test already passes',
      },
      {
        dimension: 'Future Reserves',
        value: '4.2 mo cash after Q4',
        tone: 'neutral',
        detail: 'Cash reserve shifts from $54.0k → $50.5k temporarily before April reconciliation',
      },
    ],
    actionTitle: `Submit $${SAFE_HARBOR_CALC.shortfall.toLocaleString()} Q4 2026 estimated payment (Form 1040-ES) by ${SAFE_HARBOR_CALC.dueDate}`,
    actionSteps: [
      'Confirm with your CPA whether 2026 withholding already meets the alternative 90%-of-2026-tax safe harbor.',
      `If not, submit $${SAFE_HARBOR_CALC.shortfall.toLocaleString()} via IRS Direct Pay (select "2026 Estimated Tax / 1040-ES") on or before ${SAFE_HARBOR_CALC.dueDate}.`,
      'Review 2027 W-4 Step 4(c) extra withholding so RSU/bonus vesting does not recreate a gap next year.',
    ],
    professionalRole: 'CPA',
    professionalNote:
      'Confirm whether actual 2026 federal tax liability (after Form 2441 credit and deductions) already satisfies the 90% current-year safe harbor, or if the $3,480 Q4 1040-ES payment should be remitted by Jan 15, 2027.',
    professionalQuestions: [
      'After factoring in Form 2441 ($1,200) and any 2026 itemized/standard deductions, does our $60,320 withholding meet 90% of actual 2026 tax?',
      'Should we add per-paycheck W-4 extra withholding for 2027 to cover supplemental RSU vesting withholding gaps?',
    ],
    agentTrace: [
      {
        step: 1,
        tool: 'mifo.read_tax_return("2025-form-1040")',
        durationMs: 36,
        summary: 'Loaded 2025 AGI $315,000 (> $150,000 threshold) and total federal tax $58,000.',
      },
      {
        step: 2,
        tool: 'rules.load("us.irs.1040es.safe_harbor")',
        durationMs: 14,
        summary: 'Applied high-earner rule: required safe harbor = 110% × $58,000 = $63,800 (not 100%).',
        highlight: true,
      },
      {
        step: 3,
        tool: 'mifo.sum_withholding(year=2026)',
        durationMs: 28,
        summary: 'Summed Maya + Devon 2026 W-2 federal withholding = $60,320 (104.0%) → $3,480 gap.',
      },
      {
        step: 4,
        tool: 'calendar.check_deadline("2026-Q4-1040ES")',
        durationMs: 11,
        summary: 'Identified Jan 15, 2027 deadline (9 days remaining); staged urgent CPA check.',
      },
    ],
    widgetType: 'safe-harbor',
  },
  {
    id: 'alert-401k-match',
    code: 'BEN-01',
    category: 'benefits',
    severity: 'high',
    deadlineLabel: 'Next 2027 Paycheck (PP02)',
    title: '401(k) Employer Match Shortfall (2027 Payroll)',
    subtitle: `Devon is deferring 3.5% under a 6.0% per-paycheck match formula with no year-end true-up—leaving $${RECOMMENDED_401K_SIM.deltaMatch.toLocaleString()}/yr of 2027 employer compensation unclaimed starting next paycheck.`,
    headlineValue: `+$${RECOMMENDED_401K_SIM.deltaMatch.toLocaleString()}/yr recurring`,
    valueBucket: 'recurring',
    ruleTag: 'Plan SPD §4.2 · IRS §402(g)',
    ledgerRef: 'mifo:payroll/devon-2027-pp01',
    evidence: [
      {
        label: 'Devon Current Election',
        value: `3.5% ($${RECOMMENDED_401K_SIM.currentEmp.toLocaleString()}/yr)`,
        source: 'Paystub import #2027-PP01',
      },
      {
        label: 'Employer Match Formula',
        value: `100% up to 6.0% ($${RECOMMENDED_401K_SIM.simMatch.toLocaleString()} cap)`,
        source: 'Acme Cloud SPD (2027)',
      },
      {
        label: 'True-Up Provision',
        value: 'None (per-paycheck match)',
        source: 'Plan Ruleset (simulated)',
      },
      {
        label: 'Combined Marginal Tax Shield',
        value: '28.4% (24% Fed + 4.4% CO)',
        source: HOUSEHOLD_CONSTANTS.rulesVersion,
      },
    ],
    impacts: [
      {
        dimension: 'Take-Home Pay',
        value: `${RECOMMENDED_401K_SIM.biweeklyTakeHomeChange < 0 ? '-' : ''}$${Math.abs(
          RECOMMENDED_401K_SIM.biweeklyTakeHomeChange
        )} / paycheck`,
        tone: 'caution',
        detail: `After 28.4% pre-tax deferral (-$${Math.abs(
          RECOMMENDED_401K_SIM.monthlyTakeHomeChange
        )}/mo net)`,
      },
      {
        dimension: 'Tax Liability',
        value: `-$${RECOMMENDED_401K_SIM.annualTaxDeferral.toLocaleString()}/yr deferred`,
        tone: 'positive',
        detail: 'Pre-tax deferral lowers 2027 taxable income (taxed upon retirement withdrawal)',
      },
      {
        dimension: 'Risk Profile',
        value: 'No added market risk',
        tone: 'neutral',
        detail: 'Same portfolio allocation; verify employer match vesting schedule',
      },
      {
        dimension: 'Future Reserves',
        value: `+$${RECOMMENDED_401K_SIM.tenYearReserveDelta.toLocaleString()} (10 yr)`,
        tone: 'positive',
        detail: `7% real compounding; cash runway still reaches ${RECOMMENDED_401K_SIM.reserve12MoMonths.toFixed(
          1
        )} mo in 12 mo`,
      },
    ],
    actionTitle:
      "Increase Devon's 2027 401(k) deferral from 3.5% to 6.0% in HR payroll portal",
    actionSteps: [
      'Sign into Acme Cloud HR / Fidelity NetBenefits directly (MoneyAdvisor holds no credentials).',
      'Update pre-tax 401(k) deferral election from 3.5% to 6.0% effective next pay cycle (PP02).',
      'Import the next paystub into mifo so MoneyAdvisor can confirm the match rose from $191.15 to $327.69.',
    ],
    professionalRole: 'CFP®',
    professionalNote:
      'Confirm employer vesting schedule, pre-tax vs. Roth 401(k) split at the 24% federal bracket, and whether reaching the 6.0-month cash reserve ~6 weeks later fits household job-stability assumptions.',
    professionalQuestions: [
      'At 24% federal + 4.4% CO marginal rate, should the incremental 2.5% stay 100% pre-tax or split with Roth 401(k)?',
      'Does Devon’s remaining employer match vesting schedule change our near-term contribution priority?',
    ],
    agentTrace: [
      {
        step: 1,
        tool: 'mifo.read_payroll("devon-2027-pp01")',
        durationMs: 42,
        summary: 'Parsed PP01 gross $5,461.54, employee 401(k) $191.15 (3.5%), employer match $191.15.',
      },
      {
        step: 2,
        tool: 'rules.load("plan/acme-spd-4.2")',
        durationMs: 18,
        summary: 'Loaded 100% match up to 6.0% cap; confirmed true_up = false (per-paycheck forfeiture).',
      },
      {
        step: 3,
        tool: 'sim.check_cash_runway(delta_monthly=-212)',
        durationMs: 24,
        summary: 'Checked 12-mo emergency reserve still grows from 4.5 mo → 5.8 mo (above 4.0 mo floor).',
      },
      {
        step: 4,
        tool: 'proposal.draft("BEN-01", stage_pro="CFP®")',
        durationMs: 31,
        summary: 'Drafted approval-gated proposal (+$3,550/yr match, +$1,008/yr tax deferral) and CFP® questions.',
        highlight: true,
      },
    ],
    widgetType: 'match-sim',
  },
  {
    id: 'alert-tax-credit',
    code: 'TAX-02',
    category: 'tax',
    severity: 'high',
    deadlineLabel: '2026 Return · Due Apr 15, 2027',
    title: 'Missed 2026 Dependent Care Credit (Form 2441) + $7,500 OBBBA DCFSA',
    subtitle: `$${DEPENDENT_CARE_CALC.annualChildcareSpend.toLocaleString()} in 2026 childcare spend detected with no DCFSA elected—claim $${DEPENDENT_CARE_CALC.form2441Credit2026.toLocaleString()} on your 2026 return now, and queue the new OBBBA $${DEPENDENT_CARE_CALC.obbbaDcfsaLimit.toLocaleString()} DCFSA limit (+$${DEPENDENT_CARE_CALC.incrementalOverForm2441.toLocaleString()}/yr better) for next eligible enrollment.`,
    headlineValue: `+$${DEPENDENT_CARE_CALC.form2441Credit2026.toLocaleString()} (2026) · +$${DEPENDENT_CARE_CALC.dcfsaTotalSavings.toLocaleString()}/yr (DCFSA)`,
    valueBucket: 'filing-2026',
    ruleTag: 'IRC §21 · OBBBA $7,500 DCFSA',
    ledgerRef: 'mifo:expenses/childcare-2026',
    evidence: [
      {
        label: 'Ledger Childcare Payments (2026)',
        value: `$${DEPENDENT_CARE_CALC.annualChildcareSpend.toLocaleString()} (11 ACH entries)`,
        source: 'Oakridge Youth Care (EIN XX-XXX0482)',
      },
      {
        label: '2026 Form 2441 Credit',
        value: `${DEPENDENT_CARE_CALC.form2441RatePct}% × $${DEPENDENT_CARE_CALC.form2441CapTwoKids.toLocaleString()} = $${DEPENDENT_CARE_CALC.form2441Credit2026.toLocaleString()}`,
        source: 'IRC §21 (20% floor at $330k AGI)',
      },
      {
        label: 'OBBBA DCFSA Cap (2026+)',
        value: `$${DEPENDENT_CARE_CALC.obbbaDcfsaLimit.toLocaleString()} household cap`,
        source: 'H.R. 1 / OBBBA updated rule',
      },
      {
        label: 'Projected DCFSA Savings (Devon)',
        value: `$${DEPENDENT_CARE_CALC.dcfsaTotalSavings.toLocaleString()}/yr ($${DEPENDENT_CARE_CALC.dcfsaIncomeTaxSavings.toLocaleString()} income + $${DEPENDENT_CARE_CALC.dcfsaFicaSavings} FICA)`,
        source: '28.4% tax + 7.65% FICA (< SS cap)',
      },
    ],
    impacts: [
      {
        dimension: 'Take-Home Pay',
        value: `+$${DEPENDENT_CARE_CALC.form2441Credit2026.toLocaleString()} (2026)`,
        tone: 'positive',
        detail: 'Direct federal tax reduction on 2026 filing (due Apr 15, 2027)',
      },
      {
        dimension: 'Tax Liability',
        value: `-$${DEPENDENT_CARE_CALC.dcfsaTotalSavings.toLocaleString()}/yr (DCFSA)`,
        tone: 'positive',
        detail: `Beats Form 2441 by +$${DEPENDENT_CARE_CALC.incrementalOverForm2441.toLocaleString()}/yr when elected via Devon's payroll`,
      },
      {
        dimension: 'Risk Profile',
        value: 'Docs required',
        tone: 'neutral',
        detail: 'Standard documentation required: provider EIN and itemized annual receipt',
      },
      {
        dimension: 'Future Reserves',
        value: 'Queued for Nov 2027',
        tone: 'neutral',
        detail: '2027 open enrollment is closed; requires QLE mid-year or elect for 2028 plan year',
      },
    ],
    actionTitle:
      'Include 11 Oakridge Youth Care receipts in 2026 CPA packet (Form 2441) & queue $7,400 DCFSA',
    actionSteps: [
      'Tag the 11 Oakridge Youth Care 2026 entries ($7,400) for Form 2441 in your CPA tax packet.',
      'Download Oakridge Youth Care’s 2026 annual statement (confirming EIN XX-XXX0482 and day-camp eligibility).',
      'Because 2027 employer open enrollment has closed, check if a Qualifying Life Event (QLE) applies; otherwise keep $7,400 DCFSA queued for Nov 2027 enrollment (2028 plan year) on Devon’s payroll to capture FICA savings.',
    ],
    professionalRole: 'CPA',
    professionalNote:
      'Confirm summer camp dates qualify as day camp (not overnight) for 2026 Form 2441 and confirm Devon’s employer plan adopted the OBBBA $7,500 DCFSA cap ahead of 2028 open enrollment.',
    professionalQuestions: [
      'Do all $7,400 of Oakridge Youth Care receipts (including June/July day camp) qualify under 2026 Form 2441?',
      'If Devon’s employer plan supports the full $7,500 OBBBA DCFSA cap, should we route $7,400 through Devon’s payroll (below the SS cap) to capture both income tax ($2,102) and FICA ($566) savings?',
    ],
    agentTrace: [
      {
        step: 1,
        tool: 'mifo.query_expenses(category="childcare", year=2026)',
        durationMs: 39,
        summary: 'Matched 11 recurring ACH transactions to Oakridge Youth Care totaling $7,400.',
      },
      {
        step: 2,
        tool: 'mifo.read_payroll_deductions(code="DCFSA", year=2026)',
        durationMs: 21,
        summary: 'Confirmed $0 DCFSA contributed by Maya or Devon in 2026.',
      },
      {
        step: 3,
        tool: 'rules.load("us.irc.21+obbba_dcfsa_7500")',
        durationMs: 17,
        summary: 'Computed 2026 Form 2441 ($1,200) vs OBBBA $7,500 DCFSA via Devon ($2,102 income + $566 FICA = $2,668).',
        highlight: true,
      },
      {
        step: 4,
        tool: 'calendar.check_open_enrollment(date="2027-01-06")',
        durationMs: 12,
        summary: 'Noted 2027 enrollment closed; flagged QLE requirement or Nov 2027 queue for 2028 plan year.',
      },
    ],
    widgetType: 'tax-credit-compare',
  },
  {
    id: 'alert-tlh-vxus',
    code: 'PRT-03',
    category: 'portfolio',
    severity: 'medium',
    deadlineLabel: 'DRIP Ex-Date Guard Active',
    title: 'Tax-Loss Harvest Candidate + Cross-Alert Wash-Sale Guard',
    subtitle: `Taxable Lot #${TLH_CALC.lotId} (${TLH_CALC.sellTicker}) sits at -$${TLH_CALC.absLoss.toLocaleString()} unrealized short-term loss. MoneyAdvisor caught and resolved a cross-alert Rev. Rul. 2008-5 IRA wash-sale conflict with PRT-04 before drafting.`,
    headlineValue: `≈$${TLH_CALC.currentYearTaxDeferral} deferral + $${TLH_CALC.carryforwardLoss.toLocaleString()} c/f`,
    valueBucket: 'deferral',
    ruleTag: 'IRC §1091 · Rev. Rul. 2008-5',
    ledgerRef: 'mifo:lots/taxable-vxus-4418',
    crossAlertCallout:
      'Cross-alert conflict caught automatically: PRT-04 originally considered buying VXUS inside the Roth IRA. Under IRS Rev. Rul. 2008-5, buying VXUS in an IRA within ±30 days of a taxable loss sale permanently disallows the loss with no basis adjustment. MoneyAdvisor re-routed PRT-04 to IXUS (MSCI index) and locked VXUS for 31 days.',
    evidence: [
      {
        label: 'Harvestable Lot',
        value: `${TLH_CALC.shares} sh ${TLH_CALC.sellTicker} ($${TLH_CALC.costBasisPerShare.toFixed(
          2
        )} → $${TLH_CALC.currentPrice.toFixed(2)})`,
        source: `Joint Taxable Lot #${TLH_CALC.lotId}`,
      },
      {
        label: 'Unrealized Short-Term Loss',
        value: `-$${TLH_CALC.absLoss.toLocaleString()}`,
        source: `Snapshot mark (${HOUSEHOLD_CONSTANTS.snapshotDate})`,
      },
      {
        label: 'Tax Benefit (No Other Gains)',
        value: `$${TLH_CALC.currentYearDeduction.toLocaleString()} ordinary offset (≈$${TLH_CALC.currentYearTaxDeferral}) + $${TLH_CALC.carryforwardLoss.toLocaleString()} carryforward`,
        source: 'IRC §1211(b) @ 28.4% (tax deferral)',
      },
      {
        label: 'Cross-Alert & 6-Account Scan',
        value: '0 historical buys · 1 pending conflict resolved (PRT-04 → IXUS)',
        source: 'Rev. Rul. 2008-5 guard + DRIP check',
      },
    ],
    impacts: [
      {
        dimension: 'Take-Home Pay',
        value: '$0 cash outlay',
        tone: 'neutral',
        detail: 'Self-funded swap inside Joint Taxable brokerage',
      },
      {
        dimension: 'Tax Liability',
        value: `≈-$${TLH_CALC.currentYearTaxDeferral} (deferral)`,
        tone: 'positive',
        detail: `Offsets $3,000 ordinary income + $${TLH_CALC.carryforwardLoss.toLocaleString()} carryforward; replacement lot carries lower basis`,
      },
      {
        dimension: 'Risk Profile',
        value: '0.99 correlation',
        tone: 'positive',
        detail: 'VXUS (FTSE) → IXUS (MSCI) preserves international equity exposure',
      },
      {
        dimension: 'Future Reserves',
        value: 'Tax deferral compounds',
        tone: 'neutral',
        detail: 'Deferral value grows if invested, offset partly by lower replacement cost basis later',
      },
    ],
    actionTitle: `Pause VXUS DRIP, sell Lot #${TLH_CALC.lotId} (SpecID), and buy IXUS (~$${TLH_CALC.marketValue.toLocaleString()})`,
    actionSteps: [
      'Disable automatic dividend reinvestment (DRIP) on VXUS in Joint Taxable before the upcoming ex-dividend date.',
      `Place a SpecID sell order for Lot #${TLH_CALC.lotId} (${TLH_CALC.shares} shares VXUS) and immediately buy ~$${TLH_CALC.marketValue.toLocaleString()} of IXUS.`,
      'Enforce 31-day VXUS purchase lock across ALL 6 accounts—including PRT-04 Roth IRA rebalance (already switched to IXUS).',
    ],
    professionalRole: 'CPA & CFP®',
    professionalNote:
      'Confirm FTSE Global All Cap ex-US (VXUS) vs. MSCI ACWI ex-USA IMI (IXUS) satisfies the substantially-identical boundary, verify any other realized gains, and confirm 31-day IRA/401(k) wash-sale lock.',
    professionalQuestions: [
      'Are there any realized 2027 gains outside mifo that this -$4,847 loss would offset before applying the $3,000 ordinary-income cap?',
      'Can we confirm no automatic Vanguard Total International purchases are scheduled inside either 401(k) during the 31-day window?',
    ],
    agentTrace: [
      {
        step: 1,
        tool: 'mifo.scan_tax_lots(unrealized_loss_min=1500)',
        durationMs: 44,
        summary: 'Found Lot #TLH-4418: 655 sh VXUS at -$4,847 unrealized short-term loss.',
      },
      {
        step: 2,
        tool: 'wash_sale_guard.scan_accounts(days=30, include_drip=true)',
        durationMs: 38,
        summary: 'Scanned 6 accounts (0 trailing buys); flagged VXUS DRIP enabled.',
      },
      {
        step: 3,
        tool: 'wash_sale_guard.check_pending_proposals(sell="VXUS")',
        durationMs: 29,
        summary: 'CAUGHT CONFLICT: Draft PRT-04 planned $20k VXUS buy in Roth IRA (Rev. Rul. 2008-5 permanent disallowance!). Auto-substituted IXUS in PRT-04.',
        highlight: true,
      },
      {
        step: 4,
        tool: 'tax.estimate_tlh_deferral(loss=4847, other_gains=0)',
        durationMs: 15,
        summary: 'Applied $3,000 ordinary cap → ≈$852 deferral + $1,847 carryforward; labeled deferral explicitly.',
      },
    ],
    widgetType: 'tlh-swap',
  },
  {
    id: 'alert-etf-concentration',
    code: 'PRT-04',
    category: 'portfolio',
    severity: 'high',
    deadlineLabel: 'Phase 1 of 2 (Staged Plan)',
    title: 'Hidden Concentration Inside ETFs (Look-Through X-Ray)',
    subtitle: `Holding VTI, QQQ, and VGT alongside legacy RSUs pushes NVDA to ${nvdaCurrent.totalPct.toFixed(
      1
    )}%, AAPL to ${aaplCurrent.totalPct.toFixed(1)}%, and Tech to ${PORTFOLIO_CURRENT.techSectorPct.toFixed(
      1
    )}% (IPS cap: 28%). Phase 1 trims concentration substantially; Phase 2 addresses remaining taxable lots.`,
    headlineValue: `${PORTFOLIO_CURRENT.top3CombinedPct.toFixed(1)}% top-3 overlap`,
    valueBucket: 'risk',
    ruleTag: 'IPS Risk Guard · Constituent X-Ray',
    ledgerRef: 'mifo:holdings/lookthrough-2027Q1',
    crossAlertCallout:
      'Coordinated with PRT-03: Roth IRA international allocation uses IXUS (not VXUS) to avoid triggering an IRA wash sale under Rev. Rul. 2008-5.',
    evidence: [
      {
        label: 'Surface-Level Direct NVDA',
        value: '5.0% ($23,750)',
        source: 'Standard brokerage summary',
      },
      {
        label: 'True Look-Through NVDA',
        value: `${nvdaCurrent.totalPct.toFixed(1)}% ($${nvdaCurrent.dollars.toLocaleString()})`,
        source: `Direct ${nvdaCurrent.directPct}% + VTI ${nvdaCurrent.vtiPct}% + QQQ ${nvdaCurrent.qqqPct}% + VGT ${nvdaCurrent.vgtPct}%`,
      },
      {
        label: 'Top-3 Issuers Combined',
        value: `${PORTFOLIO_CURRENT.top3CombinedPct.toFixed(1)}% (NVDA, AAPL, MSFT)`,
        source: 'Computed from constituent matrix',
      },
      {
        label: 'Info Tech Sector Exposure',
        value: `${PORTFOLIO_CURRENT.techSectorPct.toFixed(1)}% vs 28.0% IPS cap`,
        source: 'Household IPS v1.2',
      },
    ],
    impacts: [
      {
        dimension: 'Take-Home Pay',
        value: '$0 cash needed',
        tone: 'neutral',
        detail: 'Phase 1a executes inside Roth IRA; Phase 1b re-invests proceeds',
      },
      {
        dimension: 'Tax Liability',
        value: `$0 (1a) / $${NVDA_TRIM_STACKED_TAX.toLocaleString()} (1b)`,
        tone: 'caution',
        detail: `Phase 1b $${NVDA_TRIM_AMOUNT.toLocaleString()} NVDA trim (~$${NVDA_TRIM_EST_GAIN.toLocaleString()} LTCG) taxed at 23.2% stacked (15% Fed + 3.8% NIIT + 4.4% CO)`,
      },
      {
        dimension: 'Risk Profile',
        value: `Top-3 → ${PORTFOLIO_PHASE1AB.top3CombinedPct.toFixed(1)}%`,
        tone: 'positive',
        detail: `Phase 1a+1b moves NVDA ${nvdaCurrent.totalPct}%→${nvda1ab.totalPct}% & Tech ${PORTFOLIO_CURRENT.techSectorPct}%→${PORTFOLIO_PHASE1AB.techSectorPct}% (Phase 2 still needed for ≤6% cap)`,
      },
      {
        dimension: 'Future Reserves',
        value: `-$${PHASE1AB_DRAWDOWN_SAVINGS.toLocaleString()} tail risk`,
        tone: 'positive',
        detail: `Phase 1a+1b cuts -30% tech shock drawdown by $${PHASE1AB_DRAWDOWN_SAVINGS.toLocaleString()} (Phase 1a alone saves $${PHASE1A_DRAWDOWN_SAVINGS.toLocaleString()})`,
      },
    ],
    actionTitle:
      'Phase 1a: Rotate $50k VGT inside Roth IRA into $30k VTI + $20k IXUS ($0 tax); evaluate Phase 1b NVDA trim',
    actionSteps: [
      'Phase 1a ($0 tax): Inside the Roth IRA (where VGT is held), rotate $50,000 of VGT into $30,000 VTI + $20,000 IXUS (using IXUS to prevent any wash sale with PRT-03).',
      `Phase 1b (optional taxable): Review trimming $12,000 of legacy NVDA RSU (est. $${NVDA_TRIM_STACKED_TAX.toLocaleString()} tax at 23.2% stacked LTCG + NIIT + CO).`,
      `Phase 2 (CFP® planning): Because NVDA (${nvda1ab.totalPct}%) and AAPL (${aapl1ab.totalPct}%) remain above the 6.0% cap after Phase 1, design a multi-year taxable QQQ/RSU glide path or charitable DAF gifting plan.`,
    ],
    professionalRole: 'CFP®',
    professionalNote:
      'Phase 1 meaningfully cuts overlap without forcing a large single-year tax bill, but NVDA (7.6%) and AAPL (8.2%) remain above the 6.0% cap and Tech remains at 36.8%. Plan Phase 2 multi-year trims or Donor-Advised Fund (DAF) gifting.',
    professionalQuestions: [
      'Given both Maya and Devon earn W-2 income in technology, should we pair Phase 2 direct-share reductions with appreciated-share charitable DAF gifting to avoid the 23.2% stacked LTCG+NIIT+CO rate?',
      'Should we set a multi-year capital gains budget to gradually trim taxable QQQ alongside legacy RSU/ESPP lots?',
    ],
    agentTrace: [
      {
        step: 1,
        tool: 'mifo.read_holdings(all_accounts=true)',
        durationMs: 34,
        summary: `Loaded 7 positions totaling $${TOTAL_PORTFOLIO_VALUE.toLocaleString()} across Taxable, Roth IRA, Trad IRA, and 401(k).`,
      },
      {
        step: 2,
        tool: 'market.expand_etf_constituents(["VTI","QQQ","VGT","VXUS"])',
        durationMs: 52,
        summary: `Computed look-through: NVDA ${nvdaCurrent.totalPct}%, AAPL ${aaplCurrent.totalPct}%, Top-3 ${PORTFOLIO_CURRENT.top3CombinedPct}%, Tech ${PORTFOLIO_CURRENT.techSectorPct}%.`,
      },
      {
        step: 3,
        tool: 'wash_sale_guard.check_conflicts(target="Roth IRA")',
        durationMs: 22,
        summary: 'Substituted IXUS instead of VXUS in Roth IRA rotation to respect PRT-03 wash-sale window.',
        highlight: true,
      },
      {
        step: 4,
        tool: 'sim.rebalance_staged(stacked_ltcg=0.232)',
        durationMs: 27,
        summary: `Computed exact Phase 1a ($0 tax, NVDA ${PORTFOLIO_PHASE1A.breakdown[0].totalPct}%) & Phase 1b ($${NVDA_TRIM_STACKED_TAX.toLocaleString()} tax, NVDA ${nvda1ab.totalPct}%); flagged Phase 2 still required.`,
      },
    ],
    widgetType: 'etf-lookthrough',
  },
];

export const INITIAL_CHECKLIST: ChecklistItem[] = [
  // Benefits
  {
    id: 'chk-ben-1',
    pillar: 'benefits',
    title: '401(k) Employer Match Pacing',
    summaryPending: `Devon at 3.5% vs 6.0% match cap (no true-up) — $${RECOMMENDED_401K_SIM.deltaMatch.toLocaleString()}/yr 2027 gap`,
    summaryApproved: 'Approved payroll increase queued for PP02; awaiting next paystub sync',
    summaryVerified: 'Confirmed on simulated PP02 paystub — full 6.0% employer match captured',
    status: 'action',
    linkedAlertId: 'alert-401k-match',
    lastChecked: 'Jan 6, 2027',
  },
  {
    id: 'chk-ben-2',
    pillar: 'benefits',
    title: '2026 HSA Contribution Deadline (Apr 15)',
    summaryPending: `2026 family max ($${HOUSEHOLD_CONSTANTS.irsHsaFamilyLimit2026.toLocaleString()}) funded via payroll in snapshot`,
    status: 'optimal',
    lastChecked: 'Jan 2, 2027',
  },
  {
    id: 'chk-ben-3',
    pillar: 'benefits',
    title: 'Maya 401(k) Annual Deferral Cap',
    summaryPending: `13.0% rate totaled $${MAYA_401K_EMPLOYEE.toLocaleString()} (within $60 of $24,500 cap without early match cutoff)`,
    status: 'optimal',
    lastChecked: 'Jan 2, 2027',
  },
  {
    id: 'chk-ben-4',
    pillar: 'benefits',
    title: 'OBBBA $7,500 Dependent Care FSA',
    summaryPending: '2027 enrollment closed; queued for QLE check or Nov 2027 enrollment (2028 plan year)',
    summaryApproved: 'Queued for Nov 2027 open enrollment ($7,400 via Devon payroll)',
    status: 'monitoring',
    linkedAlertId: 'alert-tax-credit',
    lastChecked: 'Jan 6, 2027',
  },
  // Tax
  {
    id: 'chk-tax-1',
    pillar: 'tax',
    title: '2026 Safe-Harbor Withholding (110% Rule)',
    summaryPending: `104.0% withheld vs 110% required (AGI > $150k) — $${SAFE_HARBOR_CALC.shortfall.toLocaleString()} Q4 gap due Jan 15`,
    summaryApproved: `Approved $${SAFE_HARBOR_CALC.shortfall.toLocaleString()} Q4 1040-ES review with CPA before Jan 15`,
    summaryVerified: 'Confirmed Q4 1040-ES payment receipt logged for 2026 filing (simulated)',
    status: 'action',
    linkedAlertId: 'alert-safe-harbor',
    lastChecked: 'Jan 6, 2027',
  },
  {
    id: 'chk-tax-2',
    pillar: 'tax',
    title: '2026 Dependent Care Credit (Form 2441)',
    summaryPending: `$${DEPENDENT_CARE_CALC.annualChildcareSpend.toLocaleString()} eligible expenses detected — $${DEPENDENT_CARE_CALC.form2441Credit2026.toLocaleString()} credit untagged`,
    summaryApproved: '11 receipts tagged for Form 2441 in CPA packet ($1,200 credit)',
    summaryVerified: 'Confirmed Oakridge Youth Care annual tax statement attached (simulated)',
    status: 'action',
    linkedAlertId: 'alert-tax-credit',
    lastChecked: 'Jan 6, 2027',
  },
  {
    id: 'chk-tax-3',
    pillar: 'tax',
    title: 'Colorado 529 State Tax Deduction',
    summaryPending: `$${HOUSEHOLD_CONSTANTS.co529Contribution.toLocaleString()} CollegeInvest transfer logged — $${CO_529_TAX_SAVINGS} CO deduction ready for CPA`,
    status: 'optimal',
    lastChecked: 'Dec 15, 2026',
  },
  {
    id: 'chk-tax-4',
    pillar: 'tax',
    title: '2026 IRA / Backdoor Roth Window (Apr 15)',
    summaryPending: 'Trad IRA holds pre-tax balance ($9.5k BND) — pro-rata guard active; flagged for CFP®',
    status: 'monitoring',
    lastChecked: 'Jan 6, 2027',
  },
  // Portfolio
  {
    id: 'chk-prt-1',
    pillar: 'portfolio',
    title: 'ETF Look-Through Concentration',
    summaryPending: `NVDA ${nvdaCurrent.totalPct}% & Tech ${PORTFOLIO_CURRENT.techSectorPct}% exceed IPS limits across VTI/QQQ/VGT`,
    summaryApproved: `Phase 1 Roth IRA rotation approved (cuts NVDA → ${nvda1ab.totalPct}%); Phase 2 staged for CFP®`,
    summaryVerified: 'Phase 1 Roth IRA rotation confirmed (simulated); Phase 2 multi-year plan open',
    status: 'action',
    linkedAlertId: 'alert-etf-concentration',
    lastChecked: 'Jan 6, 2027',
  },
  {
    id: 'chk-prt-2',
    pillar: 'portfolio',
    title: 'Tax-Loss Harvest & Cross-Alert Wash Guard',
    summaryPending: `Lot #${TLH_CALC.lotId} VXUS (-$${TLH_CALC.absLoss.toLocaleString()}); IRA conflict with PRT-04 auto-resolved → IXUS`,
    summaryApproved: 'Approved VXUS → IXUS swap & 31-day cross-account wash-sale lock',
    summaryVerified: 'Confirmed IXUS settlement & 31-day wash-sale window clear (simulated)',
    status: 'action',
    linkedAlertId: 'alert-tlh-vxus',
    lastChecked: 'Jan 6, 2027',
  },
  {
    id: 'chk-prt-3',
    pillar: 'portfolio',
    title: 'Cash Sweep & Treasury Yield',
    summaryPending: `$54,000 emergency reserve earning 4.35% APY in Treasury MMF (+$${PRIOR_CASH_SWEEP_GAIN.toLocaleString()}/yr vs prior checking)`,
    status: 'optimal',
    lastChecked: 'Jan 4, 2027',
  },
  {
    id: 'chk-prt-4',
    pillar: 'portfolio',
    title: 'Asset Location (Taxable vs IRA)',
    summaryPending: 'Fixed income (BND) sheltered in Trad IRA; tech ETF (VGT) isolated in Roth IRA',
    status: 'monitoring',
    lastChecked: 'Jan 4, 2027',
  },
];

export const INITIAL_JOURNAL: JournalEntry[] = [
  {
    id: 'jrn-001',
    timestamp: '2026-12-12 09:15 MT',
    recordRef: 'snap:7c41e9',
    category: 'portfolio',
    title: 'Logged Idle Checking Sweep to Treasury MMF',
    decision: 'Confirmed',
    estimatedImpact: `+$${PRIOR_CASH_SWEEP_GAIN.toLocaleString()}/yr interest (state-tax exempt)`,
    actor: 'Maya Patel',
    rationale:
      'Moved $42,000 excess checking balance from 0.20% bank account to 4.35% Treasury MMF ($42,000 × 4.15% = $1,743/yr).',
  },
  {
    id: 'jrn-002',
    timestamp: '2026-12-01 14:22 MT',
    recordRef: 'snap:5a19b2',
    category: 'tax',
    title: 'Logged 2026 Colorado 529 Contribution Deduction',
    decision: 'Confirmed',
    estimatedImpact: `-$${CO_529_TAX_SAVINGS} CO state tax`,
    actor: 'Devon Patel',
    rationale:
      'Confirmed $4,800 CollegeInvest transfers tagged for 2026 CPA filing packet (4.4% Colorado flat tax deduction).',
    professionalFlag: 'CPA',
  },
];

export const AGENT_RUN_HISTORY: AgentRunRecord[] = [
  {
    id: 'run-3',
    date: 'Jan 6, 2027',
    trigger: 'Weekly Check · PP01 + Year-End W-2 Sync',
    summary:
      'Detected 110% safe-harbor shortfall due Jan 15 (TAX-01), updated OBBBA $7,500 DCFSA rule, and auto-resolved PRT-03/PRT-04 IRA wash-sale conflict.',
    deltaBadge: '+1 urgent alert · 1 conflict auto-resolved',
    tone: 'alert',
  },
  {
    id: 'run-2',
    date: 'Dec 23, 2026',
    trigger: 'Pre-Year-End Portfolio & Tax Scan',
    summary:
      'Flagged hidden NVDA/AAPL ETF overlap across VTI, QQQ, and VGT (PRT-04) and identified Lot #TLH-4418 harvest opportunity (PRT-03).',
    deltaBadge: '2 portfolio proposals drafted',
    tone: 'info',
  },
  {
    id: 'run-1',
    date: 'Dec 12, 2026',
    trigger: 'Statement Import Verification',
    summary:
      'Confirmed $42,000 checking-to-Treasury MMF settlement (+$1,743/yr yield delta) and closed idle-cash alert in simulated journal.',
    deltaBadge: '1 action confirmed & closed',
    tone: 'resolved',
  },
];

export const CANNED_QUESTIONS: CannedQuestion[] = [
  {
    id: 'q-wash-sale',
    question: 'Why did MoneyAdvisor put IXUS instead of VXUS into my Roth IRA rebalance?',
    toolsUsed: ['wash_sale_guard.check_pending_proposals', 'rules.load("us.irs.rev_rul_2008_5")'],
    answer:
      'Because PRT-03 proposes selling VXUS at a -$4,847 loss in your Joint Taxable account. Under IRS Rev. Rul. 2008-5, buying VXUS inside an IRA within ±30 days triggers a wash sale that permanently disallows the loss with no cost-basis adjustment. Substituting IXUS (MSCI index vs. VXUS’s FTSE index) keeps 0.99 international equity correlation while preventing an accidental permanent tax disallowance.',
    citation: 'Cross-alert check · PRT-03 ↔ PRT-04 · IRC §1091 & Rev. Rul. 2008-5',
  },
  {
    id: 'q-safe-harbor',
    question: 'Wait—we withheld 104% of last year’s tax. Why is TAX-01 flagging a penalty risk?',
    toolsUsed: ['mifo.read_tax_return("2025-form-1040")', 'rules.load("us.irs.1040es.safe_harbor")'],
    answer:
      'The 100% prior-year safe harbor only applies when prior-year AGI is $150,000 or less. Because your 2025 MFJ AGI was $315,000, IRS Form 1040-ES requires 110% of prior-year tax ($63,800) to guarantee safe harbor—leaving a $3,480 gap due Jan 15, 2027 unless your CPA confirms $60,320 already covers at least 90% of actual 2026 federal tax.',
    citation: 'IRS Form 1040-ES (110% high-earner safe harbor)',
  },
  {
    id: 'q-dcfsa',
    question: 'Why route the $7,400 Dependent Care FSA through Devon’s payroll instead of Maya’s?',
    toolsUsed: ['mifo.read_payroll("maya+devon")', 'rules.load("us.obbba.dcfsa_7500")'],
    answer:
      'Under H.R. 1 (OBBBA), the household DCFSA cap rose from $5,000 to $7,500. Both spouses save 28.4% income tax ($2,102), but Devon’s $142,000 W-2 sits below the Social Security wage base while Maya’s $188,000 exceeds it. Running the $7,400 DCFSA through Devon’s payroll saves an extra 7.65% in FICA ($566)—bringing total savings to $2,668/yr vs. $1,200 from Form 2441.',
    citation: 'H.R. 1 (OBBBA) $7,500 DCFSA Cap + IRC §3121 FICA rules',
  },
];
