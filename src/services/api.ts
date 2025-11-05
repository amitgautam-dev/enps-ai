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
  OrganizationTeam
} from "@/types"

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
    
    const response = await fetch(`${apiUrl}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options?.headers,
      },
    })

    if (!response.ok) {
      throw new Error(`API Error: ${response.statusText}`)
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
  async getSurveys(): Promise<Survey[]> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return mockSurveys
    }
    
    return this.request("/surveys")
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
        title: surveyData.title,
        description: surveyData.description,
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

  // Organization Users
  async getOrganizationUsers(): Promise<OrganizationUser[]> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return mockOrganizationUsers
    }
    
    return this.request("/organization/users")
  }

  // Organization Departments
  async getOrganizationDepartments(): Promise<OrganizationDepartment[]> {
    if (USE_MOCK_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      return mockOrganizationDepartments
    }
    
    return this.request("/organization/departments")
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
}

export const apiService = new ApiService()

