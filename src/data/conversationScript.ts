import {
  DEPENDENT_CARE_CALC,
  HOUSEHOLD_CONSTANTS,
  NVDA_TRIM_AMOUNT,
  NVDA_TRIM_EST_GAIN,
  NVDA_TRIM_STACKED_TAX,
  PHASE1A_DRAWDOWN_SAVINGS,
  PHASE1AB_DRAWDOWN_SAVINGS,
  PORTFOLIO_CURRENT,
  PORTFOLIO_PHASE1A,
  PORTFOLIO_PHASE1AB,
  RECOMMENDED_401K_SIM,
  SAFE_HARBOR_CALC,
  simulateDevon401k,
  TLH_CALC,
} from '../lib/financialModel';

export type Choice401k = '6pct' | '10pct';
export type ChoiceNvda = 'hold-nvda' | 'trim-nvda';

export interface ToolCallTrace {
  tool: string;
  result: string;
  highlight?: boolean;
}

export interface MemoryItem {
  id: string;
  key: string;
  value: string;
  reason: string;
  revisitWhen: string;
  addedAtBeat: number;
  usedInEpilogue?: boolean;
}

export interface StagedApprovalItem {
  id: string;
  code: string;
  title: string;
  impact: string;
  portalAction: string;
  professionalRole: 'CPA' | 'CFP®' | 'CPA & CFP®';
  addedAtBeat: number;
  confirmedInEpilogue?: boolean;
}

export interface BriefLineItem {
  id: string;
  code: string;
  role: 'CPA' | 'CFP®' | 'CPA & CFP®';
  title: string;
  question: string;
  addedAtBeat: number;
}

export const SIM_10PCT = simulateDevon401k(10.0);

/**
 * Total interactive beats in the 4-scene MoneyAdvisor movie:
 * Beat 0 — Scene 1: Proactive Jan 6 wake-up (TAX-01 + BEN-01)
 * Beat 1 — Scene 2: Maya asks about 104% vs 110% & childcare -> OBBBA $7,500 DCFSA + Form 2441
 * Beat 2 — Scene 3A: Devon's 401(k) cashflow branch (Choice A1: 6% vs Choice A2: 10%) + Memory write + Inline Simulator
 * Beat 3 — Scene 3B: MoneyAdvisor surfaces TLH (PRT-03) + Hidden ETF overlap (PRT-04), pauses for Maya's NVDA branch
 * Beat 4 — Scene 3B Reply: Maya chooses Hold NVDA vs Trim $12k -> Memory write + Honest trade-off + Rev. Rul. 2008-5 Wash-Sale Catch + Inline ETF X-Ray
 * Beat 5 — Scene 4: User approves adapted plan -> Staged mifo diff + CPA/CFP® Brief generated
 * Beat 6 — Epilogue (+2 Weeks, Jan 20, 2027): PP02 paystub arrives -> Confirms 6% match, suppresses NVDA re-alert via Memory!
 */
export const MAX_BEAT = 6;

export const SCENE_MARKERS = [
  { scene: 1, label: '1. Wake-Up', beat: 0 },
  { scene: 2, label: '2. New Tax Rules', beat: 1 },
  { scene: 3, label: '3. Trade-Offs & Memory', beat: 2 },
  { scene: 4, label: '4. Approval & +2 Weeks', beat: 5 },
];

export function buildAgentMemory(
  currentBeat: number,
  choice401k: Choice401k,
  choiceNvda: ChoiceNvda
): MemoryItem[] {
  const items: MemoryItem[] = [];

  if (currentBeat >= 2) {
    if (choice401k === '6pct') {
      items.push({
        id: 'mem-cash',
        key: 'household.cash_priority',
        value: 'Cap Devon 401(k) at 6.0% match until emergency reserve reaches 6.0 mo + 2027 summer travel funded',
        reason: 'Devon prioritized liquid buffer (4.5 → 5.8 mo) over maxing 401(k) in Q1 2027',
        revisitWhen: 'When Treasury MMF hits $72,000 (6.0 mo)',
        addedAtBeat: 2,
        usedInEpilogue: currentBeat >= 6,
      });
    } else {
      items.push({
        id: 'mem-cash',
        key: 'household.retirement_priority',
        value: 'Stretch Devon 401(k) to 10.0% despite slower cash build (5.4 mo in 12 mo)',
        reason: 'Devon accepted -$255/paycheck net for faster tax-deferred compounding (+$177k 10-yr delta)',
        revisitWhen: 'If liquid reserve drops below 4.0 months ($48,000)',
        addedAtBeat: 2,
        usedInEpilogue: currentBeat >= 6,
      });
    }
  }

  if (currentBeat >= 4) {
    if (choiceNvda === 'hold-nvda') {
      items.push({
        id: 'mem-nvda',
        key: 'portfolio.nvda_rsu_hold',
        value: 'Defer taxable NVDA RSU sale to avoid 23.2% stacked LTCG + NIIT + CO tax; rebalance Roth IRA only',
        reason: `Maya accepted holding NVDA at ${PORTFOLIO_PHASE1A.breakdown[0].totalPct}% (above 6% cap) until Q3 DAF review`,
        revisitWhen: 'Q3 2027 (Sept 15) — compare Donor-Advised Fund gifting vs. multi-year trim',
        addedAtBeat: 4,
        usedInEpilogue: currentBeat >= 6,
      });
    } else {
      items.push({
        id: 'mem-nvda',
        key: 'portfolio.nvda_staged_trim',
        value: `Trim $${NVDA_TRIM_AMOUNT.toLocaleString()} direct NVDA RSU in Phase 1b (est. $${NVDA_TRIM_STACKED_TAX.toLocaleString()} tax @ 23.2%)`,
        reason: `Maya chose faster risk reduction (NVDA 11.3% → ${PORTFOLIO_PHASE1AB.breakdown[0].totalPct}%); Phase 2 still needed for ≤6%`,
        revisitWhen: 'Q3 2027 — plan Phase 2 multi-year/DAF trim for remaining NVDA & AAPL',
        addedAtBeat: 4,
        usedInEpilogue: currentBeat >= 6,
      });
    }

    items.push({
      id: 'mem-wash',
      key: 'tax.wash_sale_lock_vxus',
      value: '31-day VXUS purchase lock across all 6 accounts (Jan 6 – Feb 6, 2027)',
      reason: 'Prevents Rev. Rul. 2008-5 permanent IRA wash-sale disallowance on Lot #TLH-4418 harvest',
      revisitWhen: 'Auto-expires Feb 7, 2027',
      addedAtBeat: 4,
    });
  }

  if (currentBeat >= 1) {
    items.push({
      id: 'mem-dcfsa',
      key: 'benefits.dcfsa_2028_queue',
      value: `Elect $${DEPENDENT_CARE_CALC.optimalDcfsaElection.toLocaleString()} OBBBA DCFSA via Devon's payroll at Nov 2027 open enrollment`,
      reason: `2027 enrollment closed; Devon (< SS cap) captures $${DEPENDENT_CARE_CALC.dcfsaIncomeTaxSavings.toLocaleString()} tax + $${DEPENDENT_CARE_CALC.dcfsaFicaSavings} FICA = $${DEPENDENT_CARE_CALC.dcfsaTotalSavings.toLocaleString()}/yr`,
      revisitWhen: 'Nov 1, 2027 (or earlier if Qualifying Life Event)',
      addedAtBeat: 1,
    });
  }

  return items;
}

export function buildStagedApprovals(
  currentBeat: number,
  choice401k: Choice401k,
  choiceNvda: ChoiceNvda,
  approved: boolean
): StagedApprovalItem[] {
  const items: StagedApprovalItem[] = [];
  const sim401k = choice401k === '6pct' ? RECOMMENDED_401K_SIM : SIM_10PCT;
  const chosenRate = choice401k === '6pct' ? '6.0%' : '10.0%';

  if (currentBeat >= 0) {
    items.push({
      id: 'app-tax-01',
      code: 'TAX-01',
      title: `Confirm 90% test or pay $${SAFE_HARBOR_CALC.shortfall.toLocaleString()} Q4 1040-ES by Jan 15`,
      impact: `~$${SAFE_HARBOR_CALC.estimatedPenaltyAvoided} penalty risk avoided`,
      portalAction: 'Confirm with CPA, then IRS Direct Pay if needed (no auto-payment)',
      professionalRole: 'CPA',
      addedAtBeat: 0,
    });
    items.push({
      id: 'app-ben-01',
      code: 'BEN-01',
      title: `Raise Devon 2027 401(k) from 3.5% → ${chosenRate}`,
      impact: `+$${sim401k.deltaMatch.toLocaleString()}/yr match · -$${Math.abs(
        sim401k.biweeklyTakeHomeChange
      )}/paycheck net`,
      portalAction: 'Update election in Acme Cloud HR / NetBenefits before PP02',
      professionalRole: 'CFP®',
      addedAtBeat: 0,
      confirmedInEpilogue: currentBeat >= 6 && approved,
    });
  }

  if (currentBeat >= 1) {
    items.push({
      id: 'app-tax-02',
      code: 'TAX-02',
      title: `Tag $7,400 Oakridge childcare for 2026 Form 2441 + queue Nov 2027 DCFSA`,
      impact: `+$${DEPENDENT_CARE_CALC.form2441Credit2026.toLocaleString()} (2026) · +$${DEPENDENT_CARE_CALC.dcfsaTotalSavings.toLocaleString()}/yr (OBBBA DCFSA)`,
      portalAction: 'Attach EIN XX-XXX0482 annual receipt to 2026 CPA packet',
      professionalRole: 'CPA',
      addedAtBeat: 1,
    });
  }

  if (currentBeat >= 4) {
    items.push({
      id: 'app-prt-03',
      code: 'PRT-03',
      title: `Pause VXUS DRIP; harvest Lot #${TLH_CALC.lotId} VXUS → IXUS`,
      impact: `≈$${TLH_CALC.currentYearTaxDeferral} tax deferral + $${TLH_CALC.carryforwardLoss.toLocaleString()} carryforward`,
      portalAction: 'Joint Taxable SpecID sell VXUS, buy IXUS; 31-day VXUS lock active',
      professionalRole: 'CPA & CFP®',
      addedAtBeat: 4,
    });
    items.push({
      id: 'app-prt-04',
      code: 'PRT-04',
      title:
        choiceNvda === 'hold-nvda'
          ? 'Phase 1a: Rotate $50k VGT → $30k VTI + $20k IXUS inside Roth IRA ($0 tax)'
          : `Phase 1a+1b: Roth IRA VGT rotation + $${NVDA_TRIM_AMOUNT.toLocaleString()} NVDA RSU trim`,
      impact:
        choiceNvda === 'hold-nvda'
          ? `NVDA 11.3% → ${PORTFOLIO_PHASE1A.breakdown[0].totalPct}% · Tech → ${PORTFOLIO_PHASE1A.techSectorPct}% ($0 tax)`
          : `NVDA 11.3% → ${PORTFOLIO_PHASE1AB.breakdown[0].totalPct}% · $${NVDA_TRIM_STACKED_TAX.toLocaleString()} est. stacked tax`,
      portalAction:
        choiceNvda === 'hold-nvda'
          ? 'Roth IRA trade only (IXUS prevents Rev. Rul. 2008-5 wash sale); hold direct NVDA'
          : 'Roth IRA rotation ($0 tax) + Taxable NVDA limit sale (~$7,579 LTCG @ 23.2%)',
      professionalRole: 'CFP®',
      addedAtBeat: 4,
    });
  }

  return items;
}

export function buildBriefItems(
  currentBeat: number,
  choice401k: Choice401k,
  choiceNvda: ChoiceNvda
): BriefLineItem[] {
  const items: BriefLineItem[] = [];

  if (currentBeat >= 0) {
    items.push({
      id: 'br-tax-01',
      code: 'TAX-01',
      role: 'CPA',
      title: '2026 Safe Harbor (Due Jan 15, 2027)',
      question:
        'After the $1,200 Form 2441 credit, does $60,320 W-2 withholding satisfy 90% of actual 2026 federal tax, or should we remit $3,480 via Form 1040-ES by Jan 15?',
      addedAtBeat: 0,
    });
    items.push({
      id: 'br-ben-01',
      code: 'BEN-01',
      role: 'CFP®',
      title: `Devon 2027 401(k) Election (${choice401k === '6pct' ? '6.0%' : '10.0%'})`,
      question:
        'Confirm Devon’s employer match vesting schedule and whether the incremental deferral should stay 100% pre-tax or split with Roth 401(k) at the 24% federal bracket.',
      addedAtBeat: 0,
    });
  }

  if (currentBeat >= 1) {
    items.push({
      id: 'br-tax-02',
      code: 'TAX-02',
      role: 'CPA',
      title: 'Form 2441 ($1,200) & OBBBA $7,500 DCFSA',
      question:
        'Verify all $7,400 paid to Oakridge Youth Care (EIN XX-XXX0482, including summer day camp) qualifies under Form 2441, and confirm Devon’s employer adopted the $7,500 OBBBA DCFSA cap for 2028 enrollment.',
      addedAtBeat: 1,
    });
  }

  if (currentBeat >= 4) {
    items.push({
      id: 'br-prt-03',
      code: 'PRT-03',
      role: 'CPA & CFP®',
      title: 'VXUS → IXUS Harvest & Rev. Rul. 2008-5 Lock',
      question:
        'Confirm no realized 2027 gains outside mifo before applying the $3,000 ordinary offset (≈$852 deferral + $1,847 carryforward), and verify no automatic VXUS buys in either 401(k) for 31 days.',
      addedAtBeat: 4,
    });
    items.push({
      id: 'br-prt-04',
      code: 'PRT-04',
      role: 'CFP®',
      title:
        choiceNvda === 'hold-nvda'
          ? 'Phase 2 NVDA/AAPL Concentration & Q3 DAF Plan'
          : 'Phase 2 Remaining Concentration After $12k NVDA Trim',
      question:
        choiceNvda === 'hold-nvda'
          ? `After the $0-tax Roth IRA VGT trim, NVDA remains at ${PORTFOLIO_PHASE1A.breakdown[0].totalPct}% and AAPL at ${PORTFOLIO_PHASE1A.breakdown[1].totalPct}%. Compare donating appreciated NVDA shares to a Donor-Advised Fund (DAF) vs. a multi-year LTCG budget.`
          : `After Phase 1a+1b ($${NVDA_TRIM_STACKED_TAX.toLocaleString()} est. tax @ 23.2%), NVDA is ${PORTFOLIO_PHASE1AB.breakdown[0].totalPct}% and AAPL is ${PORTFOLIO_PHASE1AB.breakdown[1].totalPct}%. Design a Phase 2 multi-year/DAF plan to bring both ≤6.0%.`,
      addedAtBeat: 4,
    });
  }

  return items;
}

export function generateBriefMarkdown(
  currentBeat: number,
  choice401k: Choice401k,
  choiceNvda: ChoiceNvda,
  approved: boolean
): string {
  const sim401k = choice401k === '6pct' ? RECOMMENDED_401K_SIM : SIM_10PCT;
  const chosenRate = choice401k === '6pct' ? '6.0%' : '10.0%';
  const memory = buildAgentMemory(currentBeat, choice401k, choiceNvda);
  const briefItems = buildBriefItems(currentBeat, choice401k, choiceNvda);

  const lines = [
    `# MoneyAdvisor — CPA / CFP® Preparation Brief`,
    `> **Disclaimer:** Educational simulation on fictional household data. Not tax, legal, or investment advice. Confirm every item with a licensed CPA or CFP® professional.`,
    '',
    `**Household:** ${HOUSEHOLD_CONSTANTS.names} (${HOUSEHOLD_CONSTANTS.filingStatus}, ${HOUSEHOLD_CONSTANTS.location})`,
    `**Snapshot:** ${HOUSEHOLD_CONSTANTS.snapshotDate} | **Scope:** ${HOUSEHOLD_CONSTANTS.scopeLabel}`,
    `**Plan Status:** ${approved ? 'User Approved (Staged for Portal Execution & Pro Review)' : 'In Conversation (Pending Approval)'}`,
    `**Selected Devon 2027 401(k) Rate:** ${chosenRate} ($${sim401k.simEmp.toLocaleString()}/yr employee + $${sim401k.simMatch.toLocaleString()}/yr match; ${sim401k.biweeklyTakeHomeChange}/paycheck net)`,
    `**Selected NVDA Strategy:** ${
      choiceNvda === 'hold-nvda'
        ? `Hold direct RSUs (avoid 23.2% stacked tax); $0-tax Roth IRA VGT trim only (NVDA 11.3% → ${PORTFOLIO_PHASE1A.breakdown[0].totalPct}%, cuts -$${PHASE1A_DRAWDOWN_SAVINGS.toLocaleString()} -30% tech shock)`
        : `Roth IRA VGT trim + $${NVDA_TRIM_AMOUNT.toLocaleString()} NVDA RSU trim ($${NVDA_TRIM_STACKED_TAX.toLocaleString()} est. stacked tax @ 23.2%; NVDA 11.3% → ${PORTFOLIO_PHASE1AB.breakdown[0].totalPct}%, cuts -$${PHASE1AB_DRAWDOWN_SAVINGS.toLocaleString()} -30% tech shock)`
    }`,
    '',
    `## Questions for Your CPA & CFP® (${briefItems.length})`,
    '',
  ];

  briefItems.forEach((b, i) => {
    lines.push(`${i + 1}. **[${b.code} · ${b.role}] ${b.title}**`);
    lines.push(`   ${b.question}`);
    lines.push('');
  });

  if (memory.length > 0) {
    lines.push(`## Household Preferences Saved in Agent Memory`);
    lines.push('');
    memory.forEach((m) => {
      lines.push(`- \`${m.key}\`: ${m.value} *(Revisit: ${m.revisitWhen})*`);
    });
    lines.push('');
  }

  return lines.join('\n');
}

export function generateMifoDiff(
  choice401k: Choice401k,
  choiceNvda: ChoiceNvda,
  approved: boolean,
  confirmedEpilogue: boolean
): string {
  const rate = choice401k === '6pct' ? '6.0%' : '10.0%';
  const statusTag = confirmedEpilogue
    ? 'CONFIRMED_PP02_SYNC'
    : approved
    ? 'APPROVED_AWAITING_PORTAL_ACTION'
    : 'DRY_RUN_PENDING_APPROVAL';

  return `# mifo local-first ledger diff (read-only agent proposal)
# Status: ${statusTag} | Bank Credentials: NONE

+ 2027-01-06 * "TAX-01: Q4 2026 Safe-Harbor Review (Due Jan 15)"
+   ; IRS Form 1040-ES 110% rule ($63,800 req vs $60,320 withheld)
+   metadata:gap_usd          3480.00
+   metadata:confirm_with     "CPA (check 90% actual-tax test first)"

+ 2027-01-06 * "BEN-01: Raise Devon 2027 401(k) 3.5% -> ${rate}"
+   ; Acme Cloud SPD 4.2 (100% up to 6.0%, no true-up)
+   metadata:state            "${confirmedEpilogue ? 'confirmed_pp02_match_327.69' : 'queued_for_hr_portal'}"

+ 2027-01-06 * "TAX-02: Tag $7,400 Oakridge Childcare (#form-2441)"
+   ; 2026 credit: $1,200 | OBBBA $7,500 DCFSA queued Nov 2027 (Devon)

+ 2027-01-06 * "PRT-03 + PRT-04: Coordinated Harvest & Roth IRA Trim"
+   ; Rev. Rul. 2008-5 guard: Roth IRA uses IXUS (NOT VXUS)
+   ; NVDA strategy: ${choiceNvda === 'hold-nvda' ? 'HOLD_DIRECT_RSU_REVISIT_Q3_DAF' : 'TRIM_12K_RSU_STACKED_23.2_PCT'}`;
}
