import { useState, useEffect } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useParams, useNavigate } from "react-router-dom"
import { apiService } from "@/services/api"
import { useAuth } from "@/hooks/useAuth"
import { PerformanceReviewAssessment, PerformanceReviewKRA } from "@/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Save, Upload, X } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"

export function PerformanceReviewDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [assessments, setAssessments] = useState<Record<string, { score?: number; comments?: string; evidence?: File[] }>>({})
  const [evidenceFiles, setEvidenceFiles] = useState<Record<string, File[]>>({})

  const { data: review, isLoading } = useQuery({
    queryKey: ["performance-review", id],
    queryFn: () => apiService.getPerformanceReview(id!),
    enabled: !!id,
  })

  const { data: template } = useQuery({
    queryKey: ["performance-review-template", review?.template_id],
    queryFn: () => apiService.getPerformanceReviewTemplate(review!.template_id),
    enabled: !!review?.template_id,
  })

  // Initialize assessments from existing data
  useEffect(() => {
    if (review?.assessments && template?.kras) {
      const initialAssessments: Record<string, { score?: number; comments?: string }> = {}
      
      // Get current user's role assessments
      const userRole = user?.role === "employee" ? "employee" : 
                      user?.role === "manager" ? "manager" : 
                      user?.role === "hr" ? "hr" : "ceo"
      
      review.assessments
        .filter((a: PerformanceReviewAssessment) => a.assessor_role === userRole)
        .forEach((assessment: PerformanceReviewAssessment) => {
          initialAssessments[assessment.kpi_id] = {
            score: assessment.score,
            comments: assessment.comments || "",
          }
        })

      setAssessments(initialAssessments)
    }
  }, [review, template, user?.role])

  const determineUserRole = () => {
    if (!user || !review) {
      // Allow admin/CEO to view even before review loads
      if (user?.role === "admin" || user?.role === "ceo") {
        return user.role === "ceo" ? "ceo" : "admin"
      }
      return null
    }
    
    // Admin and CEO can view and assess any review
    if (user.role === "admin" || user.role === "ceo") {
      // For CEO, they can submit assessments
      if (user.role === "ceo") return "ceo"
      // For admin, they can view but not submit (unless they're also the manager/HR)
      if (user.role === "admin") {
        // Check if admin is also the manager or HR for this review
        if (review.reporting_manager_id === user.id) return "manager"
        if (review.hr_manager_id === user.id) return "hr"
        // Admin can view but not submit assessments
        return "admin"
      }
    }
    
    if (user.role === "employee" && review.employee_id === user.id) return "employee"
    if (user.role === "manager" && review.reporting_manager_id === user.id) return "manager"
    if (user.role === "hr" && review.hr_manager_id === user.id) return "hr"
    
    return null
  }

  const userRole = determineUserRole()
  const canView = userRole !== null || user?.role === "admin" || user?.role === "ceo"
  const canSubmit = userRole && (
    (userRole === "employee" && review?.status === "employee_pending") ||
    (userRole === "manager" && review?.status === "manager_pending") ||
    (userRole === "hr" && review?.status === "hr_pending") ||
    (userRole === "ceo" && review?.status === "ceo_pending")
  )

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!review || !template) return

      const assessmentData = template.kras?.flatMap((kra: PerformanceReviewKRA) =>
        kra.kpis.map((kpi) => ({
          kpi_id: kpi.id,
          score: assessments[kpi.id]?.score,
          comments: assessments[kpi.id]?.comments,
        }))
      ) || []

      const files = Object.values(evidenceFiles).flat()
      
      return apiService.submitPerformanceReviewAssessment(review.id, {
        assessments: assessmentData,
      }, files.length > 0 ? files : undefined)
    },
    onSuccess: () => {
      toast.success("Assessment submitted successfully")
      queryClient.invalidateQueries({ queryKey: ["performance-review", id] })
      queryClient.invalidateQueries({ queryKey: ["performance-reviews"] })
      queryClient.invalidateQueries({ queryKey: ["performance-reviews-dashboard"] })
      navigate("/performance-reviews")
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to submit assessment")
    },
  })

  const handleScoreChange = (kpiId: string, score: number) => {
    setAssessments((prev) => ({
      ...prev,
      [kpiId]: {
        ...prev[kpiId],
        score: score >= 0 && score <= 10 ? score : prev[kpiId]?.score,
      },
    }))
  }

  const handleCommentsChange = (kpiId: string, comments: string) => {
    setAssessments((prev) => ({
      ...prev,
      [kpiId]: {
        ...prev[kpiId],
        comments,
      },
    }))
  }

  const handleEvidenceUpload = (kpiId: string, files: File[]) => {
    setEvidenceFiles((prev) => ({
      ...prev,
      [kpiId]: [...(prev[kpiId] || []), ...files],
    }))
  }

  const removeEvidence = (kpiId: string, index: number) => {
    setEvidenceFiles((prev) => {
      const files = prev[kpiId] || []
      return {
        ...prev,
        [kpiId]: files.filter((_, i) => i !== index),
      }
    })
  }

  if (isLoading) {
    return <div className="p-6">Loading review...</div>
  }

  if (!review || !template) {
    return <div className="p-6">Review not found</div>
  }

  // Admin and CEO can always view
  const hasViewAccess = canView || user?.role === "admin" || user?.role === "ceo"
  
  if (!hasViewAccess) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground">You do not have permission to view this review.</p>
            <Button variant="outline" className="mt-4" onClick={() => navigate("/performance-reviews")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Reviews
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <Button variant="ghost" onClick={() => navigate("/performance-reviews")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <h1 className="text-3xl font-bold mt-2">{template.name}</h1>
          <p className="text-muted-foreground mt-1">
            Review Period: {format(new Date(review.review_period_start), "MMM d, yyyy")} -{" "}
            {format(new Date(review.review_period_end), "MMM d, yyyy")}
          </p>
        </div>
        {canSubmit && (
          <Button onClick={() => submitMutation.mutate()} disabled={submitMutation.isPending}>
            {submitMutation.isPending ? "Submitting..." : "Submit Assessment"}
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {canSubmit ? "Assessment Form" : "Performance Review Details"}
          </CardTitle>
          <CardDescription>
            {userRole === "employee" && "Complete your self-assessment"}
            {userRole === "manager" && "Review and assess the employee's performance"}
            {userRole === "hr" && "Provide HR assessment"}
            {userRole === "ceo" && "Provide final CEO assessment"}
            {(userRole === "admin" || (!userRole && user?.role === "admin")) && "View performance review details (Admin - Read Only)"}
            {!userRole && user?.role === "ceo" && "View performance review details"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          {template.kras?.map((kra: PerformanceReviewKRA) => (
            <div key={kra.id} className="space-y-4">
              <div className="border-b pb-2">
                <h3 className="text-xl font-semibold">{kra.name}</h3>
                {kra.description && (
                  <p className="text-sm text-muted-foreground mt-1">{kra.description}</p>
                )}
                {kra.weight && (
                  <Badge variant="outline" className="mt-2">
                    Weight: {kra.weight}%
                  </Badge>
                )}
              </div>

              <div className="space-y-6 pl-4">
                {kra.kpis.map((kpi) => (
                  <Card key={kpi.id} className="border-l-4 border-l-primary">
                    <CardHeader>
                      <CardTitle className="text-lg">{kpi.name}</CardTitle>
                      {kpi.description && (
                        <CardDescription>{kpi.description}</CardDescription>
                      )}
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor={`score-${kpi.id}`}>
                            Score (0-10) {kpi.weight && `(Weight: ${kpi.weight}%)`}
                          </Label>
                          <Input
                            id={`score-${kpi.id}`}
                            type="number"
                            min="0"
                            max="10"
                            step="0.1"
                            value={assessments[kpi.id]?.score || ""}
                            onChange={(e) => handleScoreChange(kpi.id, parseFloat(e.target.value) || 0)}
                            disabled={!canSubmit}
                            placeholder="Enter score (0-10)"
                            readOnly={!canSubmit}
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`comments-${kpi.id}`}>Comments</Label>
                        <Textarea
                          id={`comments-${kpi.id}`}
                          value={assessments[kpi.id]?.comments || ""}
                          onChange={(e) => handleCommentsChange(kpi.id, e.target.value)}
                          disabled={!canSubmit}
                          placeholder="Add your comments..."
                          rows={4}
                          readOnly={!canSubmit}
                        />
                      </div>

                      {canSubmit && (
                        <div className="space-y-2">
                          <Label>Evidence / Supporting Documents</Label>
                          <div className="flex flex-wrap gap-2">
                            {evidenceFiles[kpi.id]?.map((file, index) => (
                              <div
                                key={index}
                                className="flex items-center gap-2 px-3 py-1 bg-muted rounded-md"
                              >
                                <span className="text-sm">{file.name}</span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeEvidence(kpi.id, index)}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const input = document.createElement("input")
                                input.type = "file"
                                input.multiple = true
                                input.onchange = (e) => {
                                  const files = Array.from((e.target as HTMLInputElement).files || [])
                                  handleEvidenceUpload(kpi.id, files)
                                }
                                input.click()
                              }}
                            >
                              <Upload className="mr-2 h-4 w-4" />
                              Upload Evidence
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Show existing assessments from other roles */}
                      {review.assessments && (
                        <div className="mt-4 space-y-2 pt-4 border-t">
                          <Label className="text-sm font-semibold">
                            {userRole && userRole !== "admin" ? "Other Assessments" : "All Assessments"}
                          </Label>
                          {review.assessments
                            .filter((a: PerformanceReviewAssessment) => 
                              a.kpi_id === kpi.id && 
                              (userRole === "admin" || userRole === "ceo" || a.assessor_role !== userRole)
                            )
                            .map((assessment: PerformanceReviewAssessment) => (
                              <div key={assessment.id} className="text-sm p-2 bg-muted rounded">
                                <div className="flex items-center justify-between mb-1">
                                  <Badge variant="outline">{assessment.assessor_role}</Badge>
                                  {assessment.score !== null && (
                                    <span className="font-semibold">Score: {assessment.score}/10</span>
                                  )}
                                </div>
                                {assessment.comments && (
                                  <p className="text-muted-foreground">{assessment.comments}</p>
                                )}
                              </div>
                            ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
