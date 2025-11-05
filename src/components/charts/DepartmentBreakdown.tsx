import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import type { DepartmentMetrics } from "@/types"

interface DepartmentBreakdownProps {
  data: DepartmentMetrics[]
}

export function DepartmentBreakdown({ data }: DepartmentBreakdownProps) {
  // Transform data for chart
  const chartData = data.length > 0 
    ? data.map((d) => ({ name: d.department, enps: d.enps }))
    : []

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px]">
        <p className="text-sm text-slate-500">No department data available yet</p>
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
        <Bar dataKey="enps" fill="#3b82f6" />
      </BarChart>
    </ResponsiveContainer>
  )
}

