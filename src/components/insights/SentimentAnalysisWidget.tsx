import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, TrendingUp, TrendingDown } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { apiService } from "@/services/api";
import { Badge } from "@/components/ui/badge";

export function SentimentAnalysisWidget() {
  const { data: insights, isLoading } = useQuery({
    queryKey: ["insights"],
    queryFn: () => apiService.getInsights(),
  });

  // Calculate sentiment metrics from insights or survey data
  // For now, using mock data - will be replaced with actual API call
  const sentimentData = {
    positive: 142,
    neutral: 65,
    negative: 27,
    total: 234,
    averageScore: 0.62,
    trend: 0.05, // +5% positive trend
  };

  const positivePercentage = sentimentData.total > 0 
    ? Math.round((sentimentData.positive / sentimentData.total) * 100) 
    : 0;
  const neutralPercentage = sentimentData.total > 0 
    ? Math.round((sentimentData.neutral / sentimentData.total) * 100) 
    : 0;
  const negativePercentage = sentimentData.total > 0 
    ? Math.round((sentimentData.negative / sentimentData.total) * 100) 
    : 0;

  if (isLoading) {
    return (
      <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-blue-600" />
            Sentiment Analysis
          </CardTitle>
          <CardDescription>Analysis of survey response sentiments</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-blue-600" />
          Sentiment Analysis
        </CardTitle>
        <CardDescription>Analysis of survey response sentiments</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Overall Score */}
        <div className="text-center p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
          <div className="text-3xl font-bold text-blue-900">
            {(sentimentData.averageScore * 100).toFixed(0)}%
          </div>
          <div className="text-sm text-blue-700 mt-1">Average Sentiment Score</div>
          <div className="flex items-center justify-center gap-1 mt-2">
            {sentimentData.trend >= 0 ? (
              <TrendingUp className="w-4 h-4 text-green-600" />
            ) : (
              <TrendingDown className="w-4 h-4 text-red-600" />
            )}
            <span className={`text-sm font-medium ${sentimentData.trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {sentimentData.trend >= 0 ? '+' : ''}{(sentimentData.trend * 100).toFixed(1)}% vs last period
            </span>
          </div>
        </div>

        {/* Sentiment Breakdown */}
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Badge className="bg-green-100 text-green-800 border-green-200">Positive</Badge>
                <span className="text-sm text-slate-600">{sentimentData.positive} responses</span>
              </div>
              <span className="text-sm font-medium text-slate-900">{positivePercentage}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2">
              <div className="bg-green-500 h-2 rounded-full" style={{ width: `${positivePercentage}%` }} />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Badge className="bg-slate-100 text-slate-800 border-slate-200">Neutral</Badge>
                <span className="text-sm text-slate-600">{sentimentData.neutral} responses</span>
              </div>
              <span className="text-sm font-medium text-slate-900">{neutralPercentage}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2">
              <div className="bg-slate-500 h-2 rounded-full" style={{ width: `${neutralPercentage}%` }} />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Badge className="bg-red-100 text-red-800 border-red-200">Negative</Badge>
                <span className="text-sm text-slate-600">{sentimentData.negative} responses</span>
              </div>
              <span className="text-sm font-medium text-slate-900">{negativePercentage}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2">
              <div className="bg-red-500 h-2 rounded-full" style={{ width: `${negativePercentage}%` }} />
            </div>
          </div>
        </div>

        {/* Key Themes */}
        <div className="pt-4 border-t">
          <h4 className="font-medium text-slate-900 mb-3">Top Themes</h4>
          <div className="flex flex-wrap gap-2">
            {['Work-life balance', 'Career growth', 'Team collaboration', 'Communication'].map((theme) => (
              <Badge key={theme} variant="secondary" className="text-xs">
                {theme}
              </Badge>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

