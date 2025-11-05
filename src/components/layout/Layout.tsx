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
  BarChart3,
  Lightbulb,
  Settings,
  Building2,
  Plus,
  MessageSquare,
} from "lucide-react"
import { UserRole } from "@/types"

interface LayoutProps {
  children: ReactNode
}

// Navigation items that are visible to all users
const allUsersNavigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Participate", href: "/participate", icon: MessageSquare },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
  { name: "AI Insights", href: "/insights", icon: Lightbulb },
  { name: "Organization", href: "/organization", icon: Building2 },
  { name: "Settings", href: "/settings", icon: Settings },
]

// Navigation items only for admin/HR/CEO roles
const adminOnlyNavigation = [
  { name: "Surveys", href: "/surveys", icon: FileText },
]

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

  // Determine if user has admin/HR/CEO access
  const isAdminOrHR = user?.role === UserRole.ADMIN || user?.role === UserRole.HR || user?.role === UserRole.CEO

  // Build navigation based on user role
  const navigation = [
    ...allUsersNavigation,
    // Insert Surveys before Settings for admin/HR/CEO
    ...(isAdminOrHR ? adminOnlyNavigation : []),
  ].sort((a, b) => {
    // Sort to put Surveys after Analytics but before Organization
    const order: Record<string, number> = {
      Dashboard: 1,
      Participate: 2,
      Surveys: 3,
      Analytics: 4,
      "AI Insights": 5,
      Organization: 6,
      Settings: 7,
    }
    return (order[a.name] || 99) - (order[b.name] || 99)
  })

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
                const previousGroup = index > 0 ? (index === 4 ? 'settings' : 'main') : 'main'
                const currentGroup = item.name === 'Settings' ? 'settings' : 'main'
                const needsSeparator = index > 0 && currentGroup !== previousGroup
                const isSettings = item.name === 'Settings'

                return (
                  <div key={item.name}>
                    {/* Visual separator for Settings */}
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
                    
                    {/* Visual separator and Create Survey Button - right after Settings (only for admin/HR/CEO) */}
                    {isSettings && isAdminOrHR && (
                      <>
                        <div className="my-2 mx-2">
                          <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent"></div>
                        </div>
                        <div className="mt-3">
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

