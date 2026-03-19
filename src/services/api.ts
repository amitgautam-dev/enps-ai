import type { 
  User, 
  Organization, 
  Survey, 
  SurveyResponse, 
  ENPSScore, 
  DashboardMetrics, 
  Insight,
  OrganizationUser,
  OrganizationDepartment,
  OrganizationTeam,
  OrganizationLocation,
  PerformanceReviewTemplate,
  PerformanceReviewSchedule,
  PerformanceReview,
  PerformanceReviewDashboard,
  PerformanceReviewReport,
  PerformanceReviewKRA,
  PerformanceReviewAssessment
} from "@/types"
import { SurveyStatus } from "@/types"

import {
  mockUsers,
  mockOrganization,
  mockSurveys,
  mockDashboardMetrics,
  mockInsights,
  mockENPSScore,
  mockOrganizationUsers,
  mockOrganizationDepartments,
  mockOrganizationTeams,
  mockOrganizationLocations,
} from "./mockData"

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api"
const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA !== "false" // Default to true if not set

class ApiService {
  private async request<T>(
    endpoint: string,
    options?: RequestInit
  ): Promise<T> {
    const token = localStorage.getItem("auth_token")
    
    // Use relative URL to go through Vite proxy (works for both localhost and network IP)
    const apiUrl = API_BASE_URL.startsWith('/') ? API_BASE_URL : API_BASE_URL.replace(/^https?:\/\/[^/]+/, '') || '/api';
    
    // Don't set Content-Type for FormData - browser will set it with boundary
    const isFormData = options?.body instanceof FormData
    const headers: HeadersInit = {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(!isFormData && { "Content-Type": "application/json" }),
      ...options?.headers,
    }
    
    const response = await fetch(`${apiUrl}${endpoint}`, {
      ...options,
      headers,
    })

    if (!response.ok) {
      // Try to extract user-friendly error message from response
      let errorMessage = 'An error occurred. Please try again.';
      try {
        const responseText = await response.text();
        if (responseText) {
          const errorData = JSON.parse(responseText);
          if (errorData.error) {
            errorMessage = errorData.error;
          } else if (errorData.message) {
            errorMessage = errorData.message;
          }
        }
      } catch {
        // If response is not JSON or empty, use status-based messages
        if (response.status === 401) {
          errorMessage = 'Invalid email or password';
        } else if (response.status === 403) {
          errorMessage = 'You do not have permission to perform this action';
        } else if (response.status === 404) {
          errorMessage = 'The requested resource was not found';
        } else if (response.status === 500) {
          errorMessage = 'A server error occurred. Please try again later';
        }
      }
      throw new Error(errorMessage);
    }

    return response.json()
  }

  // Authentication
  async login(email: string, password: string): Promise<{ user: User; token: string }> {
    if (USE_MOCK_DATA) {
      // Simulate API delay
      await new Promise((resolve) => setTimeout(resolve, 500))
      
      const mockUser = mockUsers[email.toLowerCase()]
      if (!mockUser || mockUser.password !== password) {
        throw new Error("Invalid email or password")
      }
      
      const token = `mock_token_${Date.now()}`
      return { user: mockUser.user, token }
    }
    
    return this.request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    })
  }

  async getCurrentUser(): Promise<User> {
    if (USE_MOCK_DATA) {
      const token = localStorage.getItem("auth_token")
      if (!token) {
        throw new Error("Not authenticated")
      }
      
      // Get user from token or use first mock user
      const userEmail = localStorage.getItem("mock_user_email") || "admin@company.com"
      const mockUser = mockUsers[userEmail.toLowerCase()]
      if (mockUser) {
        return mockUser.user
      }
      throw new Error("User not found")
    }
    
    return this.request("/auth/me")
  }

  // Organizations
  async getOrganization(): Promise<Organization> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return mockOrganization
    }
    
    return this.request("/organizations/current")
  }

  async updateOrganization(data: Partial<Organization>): Promise<Organization> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return { ...mockOrganization, ...data }
    }
    
    return this.request("/organizations/current", {
      method: "PATCH",
      body: JSON.stringify(data),
    })
  }

  // Surveys
  async getSurveys(all?: boolean): Promise<Survey[]> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return mockSurveys
    }
    
    const query = all ? "?all=true" : ""
    return this.request(`/surveys${query}`)
  }

  async getSurvey(id: string): Promise<Survey> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      const survey = mockSurveys.find((s) => s.id === id)
      if (!survey) {
        throw new Error("Survey not found")
      }
      return survey
    }
    
    return this.request(`/surveys/${id}`)
  }

  async createSurvey(surveyData: {
    title: string;
    description?: string;
    enpsQuestion: string;
    customQuestions?: Array<{
      question: string;
      type: 'text' | 'multiple_choice' | 'rating';
      required: boolean;
      options?: string[];
    }>;
    sections?: Array<{
      title: string;
      description?: string;
      enpsQuestion?: string;
      questions: Array<{
        question: string;
        type: 'text' | 'multiple_choice' | 'rating';
        required: boolean;
        options?: string[];
      }>;
    }>;
    status?: 'draft' | 'scheduled' | 'active' | 'paused' | 'stopped' | 'closed';
    scheduledAt?: string;
    endDate?: string;
    coverMessage?: string;
    coverMedia?: { type: 'image' | 'video'; source: 'upload' | 'url' | 'webcam'; url: string };
    thankYouMessage?: string;
    targetAllEmployees?: boolean;
    targetDepartments?: string[];
    targetTeams?: string[];
    isAnonymous?: boolean;
  }): Promise<Survey> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 400))
      const newSurvey: Survey = {
        id: `survey-${Date.now()}`,
        organizationId: "mock-org",
        title: surveyData.title,
        description: surveyData.description,
        enpsQuestion: surveyData.enpsQuestion,
        status: surveyData.status || 'draft',
        scheduledAt: surveyData.scheduledAt,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      mockSurveys.push(newSurvey)
      return newSurvey
    }
    
    return this.request("/surveys", {
      method: "POST",
      body: JSON.stringify(surveyData),
    })
  }

  async getSurveyTemplate(templateId: string): Promise<any> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      // Return mock template
      return {
        id: templateId,
        title: 'Core eNPS Survey',
        description: 'A quick survey to measure employee loyalty',
        category: 'core-enps',
        enps_question: 'How likely are you to recommend this company as a place to work?',
        customQuestions: [
          {
            id: '1',
            question: 'What is the primary reason for your score?',
            type: 'text',
            required: false,
          },
        ],
      }
    }
    
    return this.request(`/surveys/templates/${templateId}`)
  }

  async getSurveyTemplates(category?: string): Promise<any[]> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return []
    }
    
    const query = category ? `?category=${category}` : ''
    return this.request(`/surveys/templates${query}`)
  }

  async updateSurvey(id: string, survey: Partial<Survey>): Promise<Survey> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const index = mockSurveys.findIndex((s) => s.id === id)
      if (index === -1) {
        throw new Error("Survey not found")
      }
      mockSurveys[index] = {
        ...mockSurveys[index],
        ...survey,
        updatedAt: new Date().toISOString(),
      }
      return mockSurveys[index]
    }
    
    return this.request(`/surveys/${id}`, {
      method: "PATCH",
      body: JSON.stringify(survey),
    })
  }

  async deleteSurvey(id: string): Promise<void> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const index = mockSurveys.findIndex((s) => s.id === id)
      if (index !== -1) {
        mockSurveys.splice(index, 1)
      }
      return
    }
    
    return this.request(`/surveys/${id}`, {
      method: "DELETE",
    })
  }

  async cloneSurvey(id: string, newTitle: string): Promise<Survey> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const original = mockSurveys.find((s) => s.id === id)
      if (!original) {
        throw new Error("Survey not found")
      }
      const cloned: Survey = {
        ...original,
        id: `survey-${Date.now()}`,
        title: newTitle,
        status: SurveyStatus.DRAFT,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      mockSurveys.push(cloned)
      return cloned
    }
    
    return this.request(`/surveys/${id}/clone`, {
      method: "POST",
      body: JSON.stringify({ newTitle }),
    })
  }

  // Survey Responses
  async getDraftResponse(surveyId: string): Promise<{
    id: string
    surveyId: string
    enpsScore?: number
    status: string
    savedAt?: string
    answers: Array<{
      questionId: string
      answerText?: string
      answerNumber?: number
    }>
  }> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      throw new Error("No draft found")
    }
    
    return this.request(`/surveys/${surveyId}/responses/draft`)
  }

  async getMyResponse(surveyId: string): Promise<{
    id: string
    surveyId: string
    userId: string
    enpsScore?: number
    submittedAt: string
    answers: Array<{
      questionId: string
      question?: string
      type?: string
      options?: string[]
      answerText?: string
      answerNumber?: number
      sectionId?: string
      sectionTitle?: string
      orderIndex?: number
    }>
  }> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      throw new Error("No response found")
    }
    
    return this.request(`/surveys/${surveyId}/responses/my`)
  }

  async saveDraftResponse(surveyId: string, data: {
    enpsScore?: number
    answers?: Array<{
      questionId: string
      answerText?: string
      answerNumber?: number
    }>
    sectionEnpsScores?: Record<string, number>
  }): Promise<{ id: string; surveyId: string; status: string; message: string }> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return {
        id: `draft-${Date.now()}`,
        surveyId,
        status: 'draft',
        message: 'Draft saved successfully',
      }
    }
    
    return this.request(`/surveys/${surveyId}/responses/draft`, {
      method: "POST",
      body: JSON.stringify(data),
    })
  }

  async submitResponse(surveyId: string, response: {
    enpsScore?: number
    answers?: Array<{
      questionId: string
      answerText?: string
      answerNumber?: number
    }>
    sectionEnpsScores?: Record<string, number>
    isAnonymous?: boolean
  }): Promise<SurveyResponse> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return {
        id: `response-${Date.now()}`,
        surveyId,
        submittedAt: new Date().toISOString(),
      } as SurveyResponse
    }
    
    return this.request(`/surveys/${surveyId}/responses`, {
      method: "POST",
      body: JSON.stringify(response),
    })
  }

  async getSurveyResponseStats(surveyId: string): Promise<{
    submitted_count: number
    in_progress_count: number
  }> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return { submitted_count: 0, in_progress_count: 0 }
    }
    
    return this.request(`/surveys/${surveyId}/responses/stats`)
  }

  async getSurveyResponses(surveyId: string): Promise<SurveyResponse[]> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return []
    }
    
    return this.request(`/surveys/${surveyId}/responses`)
  }

  // Analytics
  async getENPSScore(surveyId?: string): Promise<ENPSScore> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return mockENPSScore
    }
    
    const query = surveyId ? `?surveyId=${surveyId}` : ""
    return this.request(`/analytics/enps${query}`)
  }

  async getDashboardMetrics(): Promise<DashboardMetrics> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 400))
      return mockDashboardMetrics
    }
    
    return this.request("/analytics/dashboard")
  }

  async getENPSTrend(months: number = 6): Promise<Array<{
    month_label: string
    month_sort: string
    enps: number
    response_count: number
  }>> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      return []
    }
    
    return this.request(`/analytics/enps-trend?months=${months}`)
  }

  // Sentiment Analysis
  async getSentimentAnalysis(): Promise<{
    positive: number
    neutral: number
    negative: number
    total: number
    averageScore: number
    trend: number
    themes: string[]
  }> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return {
        positive: 142,
        neutral: 65,
        negative: 27,
        total: 234,
        averageScore: 0.62,
        trend: 0.05,
        themes: ['Work-life balance', 'Career growth', 'Team collaboration', 'Communication'],
      }
    }
    return this.request("/analytics/sentiment-analysis")
  }

  // Predictive Analytics
  async getPredictiveAnalytics(): Promise<{
    atRisk: number
    retentionRate: number
    growth: number
    predictions: Array<{
      type: string
      department: string
      riskLevel: string
      probability: number
      employeesAtRisk: number
      trend: string
    }>
    insights: string[]
  }> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return {
        atRisk: 16,
        retentionRate: 84,
        growth: 5,
        predictions: [
          {
            type: 'attrition_risk',
            department: 'Engineering',
            riskLevel: 'Medium',
            probability: 35,
            employeesAtRisk: 5,
            trend: 'increasing',
          },
          {
            type: 'engagement_drop',
            department: 'Sales',
            riskLevel: 'Low',
            probability: 22,
            employeesAtRisk: 3,
            trend: 'stable',
          },
          {
            type: 'culture_issue',
            department: 'Support',
            riskLevel: 'High',
            probability: 58,
            employeesAtRisk: 8,
            trend: 'increasing',
          },
        ],
        insights: [
          'Support team shows increasing risk indicators',
          'Engineering retention forecast is positive',
          'Sales engagement stabilizing after Q4 initiatives',
        ],
      }
    }
    return this.request("/analytics/predictive-analytics")
  }

  // AI Insights
  async getAITokenUsage(): Promise<{
    total_requests: number;
    total_tokens: number;
    total_cost_usd: number;
    by_activity: Record<string, {
      requests: number;
      tokens: number;
      cost: number;
    }>;
  }> {
    if (USE_MOCK_DATA) {
      return {
        total_requests: 1247,
        total_tokens: 245000,
        total_cost_usd: 12.45,
        by_activity: {
          sentiment_analysis: {
            requests: 542,
            tokens: 108000,
            cost: 5.40,
          },
          ai_insights: {
            requests: 385,
            tokens: 77000,
            cost: 3.85,
          },
          predictive_analytics: {
            requests: 320,
            tokens: 60000,
            cost: 3.20,
          },
        },
      };
    }

    return this.request('/analytics/ai-usage');
  }

  async getInsights(): Promise<Insight[]> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return mockInsights
    }
    
    return this.request("/insights")
  }

  async getInsight(id: string): Promise<Insight> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      const insight = mockInsights.find((i) => i.id === id)
      if (!insight) {
        throw new Error("Insight not found")
      }
      return insight
    }
    
    return this.request(`/insights/${id}`)
  }

  // AI Access Check
  async checkAIAccess(serviceId: string): Promise<{ hasAccess: boolean }> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      // Mock: return true for testing
      return { hasAccess: true }
    }
    return this.request(`/insights/ai-access-check/${serviceId}`)
  }

  // Generate Insights
  async generateAIInsights(): Promise<{ success: boolean; message: string; count?: number }> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 2000))
      return { success: true, message: 'AI insights generated successfully', count: 3 }
    }
    return this.request("/insights/generate/ai-insights", {
      method: "POST",
    })
  }

  async generateSentimentAnalysis(): Promise<{ success: boolean; message: string }> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      return { success: true, message: 'Sentiment analysis will be performed on new survey responses' }
    }
    return this.request("/insights/generate/sentiment-analysis", {
      method: "POST",
    })
  }

  async generatePredictiveAnalytics(): Promise<{ success: boolean; message: string }> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      return { success: true, message: 'Predictive analytics generation triggered' }
    }
    return this.request("/insights/generate/predictive-analytics", {
      method: "POST",
    })
  }

  // Organization Users
  async getOrganizationUsers(): Promise<OrganizationUser[]> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return mockOrganizationUsers
    }
    
    return this.request("/organization/users")
  }

  async createUser(data: {
    name: string
    email: string
    password: string
    role: string
    departmentId?: string
    teamId?: string
    locationId?: string
    isDepartmentManager?: boolean
    isTeamManager?: boolean
  }): Promise<OrganizationUser> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const newUser: OrganizationUser = {
        id: `user-${Date.now()}`,
        name: data.name,
        email: data.email,
        role: data.role as any,
        departmentId: data.departmentId,
        teamId: data.teamId,
        locationId: data.locationId,
        isDepartmentManager: data.isDepartmentManager,
        isTeamManager: data.isTeamManager,
        createdAt: new Date().toISOString(),
      }
      return newUser
    }
    
    return this.request("/organization/users", {
      method: "POST",
      body: JSON.stringify(data),
    })
  }

  async updateUser(id: string, data: {
    name?: string
    email?: string
    password?: string
    role?: string
    departmentId?: string | null
    teamId?: string | null
    locationId?: string | null
    isDepartmentManager?: boolean
    isTeamManager?: boolean
    status?: string
  }): Promise<OrganizationUser> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const updated: OrganizationUser = {
        id,
        name: data.name || '',
        email: data.email || '',
        role: (data.role as any) || 'employee',
        departmentId: data.departmentId,
        teamId: data.teamId,
        locationId: data.locationId,
        isDepartmentManager: data.isDepartmentManager,
        isTeamManager: data.isTeamManager,
        createdAt: new Date().toISOString(),
      }
      return updated
    }
    
    return this.request(`/organization/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    })
  }

  async inviteUsers(invitations: Array<{
    email: string
    name?: string
    role: string
    departmentId?: string
    teamId?: string
    locationId?: string
    isDepartmentManager?: boolean
    isTeamManager?: boolean
  }>): Promise<{
    success: number
    failed: number
    invitations: any[]
    errors?: Array<{ email: string; error: string }>
  }> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return {
        success: invitations.length,
        failed: 0,
        invitations: invitations.map((inv, i) => ({
          id: `inv-${Date.now()}-${i}`,
          email: inv.email,
          name: inv.name,
          role: inv.role,
          status: 'pending',
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        })),
      }
    }
    
    return this.request("/organization/users/invite", {
      method: "POST",
      body: JSON.stringify({ invitations }),
    })
  }

  async getInvitations(params?: {
    status?: string
    limit?: number
    offset?: number
  }): Promise<{
    invitations: any[]
    total: number
    limit: number
    offset: number
  }> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return {
        invitations: [],
        total: 0,
        limit: params?.limit || 50,
        offset: params?.offset || 0,
      }
    }
    
    const queryParams = new URLSearchParams()
    if (params?.status) queryParams.append('status', params.status)
    if (params?.limit) queryParams.append('limit', params.limit.toString())
    if (params?.offset) queryParams.append('offset', params.offset.toString())
    
    return this.request(`/organization/users/invitations?${queryParams.toString()}`)
  }

  async resendInvitation(id: string): Promise<any> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return { message: 'Invitation resent successfully' }
    }
    
    return this.request(`/organization/users/invitations/${id}/resend`, {
      method: "POST",
    })
  }

  async cancelInvitation(id: string): Promise<any> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return { message: 'Invitation cancelled successfully' }
    }
    
    return this.request(`/organization/users/invitations/${id}`, {
      method: "DELETE",
    })
  }

  // Organization Departments
  async getOrganizationDepartments(): Promise<OrganizationDepartment[]> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return mockOrganizationDepartments
    }
    
    return this.request("/organization/departments")
  }

  async createDepartment(data: {
    name: string
    description?: string
    managerId?: string
  }): Promise<OrganizationDepartment> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const newDept: OrganizationDepartment = {
        id: `dept-${Date.now()}`,
        name: data.name,
        description: data.description,
        managerId: data.managerId,
        totalUsers: 0,
        createdAt: new Date().toISOString(),
      }
      return newDept
    }
    
    return this.request("/organization/departments", {
      method: "POST",
      body: JSON.stringify(data),
    })
  }

  async updateDepartment(id: string, data: {
    name?: string
    description?: string
    managerId?: string | null
  }): Promise<OrganizationDepartment> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const updated: OrganizationDepartment = {
        id,
        name: data.name || '',
        description: data.description,
        managerId: data.managerId || undefined,
        totalUsers: 0,
        createdAt: new Date().toISOString(),
      }
      return updated
    }
    
    return this.request(`/organization/departments/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    })
  }

  // AI Access Permissions
  async getAIAccessPermissions(): Promise<any[]> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return []
    }
    return this.request("/ai-access-permissions")
  }

  async updateAIAccessPermissions(permissions: Array<{ userId: string; service: string; grantedBy: string }>): Promise<any> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      console.log('Mock API: Updated AI Access Permissions', permissions)
      return { success: true }
    }
    return this.request("/ai-access-permissions", {
      method: "PUT",
      body: JSON.stringify({ permissions }),
    })
  }

  // Organization Teams
  async getOrganizationTeams(): Promise<OrganizationTeam[]> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return mockOrganizationTeams
    }
    
    return this.request("/organization/teams")
  }

  async createTeam(data: {
    name: string
    description?: string
    departmentId?: string
    managerId?: string
  }): Promise<OrganizationTeam> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const newTeam: OrganizationTeam = {
        id: `team-${Date.now()}`,
        name: data.name,
        description: data.description,
        departmentId: data.departmentId,
        managerId: data.managerId,
        totalUsers: 0,
        createdAt: new Date().toISOString(),
      }
      return newTeam
    }
    
    return this.request("/organization/teams", {
      method: "POST",
      body: JSON.stringify(data),
    })
  }

  async updateTeam(id: string, data: {
    name?: string
    description?: string
    departmentId?: string | null
    managerId?: string | null
  }): Promise<OrganizationTeam> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const updated: OrganizationTeam = {
        id,
        name: data.name || '',
        description: data.description,
        departmentId: data.departmentId || undefined,
        managerId: data.managerId || undefined,
        totalUsers: 0,
        createdAt: new Date().toISOString(),
      }
      return updated
    }
    
    return this.request(`/organization/teams/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    })
  }

  // Organization Locations
  async getOrganizationLocations(): Promise<OrganizationLocation[]> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return mockOrganizationLocations
    }
    
    return this.request("/organization/locations")
  }

  async createLocation(data: {
    name: string
    address?: string
    city?: string
    state?: string
    country?: string
    postalCode?: string
  }): Promise<OrganizationLocation> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const newLocation: OrganizationLocation = {
        id: `loc-${Date.now()}`,
        name: data.name,
        address: data.address,
        city: data.city,
        state: data.state,
        country: data.country || 'USA',
        postalCode: data.postalCode,
        totalUsers: 0,
        createdAt: new Date().toISOString(),
      }
      return newLocation
    }
    
    return this.request("/organization/locations", {
      method: "POST",
      body: JSON.stringify(data),
    })
  }

  async updateLocation(id: string, data: {
    name?: string
    address?: string
    city?: string
    state?: string
    country?: string
    postalCode?: string
  }): Promise<OrganizationLocation> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      const updated: OrganizationLocation = {
        id,
        name: data.name || '',
        address: data.address,
        city: data.city,
        state: data.state,
        country: data.country || 'USA',
        postalCode: data.postalCode,
        totalUsers: 0,
        createdAt: new Date().toISOString(),
      }
      return updated
    }
    
    return this.request(`/organization/locations/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    })
  }

  // ==================== PERFORMANCE REVIEWS ====================

  // Templates
  async getPerformanceReviewTemplates(): Promise<PerformanceReviewTemplate[]> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return []
    }
    return this.request("/performance-reviews/templates")
  }

  async getPerformanceReviewTemplate(id: string): Promise<PerformanceReviewTemplate> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      throw new Error("Template not found")
    }
    return this.request(`/performance-reviews/templates/${id}`)
  }

  async createPerformanceReviewTemplate(data: {
    name: string
    description?: string
    kras?: PerformanceReviewKRA[]
  }): Promise<PerformanceReviewTemplate> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 400))
      return {
        id: `template-${Date.now()}`,
        organization_id: '',
        name: data.name,
        description: data.description,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        kras: data.kras || [],
      }
    }
    return this.request("/performance-reviews/templates", {
      method: "POST",
      body: JSON.stringify(data),
    })
  }

  async updatePerformanceReviewTemplate(id: string, data: {
    name?: string
    description?: string
    is_active?: boolean
    kras?: PerformanceReviewKRA[]
  }): Promise<PerformanceReviewTemplate> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return {
        id,
        organization_id: '',
        name: data.name || '',
        description: data.description,
        is_active: data.is_active ?? true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        kras: data.kras || [],
      }
    }
    return this.request(`/performance-reviews/templates/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    })
  }

  async deletePerformanceReviewTemplate(id: string): Promise<void> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return
    }
    return this.request(`/performance-reviews/templates/${id}`, {
      method: "DELETE",
    })
  }

  // Schedules
  async getPerformanceReviewSchedules(): Promise<PerformanceReviewSchedule[]> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return []
    }
    return this.request("/performance-reviews/schedules")
  }

  async createPerformanceReviewSchedule(data: {
    employee_id: string
    template_id: string
    frequency: "monthly" | "quarterly" | "half_yearly" | "annually"
    start_date: string
    end_date?: string
    reporting_manager_id?: string
    hr_manager_id?: string
  }): Promise<PerformanceReviewSchedule> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 400))
      return {
        id: `schedule-${Date.now()}`,
        organization_id: '',
        employee_id: data.employee_id,
        template_id: data.template_id,
        frequency: data.frequency,
        start_date: data.start_date,
        end_date: data.end_date,
        reporting_manager_id: data.reporting_manager_id,
        hr_manager_id: data.hr_manager_id,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
    }
    return this.request("/performance-reviews/schedules", {
      method: "POST",
      body: JSON.stringify(data),
    })
  }

  async updatePerformanceReviewSchedule(id: string, data: {
    frequency?: "monthly" | "quarterly" | "half_yearly" | "annually"
    start_date?: string
    end_date?: string
    reporting_manager_id?: string
    hr_manager_id?: string
    is_active?: boolean
  }): Promise<PerformanceReviewSchedule> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return {
        id,
        organization_id: '',
        employee_id: '',
        template_id: '',
        frequency: data.frequency || 'quarterly',
        start_date: data.start_date || '',
        end_date: data.end_date,
        reporting_manager_id: data.reporting_manager_id,
        hr_manager_id: data.hr_manager_id,
        is_active: data.is_active ?? true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
    }
    return this.request(`/performance-reviews/schedules/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    })
  }

  async deletePerformanceReviewSchedule(id: string): Promise<void> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return
    }
    return this.request(`/performance-reviews/schedules/${id}`, {
      method: "DELETE",
    })
  }

  // Reviews
  async getPerformanceReviews(): Promise<PerformanceReview[]> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return []
    }
    return this.request("/performance-reviews")
  }

  async getPerformanceReview(id: string): Promise<PerformanceReview> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 200))
      throw new Error("Review not found")
    }
    return this.request(`/performance-reviews/${id}`)
  }

  async createPerformanceReview(data: {
    schedule_id: string
    review_period_start: string
    review_period_end: string
  }): Promise<PerformanceReview> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 400))
      return {
        id: `review-${Date.now()}`,
        schedule_id: data.schedule_id,
        organization_id: '',
        employee_id: '',
        template_id: '',
        review_period_start: data.review_period_start,
        review_period_end: data.review_period_end,
        status: 'employee_pending' as any,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
    }
    return this.request("/performance-reviews", {
      method: "POST",
      body: JSON.stringify(data),
    })
  }

  async submitPerformanceReviewAssessment(
    reviewId: string,
    data: {
      assessments: Array<{
        kpi_id: string
        score?: number
        comments?: string
      }>
    },
    evidenceFiles?: File[]
  ): Promise<{ message: string; status: string }> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 500))
      return { message: 'Assessment submitted successfully', status: 'manager_pending' }
    }

    const formData = new FormData()
    formData.append('assessments', JSON.stringify(data.assessments))
    
    if (evidenceFiles) {
      evidenceFiles.forEach((file, index) => {
        formData.append('evidence', file)
      })
    }

    return this.request(`/performance-reviews/${reviewId}/assessments`, {
      method: "POST",
      body: formData,
    })
  }

  // Dashboard
  async getPerformanceReviewDashboard(role: string): Promise<PerformanceReviewDashboard> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return {
        pendingReviews: [],
        completedReviews: [],
      }
    }
    return this.request(`/performance-reviews/dashboard/${role}`)
  }

  // Reports
  async getPerformanceReviewReport(employeeId: string): Promise<PerformanceReviewReport> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return {
        reviews: [],
        kpiScores: [],
      }
    }
    return this.request(`/performance-reviews/reports/employee/${employeeId}`)
  }
}

export const apiService = new ApiService()

