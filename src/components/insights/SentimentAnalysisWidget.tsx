import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, TrendingUp, TrendingDown, Sparkles } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiService } from "@/services/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAIAccess } from "@/hooks/useAIAccess";
import { toast } from "sonner";

export function SentimentAnalysisWidget() {
  const queryClient = useQueryClient();
  const { hasAccess } = useAIAccess("sentiment-analysis");
  
  const { data: sentimentData, isLoading } = useQuery({
    queryKey: ["sentiment-analysis"],
    queryFn: () => apiService.getSentimentAnalysis(),
  });

  const generateMutation = useMutation({
    mutationFn: () => apiService.generateSentimentAnalysis(),
    onSuccess: (data) => {
      toast.success(data.message || "Sentiment analysis triggered successfully");
      // Refetch sentiment data after generation
      queryClient.invalidateQueries({ queryKey: ["sentiment-analysis"] });
    },
    onError: (error: any) => {
      toast.error(error?.message || "Failed to generate sentiment analysis");
    },
  });

  // Use real data or fallback to defaults
  const data = sentimentData || {
    positive: 0,
    neutral: 0,
    negative: 0,
    total: 0,
    averageScore: 0,
    trend: 0,
    themes: [],
  };

  const positivePercentage = data.total > 0 
    ? Math.round((data.positive / data.total) * 100) 
    : 0;
  const neutralPercentage = data.total > 0 
    ? Math.round((data.neutral / data.total) * 100) 
    : 0;
  const negativePercentage = data.total > 0 
    ? Math.round((data.negative / data.total) * 100) 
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
      <CardContent className="space-y-6">
        {/* Overall Score */}
        <div className="text-center p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
          <div className="text-3xl font-bold text-blue-900">
            {(data.averageScore * 100).toFixed(0)}%
          </div>
          <div className="text-sm text-blue-700 mt-1">Average Sentiment Score</div>
          <div className="flex items-center justify-center gap-1 mt-2">
            {data.trend >= 0 ? (
              <TrendingUp className="w-4 h-4 text-green-600" />
            ) : (
              <TrendingDown className="w-4 h-4 text-red-600" />
            )}
            <span className={`text-sm font-medium ${data.trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {data.trend >= 0 ? '+' : ''}{(data.trend * 100).toFixed(1)}% vs last period
            </span>
          </div>
        </div>

        {/* Sentiment Breakdown */}
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Badge className="bg-green-100 text-green-800 border-green-200">Positive</Badge>
                <span className="text-sm text-slate-600">{data.positive} responses</span>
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
                <span className="text-sm text-slate-600">{data.neutral} responses</span>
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
                <span className="text-sm text-slate-600">{data.negative} responses</span>
              </div>
              <span className="text-sm font-medium text-slate-900">{negativePercentage}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2">
              <div className="bg-red-500 h-2 rounded-full" style={{ width: `${negativePercentage}%` }} />
            </div>
          </div>
        </div>

        {/* Key Themes */}
        {data.themes && data.themes.length > 0 && (
          <div className="pt-4 border-t">
            <h4 className="font-medium text-slate-900 mb-3">Top Themes</h4>
            <div className="flex flex-wrap gap-2">
              {data.themes.slice(0, 4).map((theme, index) => (
                <Badge key={index} variant="secondary" className="text-xs">
                  {theme}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

