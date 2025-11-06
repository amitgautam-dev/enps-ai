import type { User, Organization, Survey, DashboardMetrics, Insight, ENPSScore, OrganizationUser, OrganizationDepartment, OrganizationTeam, OrganizationLocation } from "@/types"
import { SurveyStatus, InsightType } from "@/types"

// Mock Users
export const mockUsers: Record<string, { user: User; password: string }> = {
  "admin@company.com": {
    user: {
      id: "1",
      email: "admin@company.com",
      name: "Admin User",
      role: "admin",
      organizationId: "org-1",
      department: "Executive",
    },
    password: "admin123",
  },
  "ceo@company.com": {
    user: {
      id: "5",
      email: "ceo@company.com",
      name: "CEO",
      role: "ceo",
      organizationId: "org-1",
      department: "Executive",
    },
    password: "ceo123",
  },
  "hr@company.com": {
    user: {
      id: "2",
      email: "hr@company.com",
      name: "HR Manager",
      role: "hr",
      organizationId: "org-1",
      department: "Human Resources",
      isDepartmentManager: true,
    },
    password: "hr123",
  },
  "manager@company.com": {
    user: {
      id: "3",
      email: "manager@company.com",
      name: "Team Manager",
      role: "manager",
      organizationId: "org-1",
      department: "Engineering",
      isTeamManager: true,
    },
    password: "manager123",
  },
  "employee@company.com": {
    user: {
      id: "4",
      email: "employee@company.com",
      name: "Employee User",
      role: "employee",
      organizationId: "org-1",
      department: "Engineering",
    },
    password: "employee123",
  },
}

// Mock Organization
export const mockOrganization: Organization = {
  id: "org-1",
  name: "Acme Corporation",
  logo: undefined,
  primaryColor: "#3b82f6",
  createdAt: new Date().toISOString(),
}

// Mock Surveys
export const mockSurveys: Survey[] = [
  {
    id: "survey-1",
    organizationId: "org-1",
    title: "Q4 2025 Employee Engagement Survey",
    description: "Quarterly survey to measure employee satisfaction and engagement",
    enpsQuestion: "How likely are you to recommend this company as a place to work?",
    status: SurveyStatus.ACTIVE,
    scheduledAt: new Date().toISOString(),
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "survey-2",
    organizationId: "org-1",
    title: "Engineering Team Pulse Check",
    description: "Quick pulse survey for the engineering department",
    enpsQuestion: "How likely are you to recommend this company as a place to work?",
    status: SurveyStatus.DRAFT,
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
  },
]

// Mock Dashboard Metrics
export const mockDashboardMetrics: DashboardMetrics = {
  currentENPS: 58,
  previousENPS: 52,
  trend: "up",
  responseRate: 78,
  totalResponses: 234,
  activeSurveys: 2,
  atRiskEmployees: 12,
  departmentBreakdown: [
    { department: "Engineering", enps: 65, responseRate: 85, sentimentScore: 0.72, responseCount: 85 },
    { department: "Sales", enps: 58, responseRate: 75, sentimentScore: 0.65, responseCount: 60 },
    { department: "Marketing", enps: 52, responseRate: 70, sentimentScore: 0.58, responseCount: 42 },
    { department: "HR", enps: 60, responseRate: 80, sentimentScore: 0.68, responseCount: 32 },
    { department: "Support", enps: 48, responseRate: 65, sentimentScore: 0.55, responseCount: 15 },
  ],
  locationBreakdown: [
    { location: "San Francisco", enps: 62, responseRate: 80, sentimentScore: 0.70, responseCount: 120 },
    { location: "New York", enps: 55, responseRate: 75, sentimentScore: 0.65, responseCount: 90 },
    { location: "Austin", enps: 58, responseRate: 78, sentimentScore: 0.68, responseCount: 45 },
    { location: "Remote", enps: 60, responseRate: 82, sentimentScore: 0.72, responseCount: 78 },
  ],
  teamBreakdown: [
    { team: "Frontend", enps: 68, responseRate: 88, sentimentScore: 0.75, responseCount: 35 },
    { team: "Backend", enps: 65, responseRate: 85, sentimentScore: 0.72, responseCount: 42 },
    { team: "DevOps", enps: 58, responseRate: 80, sentimentScore: 0.68, responseCount: 18 },
    { team: "QA", enps: 55, responseRate: 75, sentimentScore: 0.65, responseCount: 22 },
    { team: "Product", enps: 62, responseRate: 82, sentimentScore: 0.70, responseCount: 28 },
  ],
}

// Mock Insights
export const mockInsights: Insight[] = [
  {
    id: "insight-1",
    organizationId: "org-1",
    type: InsightType.ENGAGEMENT_DROP,
    title: "Support Team Engagement Drop",
    description: "The Support department shows a 12% decline in engagement scores compared to last quarter. Key issues include workload management and recognition.",
    severity: "high",
    recommendations: [
      "Implement flexible work arrangements for support staff",
      "Introduce peer recognition program",
      "Review workload distribution and hiring needs",
      "Schedule 1-on-1s with team members to address concerns",
    ],
    metrics: {
      engagementScore: 0.55,
      previousScore: 0.67,
      declinePercentage: 12,
    },
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "insight-2",
    organizationId: "org-1",
    type: InsightType.ATTRITION_RISK,
    title: "High Attrition Risk in Sales Department",
    description: "AI models predict a 35% attrition risk for 5 employees in the Sales department based on engagement patterns and survey responses.",
    severity: "high",
    recommendations: [
      "Schedule retention conversations with at-risk employees",
      "Review compensation and commission structures",
      "Provide career development opportunities",
      "Address work-life balance concerns",
    ],
    metrics: {
      atRiskCount: 5,
      riskPercentage: 35,
      departmentSize: 14,
    },
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "insight-3",
    organizationId: "org-1",
    type: InsightType.CULTURE_ISSUE,
    title: "Communication Culture Improvement Opportunity",
    description: "Sentiment analysis reveals communication concerns across multiple departments. Employees value more transparency and regular updates.",
    severity: "medium",
    recommendations: [
      "Increase frequency of all-hands meetings",
      "Implement weekly team stand-ups",
      "Create internal communication channels",
      "Share company metrics and updates regularly",
    ],
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
  },
]

// Mock ENPS Score
export const mockENPSScore: ENPSScore = {
  organizationId: "org-1",
  score: 58,
  promoters: 142,
  passives: 65,
  detractors: 27,
  totalResponses: 234,
  calculatedAt: new Date().toISOString(),
}

// Mock Organization Users
export const mockOrganizationUsers: OrganizationUser[] = [
  {
    id: "1",
    name: "Admin User",
    email: "admin@company.com",
    role: "admin",
    department: "exec-1",
    departmentName: "Executive",
    location: "us-west",
    locationName: "San Francisco, CA",
    createdAt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "2",
    name: "HR Manager",
    email: "hr@company.com",
    role: "hr",
    department: "hr-1",
    departmentName: "Human Resources",
    team: "hr-team-1",
    teamName: "HR Operations",
    location: "us-west",
    locationName: "San Francisco, CA",
    isDepartmentManager: true,
    createdAt: new Date(Date.now() - 300 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "3",
    name: "Team Manager",
    email: "manager@company.com",
    role: "manager",
    department: "eng-1",
    departmentName: "Engineering",
    team: "eng-team-1",
    teamName: "Frontend Team",
    location: "us-west",
    locationName: "San Francisco, CA",
    isTeamManager: true,
    createdAt: new Date(Date.now() - 200 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "4",
    name: "Employee User",
    email: "employee@company.com",
    role: "employee",
    department: "eng-1",
    departmentName: "Engineering",
    team: "eng-team-1",
    teamName: "Frontend Team",
    location: "us-west",
    locationName: "San Francisco, CA",
    createdAt: new Date(Date.now() - 100 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "5",
    name: "Sarah Johnson",
    email: "sarah.johnson@company.com",
    role: "employee",
    department: "eng-1",
    departmentName: "Engineering",
    team: "eng-team-1",
    teamName: "Frontend Team",
    location: "us-west",
    locationName: "San Francisco, CA",
    createdAt: new Date(Date.now() - 150 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "6",
    name: "Michael Chen",
    email: "michael.chen@company.com",
    role: "manager",
    department: "sales-1",
    departmentName: "Sales",
    team: "sales-team-1",
    teamName: "Enterprise Sales",
    location: "us-east",
    locationName: "New York, NY",
    isDepartmentManager: true,
    createdAt: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "7",
    name: "Emily Davis",
    email: "emily.davis@company.com",
    role: "employee",
    department: "sales-1",
    departmentName: "Sales",
    team: "sales-team-1",
    teamName: "Enterprise Sales",
    location: "us-east",
    locationName: "New York, NY",
    createdAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "8",
    name: "David Wilson",
    email: "david.wilson@company.com",
    role: "employee",
    department: "mkt-1",
    departmentName: "Marketing",
    location: "us-west",
    locationName: "San Francisco, CA",
    createdAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString(),
  },
]

// Mock Organization Departments
export const mockOrganizationDepartments: OrganizationDepartment[] = [
  {
    id: "exec-1",
    name: "Executive",
    description: "Executive leadership and strategic direction",
    managerId: "1",
    managerName: "Admin User",
    totalUsers: 1,
    createdAt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "hr-1",
    name: "Human Resources",
    description: "HR operations, talent acquisition, and employee relations",
    managerId: "2",
    managerName: "HR Manager",
    totalUsers: 1,
    createdAt: new Date(Date.now() - 300 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "eng-1",
    name: "Engineering",
    description: "Software development and engineering teams",
    managerId: "3",
    managerName: "Team Manager",
    totalUsers: 3,
    createdAt: new Date(Date.now() - 250 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "sales-1",
    name: "Sales",
    description: "Sales, business development, and customer success",
    managerId: "6",
    managerName: "Michael Chen",
    totalUsers: 2,
    createdAt: new Date(Date.now() - 200 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "mkt-1",
    name: "Marketing",
    description: "Marketing, branding, and communications",
    totalUsers: 1,
    createdAt: new Date(Date.now() - 150 * 24 * 60 * 60 * 1000).toISOString(),
  },
]

// Mock Organization Teams
export const mockOrganizationTeams: OrganizationTeam[] = [
  {
    id: "hr-team-1",
    name: "HR Operations",
    description: "Core HR operations and administration",
    departmentId: "hr-1",
    departmentName: "Human Resources",
    managerId: "2",
    managerName: "HR Manager",
    totalUsers: 1,
    createdAt: new Date(Date.now() - 280 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "eng-team-1",
    name: "Frontend Team",
    description: "Frontend development and UI/UX",
    departmentId: "eng-1",
    departmentName: "Engineering",
    managerId: "3",
    managerName: "Team Manager",
    totalUsers: 3,
    createdAt: new Date(Date.now() - 200 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "sales-team-1",
    name: "Enterprise Sales",
    description: "Enterprise sales and account management",
    departmentId: "sales-1",
    departmentName: "Sales",
    managerId: "6",
    managerName: "Michael Chen",
    totalUsers: 2,
    createdAt: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString(),
  },
]

// Mock Organization Locations
export const mockOrganizationLocations: OrganizationLocation[] = [
  {
    id: "us-west",
    name: "San Francisco, CA",
    address: "123 Market Street",
    city: "San Francisco",
    state: "California",
    country: "USA",
    postalCode: "94105",
    totalUsers: 5,
    createdAt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "us-east",
    name: "New York, NY",
    address: "456 Broadway",
    city: "New York",
    state: "New York",
    country: "USA",
    postalCode: "10013",
    totalUsers: 2,
    createdAt: new Date(Date.now() - 200 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "us-central",
    name: "Austin, TX",
    address: "789 Congress Avenue",
    city: "Austin",
    state: "Texas",
    country: "USA",
    postalCode: "78701",
    totalUsers: 0,
    createdAt: new Date(Date.now() - 100 * 24 * 60 * 60 * 1000).toISOString(),
  },
]

