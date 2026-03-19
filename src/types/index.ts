export const UserRole = {
  ADMIN: "admin",
  CEO: "ceo",
  HR: "hr",
  MANAGER: "manager",
  EMPLOYEE: "employee",
} as const

export type UserRole = typeof UserRole[keyof typeof UserRole]

export interface User {
  id: string
  email: string
  name: string
  role: UserRole
  organizationId: string
  department?: string
  departmentId?: string
  team?: string
  teamId?: string
  location?: string
  locationId?: string
  tenure?: number
  isDepartmentManager?: boolean
  isTeamManager?: boolean
}

export interface Organization {
  id: string
  name: string
  logo?: string
  primaryColor?: string
  createdAt: string
}

export interface Survey {
  id: string
  organizationId: string
  organization_id?: string
  title: string
  description?: string
  enpsQuestion: string
  enps_question?: string
  customQuestions?: CustomQuestion[]
  sections?: SurveySection[]
  status: SurveyStatus
  scheduledAt?: string
  startedOn?: string
  endDate?: string
  coverMessage?: string
  coverMedia?: string | { type: 'image' | 'video'; source: 'upload' | 'url' | 'webcam'; url: string }
  thankYouMessage?: string
  recurring?: RecurringConfig
  targetAudience?: TargetAudience
  targetAllEmployees?: boolean
  targetDepartments?: string[]
  targetTeams?: string[]
  targetLocations?: string[]
  isAnonymous?: boolean
  createdBy?: string
  createdByName?: string
  createdByEmail?: string
  createdAt: string
  updatedAt: string
}

export interface SurveySection {
  id: string
  surveyId: string
  survey_id?: string
  title: string
  description?: string
  enpsQuestion?: string
  enps_question?: string
  enpsQuestionId?: string // UUID of the custom_question entry for section eNPS
  orderIndex: number
  questions: CustomQuestion[]
}

export const SurveyStatus = {
  DRAFT: "draft",
  SCHEDULED: "scheduled",
  ACTIVE: "active",
  PAUSED: "paused",
  STOPPED: "stopped",
  CLOSED: "closed",
} as const

export type SurveyStatus = typeof SurveyStatus[keyof typeof SurveyStatus]

export interface CustomQuestion {
  id: string
  question: string
  type: QuestionType
  required: boolean
  options?: string[]
  sectionId?: string
  orderIndex?: number
}

export const QuestionType = {
  TEXT: "text",
  MULTIPLE_CHOICE: "multiple_choice",
  RATING: "rating",
} as const

export type QuestionType = typeof QuestionType[keyof typeof QuestionType]

export interface RecurringConfig {
  frequency: "weekly" | "monthly" | "quarterly" | "yearly"
  startDate: string
  endDate?: string
}

export interface TargetAudience {
  departments?: string[]
  roles?: string[]
  locations?: string[]
  allEmployees?: boolean
}

export interface SurveyResponse {
  id: string
  surveyId: string
  organizationId: string
  enpsScore?: number
  answers: Answer[]
  sentiment?: SentimentAnalysis
  submittedAt: string
  demographics?: {
    department?: string
    location?: string
    role?: string
    tenure?: number
  }
}

export interface Answer {
  questionId: string
  value: string | number
}

export interface SentimentAnalysis {
  score: number
  label: "positive" | "neutral" | "negative"
  themes: string[]
  keywords: string[]
}

export interface ENPSScore {
  organizationId: string
  surveyId?: string
  score: number
  promoters: number
  passives: number
  detractors: number
  totalResponses: number
  calculatedAt: string
}

export interface Insight {
  id: string
  organizationId: string
  type: InsightType
  title: string
  description: string
  severity: "low" | "medium" | "high"
  recommendations: string[]
  metrics?: Record<string, number>
  createdAt: string
}

export const InsightType = {
  ATTRITION_RISK: "attrition_risk",
  ENGAGEMENT_DROP: "engagement_drop",
  CULTURE_ISSUE: "culture_issue",
  DEPARTMENT_TREND: "department_trend",
} as const

export type InsightType = typeof InsightType[keyof typeof InsightType]

export interface DashboardMetrics {
  currentENPS: number
  previousENPS: number
  trend: "up" | "down" | "stable"
  responseRate: number
  totalResponses: number
  activeSurveys: number
  atRiskEmployees: number
  departmentBreakdown: DepartmentMetrics[]
  locationBreakdown?: LocationMetrics[]
  teamBreakdown?: TeamMetrics[]
}

export interface DepartmentMetrics {
  department: string
  enps: number
  responseRate: number
  sentimentScore: number
  responseCount: number
}

export interface LocationMetrics {
  location: string
  enps: number
  responseRate: number
  sentimentScore: number
  responseCount: number
}

export interface TeamMetrics {
  team: string
  enps: number
  responseRate: number
  sentimentScore: number
  responseCount: number
}

// Organization Types
export interface OrganizationUser {
  id: string
  name: string
  email: string
  role: UserRole
  department?: string
  departmentId?: string
  department_id?: string
  departmentName?: string
  team?: string
  teamId?: string
  team_id?: string
  teamName?: string
  location?: string
  locationId?: string
  location_id?: string
  locationName?: string
  profilePicture?: string
  isDepartmentManager?: boolean
  isTeamManager?: boolean
  createdAt: string
}

export interface OrganizationDepartment {
  id: string
  name: string
  description?: string
  managerId?: string
  managerName?: string
  totalUsers: number
  createdAt: string
}

export interface OrganizationTeam {
  id: string
  name: string
  description?: string
  departmentId?: string
  department_id?: string
  departmentName?: string
  managerId?: string
  managerName?: string
  totalUsers: number
  createdAt: string
}

export interface OrganizationLocation {
  id: string
  name: string
  address?: string
  city?: string
  state?: string
  country?: string
  postalCode?: string
  totalUsers: number
  createdAt: string
}

// Performance Reviews Types
export interface PerformanceReviewKPI {
  id: string
  name: string
  description?: string
  weight?: number
  order_index?: number
}

export interface PerformanceReviewKRA {
  id: string
  name: string
  description?: string
  weight?: number
  order_index?: number
  kpis: PerformanceReviewKPI[]
}

export interface PerformanceReviewTemplate {
  id: string
  organization_id: string
  name: string
  description?: string
  created_by?: string
  is_active: boolean
  created_at: string
  updated_at: string
  kras?: PerformanceReviewKRA[]
}

export type ReviewFrequency = "monthly" | "quarterly" | "half_yearly" | "annually"

export interface PerformanceReviewSchedule {
  id: string
  organization_id: string
  employee_id: string
  template_id: string
  frequency: ReviewFrequency
  start_date: string
  end_date?: string
  reporting_manager_id?: string
  hr_manager_id?: string
  is_active: boolean
  created_by?: string
  created_at: string
  updated_at: string
  employee_name?: string
  employee_email?: string
  template_name?: string
  reporting_manager_name?: string
  hr_manager_name?: string
}

export const PerformanceReviewStatus = {
  PENDING: "pending",
  EMPLOYEE_PENDING: "employee_pending",
  EMPLOYEE_SUBMITTED: "employee_submitted",
  MANAGER_PENDING: "manager_pending",
  MANAGER_SUBMITTED: "manager_submitted",
  HR_PENDING: "hr_pending",
  HR_SUBMITTED: "hr_submitted",
  CEO_PENDING: "ceo_pending",
  CEO_SUBMITTED: "ceo_submitted",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
} as const

export type PerformanceReviewStatus = typeof PerformanceReviewStatus[keyof typeof PerformanceReviewStatus]

export interface PerformanceReviewEvidence {
  id: string
  file_name: string
  file_path: string
  file_type?: string
  file_size?: number
  uploaded_at: string
}

export interface PerformanceReviewAssessment {
  id: string
  review_id: string
  kpi_id: string
  assessor_role: "employee" | "manager" | "hr" | "ceo"
  assessor_id?: string
  score?: number
  comments?: string
  submitted_at?: string
  kpi_name?: string
  kpi_description?: string
  kra_id?: string
  kra_name?: string
  evidence?: PerformanceReviewEvidence[]
}

export interface PerformanceReview {
  id: string
  schedule_id: string
  organization_id: string
  employee_id: string
  template_id: string
  review_period_start: string
  review_period_end: string
  status: PerformanceReviewStatus
  employee_submitted_at?: string
  manager_submitted_at?: string
  hr_submitted_at?: string
  ceo_submitted_at?: string
  completed_at?: string
  created_at: string
  updated_at: string
  employee_name?: string
  employee_email?: string
  template_name?: string
  reporting_manager_id?: string
  hr_manager_id?: string
  assessments?: PerformanceReviewAssessment[]
}

export interface PerformanceReviewDashboard {
  pendingReviews?: PerformanceReview[]
  completedReviews?: PerformanceReview[]
  allReviews?: PerformanceReview[]
  stats?: {
    total: number
    pending: number
    completed: number
  }
}

export interface PerformanceReviewReport {
  reviews: PerformanceReview[]
  kpiScores: Array<{
    id: string
    name: string
    description?: string
    kra_name?: string
    avg_employee_score?: number
    avg_manager_score?: number
    avg_hr_score?: number
    avg_ceo_score?: number
    avg_overall_score?: number
  }>
}

