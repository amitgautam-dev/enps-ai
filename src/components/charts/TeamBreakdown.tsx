import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import type { TeamMetrics } from "@/types"

interface TeamBreakdownProps {
  data: TeamMetrics[]
}

export function TeamBreakdown({ data }: TeamBreakdownProps) {
  // Transform data for chart
  const chartData = data.length > 0 
    ? data.map((d) => ({ name: d.team, enps: d.enps }))
    : []

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px]">
        <p className="text-sm text-slate-500">No team data available yet</p>
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} />
        <YAxis />
        <Tooltip />
        <Bar dataKey="enps" fill="#8b5cf6" />
      </BarChart>
    </ResponsiveContainer>
  )
}

