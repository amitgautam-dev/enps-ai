import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Target, TrendingUp, AlertTriangle, CheckCircle, Sparkles } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiService } from "@/services/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAIAccess } from "@/hooks/useAIAccess";
import { toast } from "sonner";

export function PredictiveAnalyticsWidget() {
  const queryClient = useQueryClient();
  const { hasAccess } = useAIAccess("predictive-analytics");
  
  const { data: analyticsData, isLoading } = useQuery({
    queryKey: ["predictive-analytics"],
    queryFn: () => apiService.getPredictiveAnalytics(),
  });

  const generateMutation = useMutation({
    mutationFn: () => apiService.generatePredictiveAnalytics(),
    onSuccess: (data) => {
      toast.success(data.message || "Predictive analytics generated successfully");
      // Refetch analytics data after generation
      queryClient.invalidateQueries({ queryKey: ["predictive-analytics"] });
    },
    onError: (error: any) => {
      toast.error(error?.message || "Failed to generate predictive analytics");
    },
  });

  // Use real data or fallback to defaults
  const data = analyticsData || {
    atRisk: 0,
    retentionRate: 100,
    growth: 0,
    predictions: [],
    insights: [],
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'High':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'Medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'Low':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  const getRiskIcon = (level: string) => {
    switch (level) {
      case 'High':
        return <AlertTriangle className="w-4 h-4 text-red-600" />;
      case 'Medium':
        return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
      case 'Low':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-green-600" />
            Predictive Analytics
          </CardTitle>
          <CardDescription>AI-powered predictions and forecasts</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="w-5 h-5 text-green-600" />
          Predictive Analytics
        </CardTitle>
        <CardDescription>AI-powered predictions and forecasts</CardDescription>
        {hasAccess && (
          <div className="mt-4">
            <Button
              size="sm"
              onClick={() => generateMutation.mutate()}
              disabled={generateMutation.isPending}
              className="flex items-center gap-2 bg-gradient-to-r from-purple-100 to-purple-200 hover:from-purple-200 hover:to-purple-300 text-purple-900 border-purple-300"
            >
              <Sparkles className="w-4 h-4" />
              {generateMutation.isPending ? "Generating..." : "Generate"}
            </Button>
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="text-xl font-bold text-slate-900">{data.atRisk}</div>
            <div className="text-xs text-slate-500 mt-1">At Risk</div>
          </div>
          <div className="text-center p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="text-xl font-bold text-green-600">{data.retentionRate}%</div>
            <div className="text-xs text-slate-500 mt-1">Retention</div>
          </div>
          <div className="text-center p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className={`text-xl font-bold ${data.growth >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
              {data.growth >= 0 ? '+' : ''}{data.growth}%
            </div>
            <div className="text-xs text-slate-500 mt-1">Growth</div>
          </div>
        </div>

        {/* Predictions List */}
        <div className="space-y-3">
          <h4 className="font-medium text-slate-900">Risk Predictions</h4>
          {data.predictions && data.predictions.length > 0 ? (
            data.predictions.map((prediction, index) => (
            <div key={index} className="p-4 bg-slate-50 rounded-lg border border-slate-200">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  {getRiskIcon(prediction.riskLevel)}
                  <div>
                    <div className="font-medium text-slate-900">{prediction.department}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {prediction.employeesAtRisk} employees at risk
                    </div>
                  </div>
                </div>
                <Badge className={`${getRiskColor(prediction.riskLevel)} border`}>
                  {prediction.riskLevel}
                </Badge>
              </div>
              <div className="mt-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-slate-600">Risk Probability</span>
                  <span className="text-xs font-medium text-slate-900">{prediction.probability}%</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      prediction.riskLevel === 'High' ? 'bg-red-500' :
                      prediction.riskLevel === 'Medium' ? 'bg-yellow-500' :
                      'bg-green-500'
                    }`}
                    style={{ width: `${prediction.probability}%` }}
                  />
                </div>
              </div>
              {prediction.trend === 'increasing' && (
                <div className="flex items-center gap-1 mt-2 text-xs text-red-600">
                  <TrendingUp className="w-3 h-3" />
                  <span>Trending upward</span>
                </div>
              )}
            </div>
          ))
          ) : (
            <div className="text-sm text-slate-500 text-center py-4">
              No risk predictions available yet
            </div>
          )}
        </div>

        {/* Insights */}
        {data.insights && data.insights.length > 0 && (
          <div className="pt-4 border-t">
            <h4 className="font-medium text-slate-900 mb-2">Key Insights</h4>
            <ul className="text-sm text-slate-600 space-y-1 list-disc list-inside">
              {data.insights.map((insight, index) => (
                <li key={index}>{insight}</li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

