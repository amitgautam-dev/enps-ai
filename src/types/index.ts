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
  title: string
  description?: string
  enpsQuestion: string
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
  title: string
  description?: string
  enpsQuestion?: string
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
  departmentName?: string
  team?: string
  teamName?: string
  location?: string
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

