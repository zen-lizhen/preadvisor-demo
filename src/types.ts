export type AlertCategory = 'benefits' | 'tax' | 'portfolio';

export type AlertSeverity = 'high' | 'medium';

export type AlertLifecycleStatus = 'pending' | 'approved' | 'done' | 'verified' | 'dismissed';

export type ProfessionalRole = 'CPA' | 'CFP®' | 'CPA & CFP®';

export type ValueBucket = 'recurring' | 'filing-2026' | 'deferral' | 'risk';

export interface EvidenceItem {
  label: string;
  value: string;
  source: string;
}

export interface ImpactMetric {
  dimension: 'Take-Home Pay' | 'Tax Liability' | 'Risk Profile' | 'Future Reserves';
  value: string;
  tone: 'positive' | 'neutral' | 'caution';
  detail: string;
}

export interface AgentTraceStep {
  step: number;
  tool: string;
  durationMs: number;
  summary: string;
  highlight?: boolean;
}

export interface AgentAlert {
  id: string;
  code: string;
  category: AlertCategory;
  severity: AlertSeverity;
  deadlineLabel?: string;
  title: string;
  subtitle: string;
  headlineValue: string;
  valueBucket: ValueBucket;
  ruleTag: string;
  ledgerRef: string;
  evidence: EvidenceItem[];
  impacts: ImpactMetric[];
  actionTitle: string;
  actionSteps: string[];
  professionalRole: ProfessionalRole;
  professionalNote: string;
  professionalQuestions: string[];
  agentTrace: AgentTraceStep[];
  crossAlertCallout?: string;
  widgetType:
    | 'match-sim'
    | 'safe-harbor'
    | 'tax-credit-compare'
    | 'tlh-swap'
    | 'etf-lookthrough';
}

export interface ChecklistItem {
  id: string;
  pillar: AlertCategory;
  title: string;
  summaryPending: string;
  summaryApproved?: string;
  summaryVerified?: string;
  status: 'action' | 'monitoring' | 'optimal';
  linkedAlertId?: string;
  lastChecked: string;
}

export interface JournalEntry {
  id: string;
  timestamp: string;
  recordRef: string;
  category: AlertCategory;
  title: string;
  decision: 'Approved' | 'Marked Done' | 'Confirmed' | 'Dismissed' | 'Reopened';
  estimatedImpact: string;
  actor: string;
  rationale: string;
  professionalFlag?: ProfessionalRole;
  alertId?: string;
}

export interface AgentRunRecord {
  id: string;
  date: string;
  trigger: string;
  summary: string;
  deltaBadge: string;
  tone: 'alert' | 'resolved' | 'info';
}

export interface CannedQuestion {
  id: string;
  question: string;
  toolsUsed: string[];
  answer: string;
  citation: string;
}
