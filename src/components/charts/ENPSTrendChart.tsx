import { useQuery } from "@tanstack/react-query"
import { apiService } from "@/services/api"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

export function ENPSTrendChart() {
  const { data: trendData, isLoading } = useQuery({
    queryKey: ["enps-trend"],
    queryFn: () => apiService.getENPSTrend(6),
  })

  // Transform data for chart
  const chartData = trendData?.map((item) => ({
    month: item.month_label,
    enps: item.enps,
  })) || []

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[300px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <p className="text-sm text-slate-600">Loading trend data...</p>
        </div>
      </div>
    )
  }

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px]">
        <p className="text-sm text-slate-500">No trend data available yet</p>
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" />
        <YAxis />
        <Tooltip />
        <Line type="monotone" dataKey="enps" stroke="#3b82f6" strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  )
}

