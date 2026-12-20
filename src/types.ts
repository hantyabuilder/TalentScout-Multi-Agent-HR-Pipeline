export type AgentKey = "screener" | "evaluator" | "interviewer" | "reporter";

export type AgentStatus = "idle" | "running" | "done" | "error";

export type ActiveTab = "overview" | AgentKey;

export interface MatchedSkill {
  skill: string;
  category: "Wajib" | "Nilai Tambah";
  evidence: string;
}

export interface SkillGap {
  skill: string;
  severity: "Kritis" | "Sedang" | "Minor";
  note: string;
}

export interface MeasurableAchievement {
  claim: string;
  metric: string;
  relevance: string;
}

export interface ScreenerResult {
  candidateName: string;
  targetRole: string;
  experienceSummary: string;
  yearsOfExperience: string;
  relevanceLevel: "Sangat Tinggi" | "Tinggi" | "Sedang" | "Rendah";
  matchedSkills: MatchedSkill[];
  skillGaps: SkillGap[];
  measurableAchievements: MeasurableAchievement[];
  screenerNote: string;
}

export interface TenureItem {
  company: string;
  role: string;
  duration: string;
  assessment: string;
  flag: "Normal" | "Perlu Cek" | "Singkat";
}

export interface StrengthItem {
  title: string;
  detail: string;
}

export interface ValidationArea {
  issue: string;
  severity: "Tinggi" | "Sedang" | "Rendah";
  category: string;
  reason: string;
  suggestedClarification: string;
}

export interface EvaluatorResult {
  careerConsistency: string;
  tenureAssessment: TenureItem[];
  portfolioRelevance: string;
  strengths: StrengthItem[];
  validationAreas: ValidationArea[];
  evaluatorVerdict: string;
}

export interface InterviewQuestion {
  id: number;
  type: "Teknis" | "Behavioral" | "Klarifikasi CV";
  targetArea: string;
  question: string;
  rationale: string;
  goodAnswerIndicator: string;
  redFlagAnswerIndicator: string;
}

export interface InterviewerResult {
  interviewFocus: string;
  recommendedDuration: string;
  questions: InterviewQuestion[];
  panelTips: string[];
}

export interface ScoreBreakdown {
  hardSkills: number;
  experience: number;
  careerConsistency: number;
  measurableImpact: number;
}

export interface ReporterResult {
  matchScore: number;
  scoreBreakdown: ScoreBreakdown;
  recommendation: "Lanjut Wawancara User" | "Cadangan" | "Tidak Direkomendasikan";
  headline: string;
  executiveSummary: string;
  topReasons: string[];
  keyRisks: string[];
  nextSteps: string[];
  readyToSendMemo: string;
}

export interface PipelineResults {
  screener: ScreenerResult | null;
  evaluator: EvaluatorResult | null;
  interviewer: InterviewerResult | null;
  reporter: ReporterResult | null;
}

export interface PipelineTimings {
  screener?: number;
  evaluator?: number;
  interviewer?: number;
  reporter?: number;
}

export interface PipelineError {
  agent: AgentKey;
  message: string;
}

export interface SamplePreset {
  id: string;
  label: string;
  roleSummary: string;
  candidateSummary: string;
  jobDesc: string;
  candidateCv: string;
}

export interface HistoryEntry {
  id: string;
  timestamp: string;
  candidateName: string;
  targetRole: string;
  matchScore: number;
  recommendation: ReporterResult["recommendation"];
  jobDesc: string;
  candidateCv: string;
  results: PipelineResults;
  timings: PipelineTimings;
}
