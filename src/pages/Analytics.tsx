import { useQuery } from "@tanstack/react-query"
import { apiService } from "@/services/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ENPSTrendChart } from "@/components/charts/ENPSTrendChart"
import { DepartmentBreakdown } from "@/components/charts/DepartmentBreakdown"

export function Analytics() {
  const { data: metrics, isLoading } = useQuery({
    queryKey: ["dashboard-metrics"],
    queryFn: () => apiService.getDashboardMetrics(),
  })

  if (isLoading) {
    return <div>Loading...</div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
        <p className="text-muted-foreground">
          Detailed analytics and insights into employee engagement
        </p>
      </div>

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
      </div>
    </div>
  )
}

