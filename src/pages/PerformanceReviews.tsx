import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { apiService } from "@/services/api"
import { useAuth } from "@/hooks/useAuth"
import { UserRole, PerformanceReviewStatus } from "@/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, FileText, Calendar, BarChart3, Clock, CheckCircle2, AlertCircle } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"
import { format } from "date-fns"
import { toast } from "sonner"

export function PerformanceReviews() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("dashboard")

  const canManageTemplates = user?.role === UserRole.ADMIN || user?.role === UserRole.HR
  const canManageSchedules = user?.role === UserRole.ADMIN || user?.role === UserRole.HR

  // Fetch dashboard data
  const { data: dashboardData, isLoading: dashboardLoading, error: dashboardError } = useQuery({
    queryKey: ["performance-reviews-dashboard", user?.role],
    queryFn: () => apiService.getPerformanceReviewDashboard(user?.role || ""),
    enabled: !!user?.role && activeTab === "dashboard",
  })

  // Fetch all reviews
  const { data: reviews, isLoading: reviewsLoading } = useQuery({
    queryKey: ["performance-reviews"],
    queryFn: () => apiService.getPerformanceReviews(),
    enabled: activeTab === "reviews",
  })

  // Fetch templates
  const { data: templates, isLoading: templatesLoading } = useQuery({
    queryKey: ["performance-review-templates"],
    queryFn: () => apiService.getPerformanceReviewTemplates(),
    enabled: activeTab === "templates" && canManageTemplates,
  })

  // Fetch schedules
  const { data: schedules, isLoading: schedulesLoading } = useQuery({
    queryKey: ["performance-review-schedules"],
    queryFn: () => apiService.getPerformanceReviewSchedules(),
    enabled: activeTab === "schedules" && canManageSchedules,
  })

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
      pending: { label: "Pending", variant: "outline" },
      employee_pending: { label: "Employee Review", variant: "secondary" },
      employee_submitted: { label: "Manager Review", variant: "secondary" },
      manager_pending: { label: "Manager Review", variant: "secondary" },
      manager_submitted: { label: "HR Review", variant: "secondary" },
      hr_pending: { label: "HR Review", variant: "secondary" },
      hr_submitted: { label: "CEO Review", variant: "secondary" },
      ceo_pending: { label: "CEO Review", variant: "secondary" },
      completed: { label: "Completed", variant: "default" },
      cancelled: { label: "Cancelled", variant: "destructive" },
    }

    const config = statusConfig[status] || { label: status, variant: "outline" }
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Performance Reviews</h1>
          <p className="text-muted-foreground mt-1">
            Manage and track employee performance reviews
          </p>
        </div>
        <div className="flex gap-2">
          {canManageSchedules && (
            <Button onClick={() => navigate("/performance-reviews/schedules/new")}>
              <Plus className="mr-2 h-4 w-4" />
              New Schedule
            </Button>
          )}
          {canManageTemplates && (
            <Button variant="outline" onClick={() => navigate("/performance-reviews/templates/new")}>
              <Plus className="mr-2 h-4 w-4" />
              New Template
            </Button>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="reviews">My Reviews</TabsTrigger>
          {canManageTemplates && <TabsTrigger value="templates">Templates</TabsTrigger>}
          {canManageSchedules && <TabsTrigger value="schedules">Schedules</TabsTrigger>}
        </TabsList>

        <TabsContent value="dashboard" className="space-y-4">
          {dashboardLoading ? (
            <div className="text-center py-8">Loading dashboard...</div>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Pending Reviews</CardTitle>
                    <Clock className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {dashboardData?.pendingReviews?.length ?? dashboardData?.stats?.pending ?? 0}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Completed Reviews</CardTitle>
                    <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {dashboardData?.completedReviews?.length ?? dashboardData?.stats?.completed ?? 0}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Reviews</CardTitle>
                    <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {dashboardData?.stats?.total
                        ?? dashboardData?.allReviews?.length
                        ?? ((dashboardData?.pendingReviews?.length ?? 0) + (dashboardData?.completedReviews?.length ?? 0))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Reviews</CardTitle>
                  <CardDescription>Your recent performance review activities</CardDescription>
                </CardHeader>
                <CardContent>
                  {((dashboardData?.pendingReviews && dashboardData.pendingReviews.length > 0) || (dashboardData?.allReviews && dashboardData.allReviews.length > 0)) ? (
                    <div className="space-y-4">
                      {(dashboardData.pendingReviews || dashboardData.allReviews || []).slice(0, 5).map((review: any) => (
                        <div
                          key={review.id}
                          className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent cursor-pointer"
                          onClick={() => navigate(`/performance-reviews/${review.id}`)}
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold">{review.template_name || "Review"}</h3>
                              {getStatusBadge(review.status)}
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">
                              Period: {format(new Date(review.review_period_start), "MMM d, yyyy")} -{" "}
                              {format(new Date(review.review_period_end), "MMM d, yyyy")}
                            </p>
                            {review.employee_name && (
                              <p className="text-sm text-muted-foreground">
                                Employee: {review.employee_name}
                              </p>
                            )}
                          </div>
                          <Button variant="ghost" size="sm">
                            View
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      No pending reviews
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="reviews" className="space-y-4">
          {reviewsLoading ? (
            <div className="text-center py-8">Loading reviews...</div>
          ) : (
            <div className="grid gap-4">
              {reviews && reviews.length > 0 ? (
                reviews.map((review) => (
                  <Card key={review.id} className="hover:shadow-md transition-shadow">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-lg">{review.template_name || "Performance Review"}</CardTitle>
                          <CardDescription className="mt-1">
                            {format(new Date(review.review_period_start), "MMM d, yyyy")} -{" "}
                            {format(new Date(review.review_period_end), "MMM d, yyyy")}
                          </CardDescription>
                        </div>
                        {getStatusBadge(review.status)}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div className="text-sm text-muted-foreground">
                          {review.employee_name && <p>Employee: {review.employee_name}</p>}
                          <p>Created: {format(new Date(review.created_at), "MMM d, yyyy")}</p>
                        </div>
                        <Button
                          variant="outline"
                          onClick={() => navigate(`/performance-reviews/${review.id}`)}
                        >
                          {review.status === PerformanceReviewStatus.COMPLETED ? "View" : "Continue"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card>
                  <CardContent className="text-center py-8 text-muted-foreground">
                    No reviews found
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>

        {canManageTemplates && (
          <TabsContent value="templates" className="space-y-4">
            {templatesLoading ? (
              <div className="text-center py-8">Loading templates...</div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {templates && templates.length > 0 ? (
                  templates.map((template) => (
                    <Card key={template.id} className="hover:shadow-md transition-shadow">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">{template.name}</CardTitle>
                          {template.is_active ? (
                            <Badge variant="default">Active</Badge>
                          ) : (
                            <Badge variant="secondary">Inactive</Badge>
                          )}
                        </div>
                        {template.description && (
                          <CardDescription>{template.description}</CardDescription>
                        )}
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between">
                          <div className="text-sm text-muted-foreground">
                            {template.kras?.length || 0} KRAs
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => navigate(`/performance-reviews/templates/${template.id}`)}
                            >
                              <FileText className="mr-2 h-4 w-4" />
                              View
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <Card className="col-span-full">
                    <CardContent className="text-center py-8 text-muted-foreground">
                      No templates found. Create your first template to get started.
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>
        )}

        {canManageSchedules && (
          <TabsContent value="schedules" className="space-y-4">
            {schedulesLoading ? (
              <div className="text-center py-8">Loading schedules...</div>
            ) : (
              <div className="space-y-4">
                {schedules && schedules.length > 0 ? (
                  schedules.map((schedule) => (
                    <Card key={schedule.id} className="hover:shadow-md transition-shadow">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div>
                            <CardTitle className="text-lg">
                              {schedule.employee_name || "Employee"}
                            </CardTitle>
                            <CardDescription className="mt-1">
                              {schedule.template_name} • {schedule.frequency}
                            </CardDescription>
                          </div>
                          {schedule.is_active ? (
                            <Badge variant="default">Active</Badge>
                          ) : (
                            <Badge variant="secondary">Inactive</Badge>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between">
                          <div className="text-sm text-muted-foreground">
                            <p>Start: {format(new Date(schedule.start_date), "MMM d, yyyy")}</p>
                            {schedule.end_date && (
                              <p>End: {format(new Date(schedule.end_date), "MMM d, yyyy")}</p>
                            )}
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/performance-reviews/schedules/${schedule.id}`)}
                          >
                            <Calendar className="mr-2 h-4 w-4" />
                            View
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <Card>
                    <CardContent className="text-center py-8 text-muted-foreground">
                      No schedules found. Create a schedule to set up recurring reviews.
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
