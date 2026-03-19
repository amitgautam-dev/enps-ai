import { useState, useEffect } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate, useParams } from "react-router-dom"
import { apiService } from "@/services/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Save } from "lucide-react"
import { toast } from "sonner"
import { format } from "date-fns"

export function PerformanceReviewSchedules() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isNew = !id || id === "new"

  const [employeeId, setEmployeeId] = useState("")
  const [templateId, setTemplateId] = useState("")
  const [frequency, setFrequency] = useState<"monthly" | "quarterly" | "half_yearly" | "annually">("quarterly")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [reportingManagerId, setReportingManagerId] = useState("")
  const [hrManagerId, setHrManagerId] = useState("")

  const { data: employees } = useQuery({
    queryKey: ["organization-users"],
    queryFn: () => apiService.getOrganizationUsers(),
  })

  const { data: templates } = useQuery({
    queryKey: ["performance-review-templates"],
    queryFn: () => apiService.getPerformanceReviewTemplates(),
  })

  const { data: schedule, isLoading } = useQuery({
    queryKey: ["performance-review-schedule", id],
    queryFn: async () => {
      const schedules = await apiService.getPerformanceReviewSchedules()
      return schedules.find((s) => s.id === id)
    },
    enabled: !isNew && !!id,
  })

  useEffect(() => {
    if (!schedule) return

    setEmployeeId(schedule.employee_id)
    setTemplateId(schedule.template_id)
    setFrequency(schedule.frequency)
    setStartDate(schedule.start_date)
    setEndDate(schedule.end_date || "")
    setReportingManagerId(schedule.reporting_manager_id || "")
    setHrManagerId(schedule.hr_manager_id || "")
  }, [schedule])

  const createMutation = useMutation({
    mutationFn: () =>
      apiService.createPerformanceReviewSchedule({
        employee_id: employeeId,
        template_id: templateId,
        frequency,
        start_date: startDate,
        end_date: endDate || undefined,
        reporting_manager_id: reportingManagerId || undefined,
        hr_manager_id: hrManagerId || undefined,
      }),
    onSuccess: () => {
      toast.success("Schedule created successfully")
      queryClient.invalidateQueries({ queryKey: ["performance-review-schedules"] })
      navigate("/performance-reviews")
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create schedule")
    },
  })

  const updateMutation = useMutation({
    mutationFn: () =>
      apiService.updatePerformanceReviewSchedule(id!, {
        frequency,
        start_date: startDate,
        end_date: endDate || undefined,
        reporting_manager_id: reportingManagerId || undefined,
        hr_manager_id: hrManagerId || undefined,
      }),
    onSuccess: () => {
      toast.success("Schedule updated successfully")
      queryClient.invalidateQueries({ queryKey: ["performance-review-schedules"] })
      navigate("/performance-reviews")
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update schedule")
    },
  })

  if (isLoading) {
    return <div className="p-6">Loading schedule...</div>
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <Button variant="ghost" onClick={() => navigate("/performance-reviews")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <h1 className="text-3xl font-bold mt-2">
            {isNew ? "Create Performance Review Schedule" : "Edit Schedule"}
          </h1>
        </div>
        <Button
          onClick={() => (isNew ? createMutation.mutate() : updateMutation.mutate())}
          disabled={
            createMutation.isPending ||
            updateMutation.isPending ||
            !employeeId ||
            !templateId ||
            !startDate
          }
        >
          <Save className="mr-2 h-4 w-4" />
          {isNew ? "Create" : "Update"} Schedule
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Schedule Details</CardTitle>
          <CardDescription>
            Set up recurring performance reviews for an employee
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isNew && (
            <div className="space-y-2">
              <Label htmlFor="employee">Employee *</Label>
              <Select value={employeeId} onValueChange={setEmployeeId}>
                <SelectTrigger id="employee">
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees?.map((emp) => (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.name} ({emp.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {isNew && (
            <div className="space-y-2">
              <Label htmlFor="template">Template *</Label>
              <Select value={templateId} onValueChange={setTemplateId}>
                <SelectTrigger id="template">
                  <SelectValue placeholder="Select template" />
                </SelectTrigger>
                <SelectContent>
                  {templates?.filter((t) => t.is_active).map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="frequency">Review Frequency *</Label>
            <Select value={frequency} onValueChange={(v: any) => setFrequency(v)}>
              <SelectTrigger id="frequency">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="quarterly">Quarterly</SelectItem>
                <SelectItem value="half_yearly">Half Yearly</SelectItem>
                <SelectItem value="annually">Annually</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="start-date">Start Date *</Label>
              <Input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end-date">End Date (Optional)</Label>
              <Input
                id="end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="reporting-manager">Reporting Manager (Optional)</Label>
              <Select value={reportingManagerId} onValueChange={setReportingManagerId}>
                <SelectTrigger id="reporting-manager">
                  <SelectValue placeholder="Select reporting manager" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None</SelectItem>
                  {employees
                    ?.filter((emp) => emp.role === "manager" || emp.isDepartmentManager || emp.isTeamManager)
                    .map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.name} ({emp.email})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="hr-manager">HR Manager (Optional)</Label>
              <Select value={hrManagerId} onValueChange={setHrManagerId}>
                <SelectTrigger id="hr-manager">
                  <SelectValue placeholder="Select HR manager" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None</SelectItem>
                  {employees
                    ?.filter((emp) => emp.role === "hr")
                    .map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.name} ({emp.email})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
