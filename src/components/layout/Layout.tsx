import { useState } from "react"
import type { ReactNode } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { useAuth } from "@/hooks/useAuth"
import { apiService } from "@/services/api"
import { Topbar } from "./Topbar"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"
import { VortexoCoachProvider, useVortexoCoach } from "@/contexts/VortexoCoachContext"
import { VortexoCoach } from "@/components/VortexoCoach"
import {
  LayoutDashboard,
  FileText,
  Lightbulb,
  Settings,
  Building2,
  Plus,
  MessageSquare,
  ClipboardCheck,
} from "lucide-react"
import { UserRole } from "@/types"

interface LayoutProps {
  children: ReactNode
}

function LayoutContent({ children }: LayoutProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { isOpen, toggle } = useVortexoCoach()

  // Fetch organization data
  const { data: organization } = useQuery({
    queryKey: ["organization"],
    queryFn: () => apiService.getOrganization(),
    enabled: isAuthenticated,
  })

  // Helper functions to check access rights
  const canAccessDashboard = () => {
    if (!user) return false
    return (
      user.role === UserRole.CEO ||
      user.role === UserRole.ADMIN ||
      user.role === UserRole.HR ||
      user.isDepartmentManager ||
      user.isTeamManager
    )
  }

  const canAccessAIInsights = () => {
    if (!user) return false
    return (
      user.role === UserRole.CEO ||
      user.role === UserRole.ADMIN ||
      user.role === UserRole.HR
    )
  }

  const canAccessParticipate = () => {
    // Everyone can access Participate
    return !!user
  }

  const canAccessSurveys = () => {
    if (!user) return false
    return (
      user.role === UserRole.CEO ||
      user.role === UserRole.ADMIN ||
      user.role === UserRole.HR ||
      user.isDepartmentManager ||
      user.isTeamManager
    )
  }

  const canAccessOrganization = () => {
    if (!user) return false
    return user.role === UserRole.CEO || user.role === UserRole.ADMIN || user.role === UserRole.HR
  }

  const canAccessSettings = () => {
    if (!user) return false
    return user.role === UserRole.CEO || user.role === UserRole.ADMIN
  }

  const canAccessPerformanceReviews = () => {
    // All users can access performance reviews
    return !!user
  }

  // Determine if user can create surveys (CEO/Admin/HR/Department Manager/Team Manager)
  const canCreateSurvey = () => {
    if (!user) return false
    return (
      user.role === UserRole.CEO ||
      user.role === UserRole.ADMIN ||
      user.role === UserRole.HR ||
      user.isDepartmentManager ||
      user.isTeamManager
    )
  }

  // Build navigation based on user role with specific grouping
  // Order: Dashboard, AI Insights, --, Participate, --, Surveys (if allowed), Performance Reviews, --, Organization, Settings
  const navigation = [
    ...(canAccessDashboard() ? [{ name: "Dashboard", href: "/", icon: LayoutDashboard, group: 1 }] : []),
    ...(canAccessAIInsights() ? [{ name: "AI Insights", href: "/insights", icon: Lightbulb, group: 1 }] : []),
    ...(canAccessParticipate() ? [{ name: "Participate", href: "/participate", icon: MessageSquare, group: 2 }] : []),
    ...(canAccessSurveys() ? [{ name: "Surveys", href: "/surveys", icon: FileText, group: 3 }] : []),
    ...(canAccessPerformanceReviews() ? [{ name: "Performance Reviews", href: "/performance-reviews", icon: ClipboardCheck, group: 3 }] : []),
    ...(canAccessOrganization() ? [{ name: "Organization", href: "/organization", icon: Building2, group: 4 }] : []),
    ...(canAccessSettings() ? [{ name: "Settings", href: "/settings", icon: Settings, group: 4 }] : []),
  ]

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 to-blue-50">
      <Topbar onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
      <VortexoCoach isOpen={isOpen} onToggle={toggle} />
      <div className="flex pt-16">
        {/* Sidebar */}
        <aside className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-slate-200 bg-white/80 backdrop-blur-sm md:pt-16 transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}>
          <div className="flex h-full flex-col">
            {/* Organization/Logo Bar */}
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-0.5">
                  Organization
                </span>
                <span className="text-sm font-semibold text-slate-900 truncate">
                  {organization?.name || "eNPS AI"}
                </span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden h-8 w-8 flex-shrink-0 ml-2"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <nav className="flex-1 space-y-1 px-4 py-4 overflow-y-auto">
              {navigation.map((item, index) => {
                const Icon = item.icon
                const isActive = location.pathname === item.href
                const previousGroup = index > 0 ? navigation[index - 1].group : null
                const currentGroup = item.group
                const needsSeparator = previousGroup !== null && currentGroup !== previousGroup
                const isLastItem = index === navigation.length - 1

                return (
                  <div key={item.name}>
                    {/* Visual separator between groups */}
                    {needsSeparator && (
                      <div className="my-1.5 mx-2">
                        <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent"></div>
                      </div>
                    )}
                    <Link
                      to={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-3 px-3 py-1.5 rounded-lg transition-all ${
                        isActive
                          ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg'
                          : 'hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="font-medium">{item.name}</span>
                    </Link>
                    
                    {/* Visual separator and Create Survey Button - after last menu item (for CEO/Admin/HR/Department Manager/Team Manager) */}
                    {isLastItem && canCreateSurvey() && (
                      <>
                        <div className="my-2 mx-2">
                          <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent"></div>
                        </div>
                        <div className="mt-12">
                          <Button 
                            className="w-full justify-start bg-gradient-to-r from-blue-50 to-indigo-100 hover:from-blue-100 hover:to-indigo-200 text-blue-800 border border-blue-200 shadow-md hover:shadow-lg transition-all duration-200 font-medium"
                            onClick={() => {
                              navigate('/surveys/create');
                              setSidebarOpen(false);
                            }}
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Create Survey
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                )
              })}
            </nav>
          </div>
        </aside>

        {/* Mobile overlay */}
        {sidebarOpen && (
          <div 
            className="fixed inset-0 z-30 bg-black/50 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main content */}
        <main className="flex-1 overflow-auto transition-all duration-300 md:ml-64">
          <div className="p-4 lg:p-6">{children}</div>
        </main>
      </div>
    </div>
  )
}

export function Layout({ children }: LayoutProps) {
  return (
    <VortexoCoachProvider>
      <LayoutContent>{children}</LayoutContent>
    </VortexoCoachProvider>
  )
}

