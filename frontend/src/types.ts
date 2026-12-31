export interface ConfirmedRequirement { id: string; title: string; quote: string }
export interface UnclearRequirement extends ConfirmedRequirement { reason: string }
export interface MissingRequirement { id: string; title: string; reason: string }

export interface Question {
  id: string;
  priority: 'High' | 'Medium' | 'Low';
  relatedStatus: 'Unclear' | 'Missing';
  text: string;
}

export interface ChecklistItem { id: string; text: string; done: boolean }

export interface DraftBrief {
  title: string;
  objective: string;
  scopeNotes: string;
  timelineBudget: string;
  deliverables: ChecklistItem[];
}

export interface Analysis {
  isDemoData: boolean;
  summary: string;
  confirmed: ConfirmedRequirement[];
  unclear: UnclearRequirement[];
  missing: MissingRequirement[];
  questions: Question[];
  draftBrief: DraftBrief;
}

export type RequirementStatus = 'confirmed' | 'unclear' | 'missing';
export type ChangeCategory = 'added' | 'modified' | 'removed' | 'unchanged';
export type RequirementCounts = Record<RequirementStatus, number>;

export interface ScopeChange {
  id: string;
  name: string;
  category: ChangeCategory;
  previousVersion: string;
  updatedVersion: string;
  impact: string;
  fromStatus: RequirementStatus | null;
  toStatus: RequirementStatus | null;
}

export interface ScopeComparison {
  summary: Record<ChangeCategory, number> & { totalChanges: number };
  items: ScopeChange[];
  impacts: Array<{ area: string; level: string; note: string }>;
  clarificationQuestions: string[];
}

export interface Assumption {
  id: string;
  category: 'Inferred' | 'Uncertain' | 'Missing';
  title: string;
  basis: string;
  explanation: string;
}

export type AssumptionDecision = 'accepted' | 'rejected' | 'clarification';
export type AssumptionDecisions = Partial<Record<string, AssumptionDecision>>;
export type CriteriaMap = Partial<Record<string, ChecklistItem[]>>;
export type UpdateCriteria = (deliverableId: string, criteria: ChecklistItem[]) => void;
export type CopyText = (text: string) => Promise<boolean>;

export interface ApprovalStatus {
  label: 'Ready for Approval' | 'Pending Review';
  tone: 'confirmed' | 'unclear';
  openQuestions: number;
  unresolvedAssumptions: number;
  disclaimer: string;
}

export type Preview =
  | { type: 'preview'; title: string; content: string }
  | { type: 'processing' | 'reset'; title: string; content?: never };

export interface ReviewExtras {
  assumptions?: Assumption[] | null;
  assumptionDecisions?: AssumptionDecisions | null;
  scopeComparison?: ScopeComparison | null;
  approvalStatus?: ApprovalStatus | null;
}

export interface AnalysisProgressState {
  loadingStage?: number;
  elapsedSeconds?: number;
  isWakingUp?: boolean;
}
