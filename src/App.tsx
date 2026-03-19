import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { Toaster } from "sonner"
import { ThemeProvider } from "next-themes"
import { AuthProvider, useAuth } from "@/hooks/useAuth"
import { Layout } from "@/components/layout/Layout"
import { Login } from "@/pages/Login"
import { Dashboard } from "@/pages/Dashboard"
import { Surveys } from "@/pages/Surveys"
import { Participate } from "@/pages/Participate"
import { CreateSurvey } from "@/pages/CreateSurvey"
import { SurveyPreview } from "@/pages/SurveyPreview"
import { TakeSurvey } from "@/pages/TakeSurvey"
import { SurveyResponses } from "@/pages/SurveyResponses"
import { SurveyTemplates } from "@/pages/SurveyTemplates"
import { Insights } from "@/pages/Insights"
import { Settings } from "@/pages/Settings"
import { Organization } from "@/pages/Organization"
import { HelpCenter } from "@/pages/HelpCenter"
import { PerformanceReviews } from "@/pages/PerformanceReviews"
import { PerformanceReviewDetail } from "@/pages/PerformanceReviewDetail"
import { PerformanceReviewTemplates } from "@/pages/PerformanceReviewTemplates"
import { PerformanceReviewSchedules } from "@/pages/PerformanceReviewSchedules"
import SiteAdminLogin from "@/pages/SiteAdminLogin"
import { SiteAdminDashboard } from "@/pages/SiteAdminDashboard"
import { SiteAdminTenants } from "@/pages/SiteAdminTenants"
import { SiteAdminTickets } from "@/pages/SiteAdminTickets"
import { SiteAdminSettings } from "@/pages/SiteAdminSettings"
import { SiteAdminSurveyTemplates } from "@/pages/SiteAdminSurveyTemplates"
import { SiteAdminSurveyTemplateDetail } from "@/pages/SiteAdminSurveyTemplateDetail"
import { SiteAdminLayout } from "@/components/SiteAdminLayout"

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return <div>Loading...</div>
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <Layout>{children}</Layout>
}

function SiteAdminProtectedRoute({ children }: { children: ReactNode }) {
  const siteAdminToken = localStorage.getItem('siteAdminAccessToken');

  if (!siteAdminToken) {
    return <Navigate to="/site-admin/login" replace />
  }

  return <SiteAdminLayout>{children}</SiteAdminLayout>
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/participate"
        element={
          <ProtectedRoute>
            <Participate />
          </ProtectedRoute>
        }
      />
      <Route
        path="/surveys"
        element={
          <ProtectedRoute>
            <Surveys />
          </ProtectedRoute>
        }
      />
      <Route
        path="/surveys/create"
        element={
          <ProtectedRoute>
            <CreateSurvey />
          </ProtectedRoute>
        }
      />
      <Route
        path="/surveys/:id/preview"
        element={
          <ProtectedRoute>
            <SurveyPreview />
          </ProtectedRoute>
        }
      />
      <Route
        path="/surveys/:id/take"
        element={
          <ProtectedRoute>
            <TakeSurvey />
          </ProtectedRoute>
        }
      />
      <Route
        path="/surveys/:id/responses"
        element={
          <ProtectedRoute>
            <SurveyResponses />
          </ProtectedRoute>
        }
      />
      <Route
        path="/surveys/:id/edit"
        element={
          <ProtectedRoute>
            <CreateSurvey />
          </ProtectedRoute>
        }
      />
      <Route
        path="/survey-templates"
        element={
          <ProtectedRoute>
            <SurveyTemplates />
          </ProtectedRoute>
        }
      />
      <Route
        path="/insights"
        element={
          <ProtectedRoute>
            <Insights />
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <Settings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/organization"
        element={
          <ProtectedRoute>
            <Organization />
          </ProtectedRoute>
        }
      />
      <Route
        path="/help"
        element={
          <ProtectedRoute>
            <HelpCenter />
          </ProtectedRoute>
        }
      />
      <Route
        path="/performance-reviews"
        element={
          <ProtectedRoute>
            <PerformanceReviews />
          </ProtectedRoute>
        }
      />
      <Route
        path="/performance-reviews/:id"
        element={
          <ProtectedRoute>
            <PerformanceReviewDetail />
          </ProtectedRoute>
        }
      />
      <Route
        path="/performance-reviews/templates/:id"
        element={
          <ProtectedRoute>
            <PerformanceReviewTemplates />
          </ProtectedRoute>
        }
      />
      <Route
        path="/performance-reviews/schedules/:id"
        element={
          <ProtectedRoute>
            <PerformanceReviewSchedules />
          </ProtectedRoute>
        }
      />
      {/* Site Admin Routes */}
      <Route path="/site-admin" element={<Navigate to="/site-admin/login" replace />} />
      <Route path="/site-admin/login" element={<SiteAdminLogin />} />
      <Route
        path="/site-admin/dashboard"
        element={
          <SiteAdminProtectedRoute>
            <SiteAdminDashboard />
          </SiteAdminProtectedRoute>
        }
      />
      <Route
        path="/site-admin/tenants"
        element={
          <SiteAdminProtectedRoute>
            <SiteAdminTenants />
          </SiteAdminProtectedRoute>
        }
      />
      <Route
        path="/site-admin/survey-templates"
        element={
          <SiteAdminProtectedRoute>
            <SiteAdminSurveyTemplates />
          </SiteAdminProtectedRoute>
        }
      />
      <Route
        path="/site-admin/survey-templates/:id"
        element={
          <SiteAdminProtectedRoute>
            <SiteAdminSurveyTemplateDetail />
          </SiteAdminProtectedRoute>
        }
      />
      <Route
        path="/site-admin/tickets"
        element={
          <SiteAdminProtectedRoute>
            <SiteAdminTickets />
          </SiteAdminProtectedRoute>
        }
      />
      <Route
        path="/site-admin/settings"
        element={
          <SiteAdminProtectedRoute>
            <SiteAdminSettings />
          </SiteAdminProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="light">
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
            <Toaster />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}

export default App
