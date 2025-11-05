import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Brain, MessageSquare, BarChart3, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { apiService } from "@/services/api";

export function AIConsumptionWidget() {
  const { data: aiTokenUsage, isLoading } = useQuery({
    queryKey: ["ai-token-usage"],
    queryFn: () => apiService.getAITokenUsage(),
  });

  // Categorize AI activities
  const categories = [
    {
      name: 'Sentiment Analysis',
      icon: MessageSquare,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      stats: aiTokenUsage?.by_activity?.sentiment_analysis || { requests: 0, tokens: 0, cost: 0 },
    },
    {
      name: 'AI Insights',
      icon: BarChart3,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
      stats: aiTokenUsage?.by_activity?.ai_insights || { requests: 0, tokens: 0, cost: 0 },
    },
    {
      name: 'Predictive Analytics',
      icon: Target,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
      stats: aiTokenUsage?.by_activity?.predictive_analytics || { requests: 0, tokens: 0, cost: 0 },
    },
  ].filter(cat => cat.stats.requests > 0);

  if (isLoading) {
    return (
      <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-purple-600" />
            AI Consumption
          </CardTitle>
          <CardDescription>AI token consumption and costs</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!aiTokenUsage) {
    return (
      <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-purple-600" />
            AI Consumption
          </CardTitle>
          <CardDescription>AI token consumption and costs</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-slate-500">
            No AI usage data available
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-purple-600" />
          AI Consumption
        </CardTitle>
        <CardDescription>AI token consumption and costs</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Overall Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="text-center p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="text-2xl font-bold text-blue-600">{aiTokenUsage.total_requests.toLocaleString()}</div>
            <p className="text-xs text-slate-500 mt-1">Total Requests</p>
          </div>
          <div className="text-center p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="text-2xl font-bold text-green-600">{aiTokenUsage.total_tokens.toLocaleString()}</div>
            <p className="text-xs text-slate-500 mt-1">Tokens Consumed</p>
          </div>
        </div>

        {/* Cost Display */}
        <div className="text-center p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg border border-purple-200 mb-6">
          <div className="text-2xl font-bold text-purple-900">${aiTokenUsage.total_cost_usd.toFixed(2)}</div>
          <div className="text-sm text-purple-700 mt-1">Total Cost (USD)</div>
        </div>

        {/* Usage by Feature */}
        <div className="space-y-3">
          <h4 className="font-medium text-slate-900">Usage by Feature</h4>
          {categories.map((category) => {
            const IconComponent = category.icon;
            return (
              <div key={category.name} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${category.bgColor}`}>
                    <IconComponent className={`w-5 h-5 ${category.color}`} />
                  </div>
                  <div>
                    <div className="font-medium text-slate-900">{category.name}</div>
                    <div className="text-xs text-slate-500">
                      {category.stats.tokens.toLocaleString()} tokens
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-slate-900">{category.stats.requests} requests</div>
                  <div className="text-xs text-slate-500">
                    ${category.stats.cost.toFixed(2)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

