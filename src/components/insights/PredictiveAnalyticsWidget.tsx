import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Target, TrendingUp, AlertTriangle, CheckCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { apiService } from "@/services/api";
import { Badge } from "@/components/ui/badge";

export function PredictiveAnalyticsWidget() {
  const { data: insights, isLoading } = useQuery({
    queryKey: ["insights"],
    queryFn: () => apiService.getInsights(),
  });

  // Mock predictive analytics data
  const predictions = [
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
  ];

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
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="text-xl font-bold text-slate-900">16</div>
            <div className="text-xs text-slate-500 mt-1">At Risk</div>
          </div>
          <div className="text-center p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="text-xl font-bold text-green-600">84%</div>
            <div className="text-xs text-slate-500 mt-1">Retention</div>
          </div>
          <div className="text-center p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="text-xl font-bold text-blue-600">+5%</div>
            <div className="text-xs text-slate-500 mt-1">Growth</div>
          </div>
        </div>

        {/* Predictions List */}
        <div className="space-y-3">
          <h4 className="font-medium text-slate-900">Risk Predictions</h4>
          {predictions.map((prediction, index) => (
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
          ))}
        </div>

        {/* Insights */}
        <div className="pt-4 border-t">
          <h4 className="font-medium text-slate-900 mb-2">Key Insights</h4>
          <ul className="text-sm text-slate-600 space-y-1 list-disc list-inside">
            <li>Support team shows increasing risk indicators</li>
            <li>Engineering retention forecast is positive</li>
            <li>Sales engagement stabilizing after Q4 initiatives</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}

