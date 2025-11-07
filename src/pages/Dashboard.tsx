import { useQuery } from "@tanstack/react-query"
import { apiService } from "@/services/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, TrendingDown, Users, FileText, Calendar, Eye, User, AlertTriangle } from "lucide-react"
import { ENPSTrendChart } from "@/components/charts/ENPSTrendChart"
import { DepartmentBreakdown } from "@/components/charts/DepartmentBreakdown"
import { LocationBreakdown } from "@/components/charts/LocationBreakdown"
import { TeamBreakdown } from "@/components/charts/TeamBreakdown"
import { SurveyStatus } from "@/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Link } from "react-router-dom"
import { format, isToday, isTomorrow } from "date-fns"

export function Dashboard() {
  const { data: metrics, isLoading: metricsLoading } = useQuery({
    queryKey: ["dashboard-metrics"],
    queryFn: () => apiService.getDashboardMetrics(),
  })

  const { data: surveys, isLoading: surveysLoading } = useQuery({
    queryKey: ["surveys"],
    queryFn: () => apiService.getSurveys(),
  })

  // Fetch all surveys for Active Surveys widget (irrespective of creator)
  const { data: allSurveys } = useQuery({
    queryKey: ["surveys", "all"],
    queryFn: () => apiService.getSurveys(true),
  })

  const isLoading = metricsLoading || surveysLoading

  // Filter active surveys from all surveys (irrespective of creator)
  // Sort by end date in ascending order (earliest end dates first)
  const activeSurveys = (allSurveys?.filter((survey) => survey.status === SurveyStatus.ACTIVE) ?? [])
    .sort((a, b) => {
      // If no end date, put at the end
      if (!a.endDate && !b.endDate) return 0
      if (!a.endDate) return 1
      if (!b.endDate) return -1
      
      const dateA = new Date(a.endDate).getTime()
      const dateB = new Date(b.endDate).getTime()
      return dateA - dateB // Ascending order
    })

  // Helper function to check if survey is ending today or tomorrow
  const isEndingSoon = (endDate: string | undefined) => {
    if (!endDate) return false
    const end = new Date(endDate)
    if (isNaN(end.getTime())) return false
    return isToday(end) || isTomorrow(end)
  }

  if (isLoading) {
    return <div>Loading...</div>
  }

  const trendColor = metrics?.trend === "up" ? "text-green-600" : "text-red-600"

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your organization's employee engagement metrics
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current eNPS</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics?.currentENPS ?? 0}</div>
            <div className={`flex items-center text-xs ${trendColor}`}>
              {metrics?.trend === "up" ? "+" : "-"}
              {Math.abs((metrics?.currentENPS ?? 0) - (metrics?.previousENPS ?? 0))} from last
              period
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Response Rate</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics?.responseRate ?? 0}%</div>
            <p className="text-xs text-muted-foreground">
              {metrics?.totalResponses ?? 0} total responses
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Surveys</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics?.activeSurveys ?? 0}</div>
            <p className="text-xs text-muted-foreground">Currently running</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">At Risk Employees</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics?.atRiskEmployees ?? 0}</div>
            <p className="text-xs text-muted-foreground">Require attention</p>
          </CardContent>
        </Card>
      </div>

      {/* Active Surveys */}
      <Card>
        <CardHeader>
          <CardTitle>Active Surveys</CardTitle>
          <CardDescription>
            Currently running surveys for your organization
          </CardDescription>
        </CardHeader>
        <CardContent>
          {activeSurveys.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="mx-auto h-12 w-12 mb-4 opacity-50" />
              <p>No active surveys at this time</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeSurveys.map((survey) => {
                const endingSoon = isEndingSoon(survey.endDate)
                return (
                <Card 
                  key={survey.id} 
                  className="border-l-4 border-l-green-500"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg mb-2">{survey.title}</CardTitle>
                        {survey.description && (
                          <CardDescription className="mb-3">{survey.description}</CardDescription>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge className="bg-green-100 text-green-800">
                            Active
                          </Badge>
                          {survey.createdByName && (
                            <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                              <User className="w-3 h-3 mr-1" />
                              {survey.createdByName}
                            </Badge>
                          )}
                          {survey.scheduledAt && !isNaN(new Date(survey.scheduledAt).getTime()) && (
                            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                              <Calendar className="w-3 h-3 mr-1" />
                              {format(new Date(survey.scheduledAt), "MMM d, yyyy")}
                            </Badge>
                          )}
                          {survey.endDate && !isNaN(new Date(survey.endDate).getTime()) && (
                            <Badge variant="outline" className={endingSoon ? "bg-red-50 text-red-700 border-red-200" : "bg-gray-50 text-gray-700 border-gray-200"}>
                              Ends: {format(new Date(survey.endDate), "MMM d, yyyy")}
                            </Badge>
                          )}
                          {endingSoon && (
                            <Badge className="bg-red-100 text-red-800 border-red-300 uppercase animate-glow-pulse">
                              <AlertTriangle className="w-3 h-3 mr-1" />
                              Due Soon
                            </Badge>
                          )}
                        </div>
                        {/* Section Titles Row */}
                        {survey.sections && survey.sections.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 mt-2">
                            {survey.sections.map((section: any) => (
                              <Badge
                                key={section.id || section.title}
                                variant="outline"
                                className="bg-slate-50 text-slate-600 border-slate-200 text-xs font-normal uppercase"
                              >
                                {section.title}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="text-sm text-muted-foreground">
                        Started: {
                          survey.startedOn && !isNaN(new Date(survey.startedOn).getTime())
                            ? format(new Date(survey.startedOn), "MMM d, yyyy")
                            : "N/A"
                        }
                      </div>
                      <Button variant="outline" size="sm" asChild>
                        <Link to={`/surveys/${survey.id}/preview`}>
                          <Eye className="mr-2 h-4 w-4" />
                          View Survey
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>eNPS Trend</CardTitle>
            <CardDescription>Employee Net Promoter Score over time</CardDescription>
          </CardHeader>
          <CardContent>
            <ENPSTrendChart />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Department Breakdown</CardTitle>
            <CardDescription>eNPS scores by department</CardDescription>
          </CardHeader>
          <CardContent>
            <DepartmentBreakdown data={metrics?.departmentBreakdown ?? []} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Location Breakdown</CardTitle>
            <CardDescription>eNPS scores by location</CardDescription>
          </CardHeader>
          <CardContent>
            <LocationBreakdown data={metrics?.locationBreakdown ?? []} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Team Breakdown</CardTitle>
            <CardDescription>eNPS scores by team</CardDescription>
          </CardHeader>
          <CardContent>
            <TeamBreakdown data={metrics?.teamBreakdown ?? []} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

