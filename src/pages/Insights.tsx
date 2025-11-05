import { useQuery } from "@tanstack/react-query"
import { apiService } from "@/services/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle, Info, CheckCircle } from "lucide-react"
import { InsightType } from "@/types"
import { SentimentAnalysisWidget } from "@/components/insights/SentimentAnalysisWidget"
import { PredictiveAnalyticsWidget } from "@/components/insights/PredictiveAnalyticsWidget"
import { AIConsumptionWidget } from "@/components/insights/AIConsumptionWidget"

export function Insights() {
  const { data: insights, isLoading } = useQuery({
    queryKey: ["insights"],
    queryFn: () => apiService.getInsights(),
  })

  if (isLoading) {
    return <div>Loading...</div>
  }

  const getSeverityIcon = (severity: "low" | "medium" | "high") => {
    switch (severity) {
      case "high":
        return <AlertTriangle className="h-5 w-5 text-red-600" />
      case "medium":
        return <Info className="h-5 w-5 text-yellow-600" />
      case "low":
        return <CheckCircle className="h-5 w-5 text-green-600" />
    }
  }

  const getTypeLabel = (type: InsightType) => {
    switch (type) {
      case InsightType.ATTRITION_RISK:
        return "Attrition Risk"
      case InsightType.ENGAGEMENT_DROP:
        return "Engagement Drop"
      case InsightType.CULTURE_ISSUE:
        return "Culture Issue"
      case InsightType.DEPARTMENT_TREND:
        return "Department Trend"
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">AI Insights</h1>
        <p className="text-muted-foreground">
          AI-driven insights and recommendations for improving employee engagement
        </p>
      </div>

      {/* AI Analytics Widgets */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <SentimentAnalysisWidget />
        <PredictiveAnalyticsWidget />
        <AIConsumptionWidget />
      </div>

      {/* AI-Generated Insights */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 mb-4">AI-Generated Insights</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {insights?.map((insight) => (
          <Card key={insight.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <CardTitle className="text-lg">{insight.title}</CardTitle>
                {getSeverityIcon(insight.severity)}
              </div>
              <CardDescription>{getTypeLabel(insight.type)}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">{insight.description}</p>
              {insight.recommendations.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-2">Recommendations:</h4>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                    {insight.recommendations.map((rec, idx) => (
                      <li key={idx}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
          ))}
        </div>

        {insights?.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground">
                No insights available yet. Insights will appear as you collect survey responses.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

