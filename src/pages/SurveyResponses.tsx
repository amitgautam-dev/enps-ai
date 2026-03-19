import { useState } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { apiService } from "@/services/api"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { ArrowLeft, Search, Download, Filter, User, Calendar, Building, Users, MapPin, MessageSquare } from "lucide-react"
import { format } from "date-fns"

interface SurveyResponse {
  id: string
  survey_id: string
  user_id?: string
  user_name?: string
  user_email?: string
  enps_score?: number
  is_anonymous: boolean
  submitted_at: string
  department_id?: string
  department_name?: string
  team_id?: string
  team_name?: string
  location_id?: string
  location_name?: string
  tenure_months?: number
  answers: Array<{
    question_id: string
    question?: string
    type?: string
    options?: string[]
    answer_text?: string
    answer_number?: number
    order_index?: number
  }>
}

export function SurveyResponses() {
  const { id: surveyId } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState("")
  const [departmentFilter, setDepartmentFilter] = useState<string>("all")
  const [selectedResponse, setSelectedResponse] = useState<SurveyResponse | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)

  const { data: survey, isLoading: surveyLoading } = useQuery({
    queryKey: ["survey", surveyId],
    queryFn: () => apiService.getSurvey(surveyId!),
    enabled: !!surveyId,
  })

  const { data: responses, isLoading: responsesLoading } = useQuery({
    queryKey: ["survey-responses", surveyId],
    queryFn: () => apiService.getSurveyResponses(surveyId!) as unknown as Promise<SurveyResponse[]>,
    enabled: !!surveyId,
  })

  // Get unique departments for filter
  const departments: string[] = Array.from(
    new Set((responses?.map((r) => r.department_name).filter((dept): dept is string => Boolean(dept))) || [])
  ).sort()

  // Filter responses
  const filteredResponses = responses?.filter((response) => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      const matchesSearch =
        (response.user_name?.toLowerCase().includes(query)) ||
        (response.user_email?.toLowerCase().includes(query)) ||
        (response.department_name?.toLowerCase().includes(query)) ||
        (response.team_name?.toLowerCase().includes(query)) ||
        (response.location_name?.toLowerCase().includes(query))
      
      if (!matchesSearch) return false
    }

    // Department filter
    if (departmentFilter !== "all" && response.department_name !== departmentFilter) {
      return false
    }

    return true
  })

  const handleViewDetails = (response: SurveyResponse) => {
    setSelectedResponse(response)
    setSheetOpen(true)
  }

  // Check if a question is an eNPS question
  const isEnpsQuestion = (answer: SurveyResponse['answers'][0]): boolean => {
    // Section eNPS questions have order_index = -1
    if (answer.order_index === -1) return true
    
    // Main survey eNPS question matches the survey's enpsQuestion
    if (survey && answer.question === survey.enpsQuestion) return true
    
    // Check if it matches any section's eNPS question
    if (survey?.sections) {
      return survey.sections.some(section => 
        section.enpsQuestion === answer.question
      )
    }
    
    return false
  }

  const calculateENPSStats = () => {
    if (!responses || responses.length === 0) {
      return { promoters: 0, passives: 0, detractors: 0, total: 0, score: 0 }
    }

    const scores = responses
      .map((r) => r.enps_score)
      .filter((score) => score !== null && score !== undefined) as number[]

    const promoters = scores.filter((s) => s >= 9).length
    const passives = scores.filter((s) => s >= 7 && s <= 8).length
    const detractors = scores.filter((s) => s <= 6).length
    const total = scores.length

    const score = total > 0 ? Math.round(((promoters - detractors) / total) * 100) : 0

    return { promoters, passives, detractors, total, score }
  }

  const calculateDepartmentENPSStats = () => {
    if (!responses || responses.length === 0) {
      return []
    }

    // Group responses by department
    const deptMap = new Map<string, {
      department: string
      scores: number[]
      total: number
      promoters: number
      passives: number
      detractors: number
    }>()

    responses.forEach((response) => {
      // Include responses with eNPS scores - use department_name if available, or "Unknown" if not
      if (response.enps_score !== null && response.enps_score !== undefined) {
        const dept = response.department_name || "Unknown"
        if (!deptMap.has(dept)) {
          deptMap.set(dept, {
            department: dept,
            scores: [],
            total: 0,
            promoters: 0,
            passives: 0,
            detractors: 0,
          })
        }
        const deptData = deptMap.get(dept)!
        deptData.scores.push(response.enps_score)
        deptData.total++
        if (response.enps_score >= 9) {
          deptData.promoters++
        } else if (response.enps_score >= 7) {
          deptData.passives++
        } else {
          deptData.detractors++
        }
      }
    })

    // Calculate eNPS for each department
    return Array.from(deptMap.values())
      .map((dept) => {
        const score = dept.total > 0
          ? Math.round(((dept.promoters - dept.detractors) / dept.total) * 100)
          : 0
        return {
          department: dept.department,
          enps: score,
          total: dept.total,
          promoters: dept.promoters,
          passives: dept.passives,
          detractors: dept.detractors,
        }
      })
      .sort((a, b) => {
        // Sort "Unknown" to the end, then by eNPS descending
        if (a.department === "Unknown") return 1
        if (b.department === "Unknown") return -1
        return b.enps - a.enps
      })
  }

  const calculateSectionENPSStats = (sectionId: string, enpsQuestionId?: string, sectionEnpsQuestion?: string) => {
    if (!responses) {
      return { promoters: 0, passives: 0, detractors: 0, total: 0, score: 0 }
    }

    // Find all section eNPS scores for this section
    const scores: number[] = []
    responses.forEach((response) => {
      let sectionEnpsAnswer = null
      
      // Try to find by question_id first (most reliable)
      if (enpsQuestionId) {
        sectionEnpsAnswer = response.answers.find(
          (answer) => answer.question_id === enpsQuestionId && 
                      answer.answer_number !== null && 
                      answer.answer_number !== undefined
        )
      }
      
      // Fallback: find by order_index = -1 and matching section eNPS question text
      if (!sectionEnpsAnswer && sectionEnpsQuestion) {
        sectionEnpsAnswer = response.answers.find(
          (answer) => answer.order_index === -1 &&
                      answer.question === sectionEnpsQuestion &&
                      answer.answer_number !== null && 
                      answer.answer_number !== undefined
        )
      }
      
      if (sectionEnpsAnswer?.answer_number !== undefined) {
        scores.push(sectionEnpsAnswer.answer_number)
      }
    })

    const promoters = scores.filter((s) => s >= 9).length
    const passives = scores.filter((s) => s >= 7 && s <= 8).length
    const detractors = scores.filter((s) => s <= 6).length
    const total = scores.length

    const score = total > 0 ? Math.round(((promoters - detractors) / total) * 100) : 0

    return { promoters, passives, detractors, total, score }
  }

  const stats = calculateENPSStats()

  // Helper function to get score badge colors based on eNPS score
  const getScoreBadgeColors = (score: number) => {
    if (score >= 50) {
      // Excellent - Green
      return 'bg-green-500 border-green-600 text-white'
    } else if (score >= 20) {
      // Good - Blue
      return 'bg-blue-500 border-blue-600 text-white'
    } else if (score >= 0) {
      // Fair - Yellow/Orange
      return 'bg-yellow-500 border-yellow-600 text-white'
    } else {
      // Poor - Red
      return 'bg-red-500 border-red-600 text-white'
    }
  }

  if (surveyLoading || responsesLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading responses...</p>
        </div>
      </div>
    )
  }

  if (!survey) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-slate-600">Survey not found</p>
            <div className="mt-4 flex justify-center">
              <Button variant="outline" onClick={() => navigate("/surveys")}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Surveys
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-4 mb-2">
            <Button variant="ghost" size="sm" onClick={() => navigate("/surveys")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            <h1 className="text-3xl font-bold tracking-tight">{survey.title}</h1>
          </div>
          <p className="text-muted-foreground">View and analyze survey responses</p>
        </div>
        <Button variant="outline" size="sm">
          <Download className="mr-2 h-4 w-4" />
          Export
        </Button>
      </div>

      {/* Department eNPS Breakdown Card */}
      {survey.enpsQuestion && (
        <Card className="border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 via-indigo-100 to-indigo-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-base font-semibold text-slate-900">Survey eNPS by Department</span>
              <Badge className="bg-purple-100 text-purple-800 border-purple-300">
                <span className="lowercase">e</span><span className="uppercase">NPS</span>
              </Badge>
            </CardTitle>
            <CardDescription className="text-xs">Overall survey-level eNPS scores broken down by department</CardDescription>
          </CardHeader>
          <CardContent>
            {(() => {
              const departmentStats = calculateDepartmentENPSStats()
              if (departmentStats.length === 0) {
                return (
                  <div className="flex items-center justify-center py-8">
                    <p className="text-sm text-slate-500">No department data available yet</p>
                  </div>
                )
              }
              return (
                <div className="space-y-3">
                  {departmentStats.map((dept) => (
                    <div key={dept.department} className="flex items-center justify-between p-3 bg-white/60 rounded-lg border border-indigo-200">
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-slate-900">{dept.department}</p>
                        <div className="flex items-center gap-4 mt-1">
                          <span className="text-xs text-slate-600">
                            {dept.total} response{dept.total !== 1 ? 's' : ''}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-green-600 font-medium">
                              {dept.promoters} Promoters
                            </span>
                            <span className="text-xs text-red-600 font-medium">
                              {dept.detractors} Detractors
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right ml-4">
                        <p className={`text-2xl font-bold ${dept.enps >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {dept.enps}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          {dept.total > 0 ? Math.round((dept.promoters / dept.total) * 100) : 0}% Promoters
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )
            })()}
          </CardContent>
        </Card>
      )}

      {/* eNPS Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Survey-Level eNPS Stats Card */}
        {survey.enpsQuestion && (
          <Card className="border-2 border-purple-200 bg-gradient-to-br from-purple-50 via-purple-100 to-purple-200 relative">
            <CardHeader className="relative">
              <div className="flex items-start gap-4">
                {/* Overall Score - Big Circular Badge on the left */}
                <div className="flex-shrink-0">
                  <div className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg border-4 ${getScoreBadgeColors(stats.score)}`}>
                    <div className="text-center">
                      <div className="text-2xl font-bold">{stats.score}</div>
                      <div className="text-[9px] font-medium uppercase tracking-wider mt-0.5">eNPS</div>
                    </div>
                  </div>
                </div>
                
                {/* Title, Description, and Stats on the right */}
                <div className="flex-1 min-w-0">
                  <CardTitle className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className="text-base font-semibold text-slate-900 break-words">Survey-Level eNPS</span>
                    <Badge className="bg-purple-100 text-purple-800 border-purple-300 flex-shrink-0">
                      <span className="lowercase">e</span><span className="uppercase">NPS</span>
                    </Badge>
                  </CardTitle>
                  <CardDescription className="text-xs break-words">{survey.enpsQuestion}</CardDescription>
                  
                  {/* Promoters, Detractors badges in one row */}
                  <div className="flex items-center gap-3 mt-3 flex-wrap">
                    <Badge className="bg-green-100 text-green-800 border-green-300">
                      <span className="font-semibold">{stats.promoters}</span>
                      <span className="ml-1">Promoters</span>
                    </Badge>
                    <Badge className="bg-red-100 text-red-800 border-red-300">
                      <span className="font-semibold">{stats.detractors}</span>
                      <span className="ml-1">Detractors</span>
                    </Badge>
                  </div>
                </div>
              </div>
            </CardHeader>
          </Card>
        )}

        {/* Section-Level eNPS Stats Cards */}
        {survey.sections && survey.sections.length > 0 && survey.sections.filter(s => s.enpsQuestion).length > 0 && (
          <>
            {survey.sections
              .filter((section) => section.enpsQuestion)
              .map((section, index) => {
                const sectionStats = calculateSectionENPSStats(section.id, section.enpsQuestionId, section.enpsQuestion)
                // Different gradient colors for each section
                const gradients = [
                  'from-blue-50 via-blue-100 to-blue-200 border-blue-200',
                  'from-emerald-50 via-emerald-100 to-emerald-200 border-emerald-200',
                  'from-amber-50 via-amber-100 to-amber-200 border-amber-200',
                  'from-rose-50 via-rose-100 to-rose-200 border-rose-200',
                  'from-cyan-50 via-cyan-100 to-cyan-200 border-cyan-200',
                  'from-indigo-50 via-indigo-100 to-indigo-200 border-indigo-200',
                ]
                const gradient = gradients[index % gradients.length]
                
                return (
                  <Card key={section.id} className={`border-2 bg-gradient-to-br ${gradient} relative`}>
                    <CardHeader className="relative">
                      <div className="flex items-start gap-4">
                        {/* Overall Score - Big Circular Badge on the left */}
                        <div className="flex-shrink-0">
                          <div className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg border-4 ${getScoreBadgeColors(sectionStats.score)}`}>
                            <div className="text-center">
                              <div className="text-2xl font-bold">{sectionStats.score}</div>
                              <div className="text-[9px] font-medium uppercase tracking-wider mt-0.5">eNPS</div>
                            </div>
                          </div>
                        </div>
                        
                        {/* Title, Description, and Stats on the right */}
                        <div className="flex-1 min-w-0">
                          <CardTitle className="flex items-center gap-2 mb-2 flex-wrap">
                            <span className="text-base font-semibold text-slate-900 break-words">{section.title}</span>
                            <Badge className="bg-purple-100 text-purple-800 border-purple-300 flex-shrink-0">
                              <span className="lowercase">e</span><span className="uppercase">NPS</span>
                            </Badge>
                          </CardTitle>
                          <CardDescription className="text-xs break-words">{section.enpsQuestion}</CardDescription>
                          
                          {/* Promoters, Detractors badges in one row */}
                          <div className="flex items-center gap-3 mt-3 flex-wrap">
                            <Badge className="bg-green-100 text-green-800 border-green-300">
                              <span className="font-semibold">{sectionStats.promoters}</span>
                              <span className="ml-1">Promoters</span>
                            </Badge>
                            <Badge className="bg-red-100 text-red-800 border-red-300">
                              <span className="font-semibold">{sectionStats.detractors}</span>
                              <span className="ml-1">Detractors</span>
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                )
              })}
          </>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search by name, email, department..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="w-full sm:w-48">
              <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                <SelectTrigger>
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="All Departments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-200">
            <p className="text-sm text-slate-600">
              <span className="font-semibold text-slate-900">{filteredResponses?.length || 0}</span>{" "}
              {filteredResponses?.length === 1 ? "response" : "responses"}
              {searchQuery || departmentFilter !== "all" ? (
                <span className="text-slate-500">
                  {" "}of {responses?.length || 0} total
                </span>
              ) : null}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Responses List */}
      <div className="space-y-4">
        {filteredResponses && filteredResponses.length > 0 ? (
          filteredResponses.map((response) => (
            <Card key={response.id} className="hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1 space-y-4">
                    {/* Response Header */}
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                          {response.is_anonymous || !response.user_name
                            ? "A"
                            : response.user_name.charAt(0).toUpperCase()}
                        </div>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-slate-900">
                            {response.is_anonymous || !response.user_name
                              ? "Anonymous"
                              : response.user_name}
                          </h3>
                          {response.is_anonymous && (
                            <Badge variant="outline" className="text-xs">
                              Anonymous
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
                          {response.enps_score !== null && response.enps_score !== undefined && (
                            <div className="flex items-center gap-1">
                              <span className="font-semibold text-slate-900">eNPS:</span>
                              <Badge
                                className={
                                  response.enps_score >= 9
                                    ? "bg-green-100 text-green-800"
                                    : response.enps_score >= 7
                                    ? "bg-yellow-100 text-yellow-800"
                                    : "bg-red-100 text-red-800"
                                }
                              >
                                {response.enps_score}
                              </Badge>
                            </div>
                          )}
                          {response.department_name && (
                            <div className="flex items-center gap-1">
                              <Building className="h-3 w-3" />
                              <span>{response.department_name}</span>
                            </div>
                          )}
                          {response.team_name && (
                            <div className="flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              <span>{response.team_name}</span>
                            </div>
                          )}
                          {response.location_name && (
                            <div className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              <span>{response.location_name}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            <span>
                              {format(new Date(response.submitted_at), "MMM d, yyyy 'at' h:mm a")}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Answer Preview */}
                    {response.answers && response.answers.length > 0 && (
                      <div className="pl-14 space-y-2">
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                          Preview
                        </p>
                        <div className="space-y-1">
                          {response.answers.slice(0, 2).map((answer, idx) => (
                            <div key={idx} className="text-sm">
                              {answer.question && (
                                <span className="font-medium text-slate-700">
                                  {answer.question}:
                                </span>
                              )}
                              <span className="text-slate-600 ml-2">
                                {answer.answer_text ||
                                  (answer.answer_number !== null &&
                                    answer.answer_number !== undefined &&
                                    String(answer.answer_number)) ||
                                  "—"}
                              </span>
                            </div>
                          ))}
                          {response.answers.length > 2 && (
                            <p className="text-xs text-slate-500">
                              +{response.answers.length - 2} more answer
                              {response.answers.length - 2 !== 1 ? "s" : ""}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleViewDetails(response)}
                  >
                    View Details
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <MessageSquare className="h-12 w-12 text-slate-400 mb-4" />
              <p className="text-muted-foreground">
                {searchQuery || departmentFilter !== "all"
                  ? "No responses match your filters"
                  : "No responses submitted yet"}
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Response Detail Sheet (Slideout Panel) */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Response Details</SheetTitle>
            <SheetDescription>
              Complete response information
            </SheetDescription>
          </SheetHeader>
          {selectedResponse && (
            <div className="space-y-6 mt-6">
              {/* Respondent Info */}
              <div className="space-y-4 p-4 bg-slate-50 rounded-lg">
                <h3 className="font-semibold text-slate-900">Respondent Information</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <Label className="text-slate-500">Name</Label>
                    <p className="font-medium text-slate-900">
                      {selectedResponse.is_anonymous || !selectedResponse.user_name
                        ? "Anonymous"
                        : selectedResponse.user_name}
                    </p>
                  </div>
                  {!selectedResponse.is_anonymous && selectedResponse.user_email && (
                    <div>
                      <Label className="text-slate-500">Email</Label>
                      <p className="font-medium text-slate-900">{selectedResponse.user_email}</p>
                    </div>
                  )}
                  {selectedResponse.department_name && (
                    <div>
                      <Label className="text-slate-500">Department</Label>
                      <p className="font-medium text-slate-900">{selectedResponse.department_name}</p>
                    </div>
                  )}
                  {selectedResponse.team_name && (
                    <div>
                      <Label className="text-slate-500">Team</Label>
                      <p className="font-medium text-slate-900">{selectedResponse.team_name}</p>
                    </div>
                  )}
                  {selectedResponse.location_name && (
                    <div>
                      <Label className="text-slate-500">Location</Label>
                      <p className="font-medium text-slate-900">{selectedResponse.location_name}</p>
                    </div>
                  )}
                  <div>
                    <Label className="text-slate-500">Submitted</Label>
                    <p className="font-medium text-slate-900">
                      {format(
                        new Date(selectedResponse.submitted_at),
                        "MMM d, yyyy 'at' h:mm a"
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* eNPS Score */}
              {selectedResponse.enps_score !== null &&
                selectedResponse.enps_score !== undefined && (
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200 relative">
                    {/* eNPS Sticker Badge */}
                    <div className="absolute -top-3 -right-3 transform rotate-12 z-10 pointer-events-none">
                      <div className="bg-gradient-to-br from-purple-600 via-pink-500 to-purple-600 text-white text-[10px] font-extrabold tracking-wider px-2.5 py-1.5 rounded-md shadow-[0_4px_6px_-1px_rgba(0,0,0,0.3),0_2px_4px_-1px_rgba(0,0,0,0.2)] border-2 border-white/90 backdrop-blur-sm">
                        <span className="lowercase">e</span><span className="uppercase">NPS</span>
                      </div>
                    </div>
                    <Label className="text-slate-700 font-semibold mb-2 block pr-8">
                      {survey.enpsQuestion || (survey as any).enps_question || "eNPS Question"}
                    </Label>
                    <div className="flex items-center gap-3">
                      <Badge
                        className={`text-lg px-4 py-2 ${
                          selectedResponse.enps_score >= 9
                            ? "bg-green-100 text-green-800"
                            : selectedResponse.enps_score >= 7
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {selectedResponse.enps_score}
                      </Badge>
                      <span className="text-sm text-slate-600">
                        {selectedResponse.enps_score >= 9
                          ? "Promoter"
                          : selectedResponse.enps_score >= 7
                          ? "Passive"
                          : "Detractor"}
                      </span>
                    </div>
                  </div>
                )}

              {/* Answers */}
              {selectedResponse.answers && selectedResponse.answers.length > 0 && (
                <div className="space-y-4">
                  <h3 className="font-semibold text-slate-900">Answers</h3>
                  {selectedResponse.answers
                    .sort((a, b) => (a.order_index || 0) - (b.order_index || 0))
                    .map((answer, idx) => {
                      const isEnps = isEnpsQuestion(answer)
                      return (
                        <div 
                          key={idx} 
                          className={`p-4 border border-slate-200 rounded-lg space-y-2 relative ${
                            isEnps ? 'bg-blue-50/30 border-blue-200' : ''
                          }`}
                        >
                          {/* eNPS Sticker Badge */}
                          {isEnps && (
                            <div className="absolute -top-3 -right-3 transform rotate-12 z-10 pointer-events-none">
                              <div className="bg-gradient-to-br from-purple-600 via-pink-500 to-purple-600 text-white text-[10px] font-extrabold tracking-wider px-2.5 py-1.5 rounded-md shadow-[0_4px_6px_-1px_rgba(0,0,0,0.3),0_2px_4px_-1px_rgba(0,0,0,0.2)] border-2 border-white/90 backdrop-blur-sm">
                                <span className="lowercase">e</span><span className="uppercase">NPS</span>
                              </div>
                            </div>
                          )}
                          <Label className="text-slate-700 font-medium block pr-8">
                            {answer.question || `Question ${idx + 1}`}
                          </Label>
                          <div className="text-slate-900">
                            {isEnps && answer.answer_number !== null && answer.answer_number !== undefined ? (
                              <div className="flex items-center gap-3">
                                <Badge
                                  className={`text-lg px-4 py-2 ${
                                    answer.answer_number >= 9
                                      ? "bg-green-100 text-green-800"
                                      : answer.answer_number >= 7
                                      ? "bg-yellow-100 text-yellow-800"
                                      : "bg-red-100 text-red-800"
                                  }`}
                                >
                                  {answer.answer_number}
                                </Badge>
                                <span className="text-sm text-slate-600">
                                  {answer.answer_number >= 9
                                    ? "Promoter"
                                    : answer.answer_number >= 7
                                    ? "Passive"
                                    : "Detractor"}
                                </span>
                              </div>
                            ) : answer.type === "multiple_choice" || answer.type === "rating" ? (
                              <Badge variant="outline" className="font-normal">
                                {answer.answer_text ||
                                  (answer.answer_number !== null &&
                                    answer.answer_number !== undefined &&
                                    String(answer.answer_number)) ||
                                  "No answer"}
                              </Badge>
                            ) : (
                              <p className="whitespace-pre-wrap">
                                {answer.answer_text || "No answer"}
                              </p>
                            )}
                          </div>
                        </div>
                      )
                    })}
                </div>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}

