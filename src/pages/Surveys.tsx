import { useState, useMemo, useEffect, useRef } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { apiService } from "@/services/api"
import { SurveyStatus, UserRole } from "@/types"
import { useAuth } from "@/hooks/useAuth"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Pencil, Trash2, Eye, Calendar, Copy, Play, XCircle, Pause, Square, CheckCircle2, Clock, FileText, Search, Filter, User, UserX, Users } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"
import { format } from "date-fns"
import { toast } from "sonner"

export function Surveys() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [cloneDialogOpen, setCloneDialogOpen] = useState(false)
  const [cloneTitle, setCloneTitle] = useState("")
  const [continueEditing, setContinueEditing] = useState(false)
  const [surveyToClone, setSurveyToClone] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [anonymousFilter, setAnonymousFilter] = useState<string>("all")
  const [timelineFilter, setTimelineFilter] = useState<string>("all")
  const [createdByFilter, setCreatedByFilter] = useState<string>("all")
  const [assignmentDialogOpen, setAssignmentDialogOpen] = useState(false)
  const [selectedSurveyForAssignment, setSelectedSurveyForAssignment] = useState<any>(null)
  // Track if we've initialized the filter to avoid re-running
  const hasInitializedFilter = useRef(false)
  
  // Check if user is admin, CEO, or HR (memoized to prevent hook order issues)
  const isAdminOrCEOOrHR = useMemo(() => {
    return user?.role === UserRole.ADMIN || user?.role === UserRole.CEO || user?.role === UserRole.HR
  }, [user?.role])
  
  // Check if user is Department Manager or Team Manager
  const isDepartmentOrTeamManager = useMemo(() => {
    return user?.isDepartmentManager || user?.isTeamManager
  }, [user?.isDepartmentManager, user?.isTeamManager])

  // Default createdByFilter to logged-in user for CEO/Admin/HR when user is available
  useEffect(() => {
    if (!hasInitializedFilter.current && isAdminOrCEOOrHR && user?.id) {
      setCreatedByFilter(user.id)
      hasInitializedFilter.current = true
    }
  }, [isAdminOrCEOOrHR, user?.id])

  // Helper function to check if user can edit/delete a survey
  const canEditOrDeleteSurvey = (survey: any) => {
    // If user is not Admin/CEO/HR, they can only edit/delete their own surveys
    if (!isAdminOrCEOOrHR) {
      return survey.createdBy === user?.id
    }
    // Admin/CEO/HR can only edit/delete surveys they created
    return survey.createdBy === user?.id
  }

  // Helper function to check if user can pause/stop a survey
  const canPauseOrStopSurvey = (survey: any) => {
    // Admin/CEO/HR can pause/stop any survey
    if (isAdminOrCEOOrHR) {
      return true
    }
    // Others can only pause/stop their own surveys
    return survey.createdBy === user?.id
  }

  const { data: surveys, isLoading } = useQuery({
    queryKey: ["surveys"],
    queryFn: () => apiService.getSurveys(),
  })

  // Fetch organization data for mapping IDs to names
  const { data: departments } = useQuery({
    queryKey: ["organization-departments"],
    queryFn: () => apiService.getOrganizationDepartments(),
  })

  const { data: teams } = useQuery({
    queryKey: ["organization-teams"],
    queryFn: () => apiService.getOrganizationTeams(),
  })

  const { data: locations } = useQuery({
    queryKey: ["organization-locations"],
    queryFn: () => apiService.getOrganizationLocations(),
  })

  // Fetch organization users for the created by filter (only for CEO/Admin/HR)
  const { data: organizationUsers } = useQuery({
    queryKey: ["organization-users"],
    queryFn: () => apiService.getOrganizationUsers(),
    enabled: isAdminOrCEOOrHR,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiService.deleteSurvey(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["surveys"] })
    },
  })

  const cloneMutation = useMutation({
    mutationFn: ({ id, newTitle, shouldContinueEditing }: { id: string; newTitle: string; shouldContinueEditing: boolean }) =>
      apiService.cloneSurvey(id, newTitle).then(survey => ({ survey, shouldContinueEditing })),
    onSuccess: ({ survey: clonedSurvey, shouldContinueEditing }) => {
      queryClient.invalidateQueries({ queryKey: ["surveys"] })
      toast.success("Survey cloned successfully!")
      setCloneDialogOpen(false)
      setCloneTitle("")
      setContinueEditing(false)
      setSurveyToClone(null)
      
      if (shouldContinueEditing) {
        navigate(`/surveys/${clonedSurvey.id}/edit`)
      }
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || "Failed to clone survey")
    },
  })

  const startSurveyMutation = useMutation({
    mutationFn: (id: string) => apiService.updateSurvey(id, { status: SurveyStatus.ACTIVE }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["surveys"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] })
      toast.success("Survey started successfully!")
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || "Failed to start survey")
    },
  })

  const closeSurveyMutation = useMutation({
    mutationFn: (id: string) => apiService.updateSurvey(id, { status: SurveyStatus.CLOSED }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["surveys"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] })
      toast.success("Survey closed successfully!")
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || "Failed to close survey")
    },
  })

  const pauseSurveyMutation = useMutation({
    mutationFn: (id: string) => apiService.updateSurvey(id, { status: SurveyStatus.PAUSED }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["surveys"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] })
      toast.success("Survey paused successfully!")
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || "Failed to pause survey")
    },
  })

  const stopSurveyMutation = useMutation({
    mutationFn: (id: string) => apiService.updateSurvey(id, { status: SurveyStatus.STOPPED }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["surveys"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] })
      toast.success("Survey stopped successfully!")
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || "Failed to stop survey")
    },
  })

  const handleCloneClick = (surveyId: string, surveyTitle: string) => {
    setSurveyToClone(surveyId)
    setCloneTitle(`${surveyTitle} (Copy)`)
    setCloneDialogOpen(true)
  }

  const handleCloneSubmit = () => {
    if (!cloneTitle.trim()) {
      toast.error("Please enter a survey title")
      return
    }
    
    if (!surveyToClone) {
      return
    }

    cloneMutation.mutate({
      id: surveyToClone,
      newTitle: cloneTitle.trim(),
      shouldContinueEditing: continueEditing,
    })
  }

  if (isLoading) {
    return <div>Loading...</div>
  }

  const getStatusBadge = (status: SurveyStatus) => {
    const styles = {
      [SurveyStatus.DRAFT]: "bg-gray-100 text-gray-800",
      [SurveyStatus.SCHEDULED]: "bg-blue-100 text-blue-800",
      [SurveyStatus.ACTIVE]: "bg-green-100 text-green-800",
      [SurveyStatus.PAUSED]: "bg-yellow-100 text-yellow-800",
      [SurveyStatus.STOPPED]: "bg-orange-100 text-orange-800",
      [SurveyStatus.CLOSED]: "bg-gray-100 text-gray-800",
    }
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status]}`}>
        {status}
      </span>
    )
  }

  const getTimelineBadge = (survey: any) => {
    const now = new Date()
    const scheduledAt = survey.scheduledAt ? new Date(survey.scheduledAt) : null

    // Active: status is active (regardless of dates)
    if (survey.status === SurveyStatus.ACTIVE) {
      return (
        <Badge className="bg-green-100 text-green-800 border-green-200">
          Active
        </Badge>
      )
    }

    // Paused: status is paused
    if (survey.status === SurveyStatus.PAUSED) {
      return (
        <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">
          Paused
        </Badge>
      )
    }

    // Stopped: status is stopped
    if (survey.status === SurveyStatus.STOPPED) {
      return (
        <Badge className="bg-orange-100 text-orange-800 border-orange-200">
          Stopped
        </Badge>
      )
    }

    // Past: status is closed
    if (survey.status === SurveyStatus.CLOSED) {
      return (
        <Badge className="bg-gray-100 text-gray-800 border-gray-200">
          Past
        </Badge>
      )
    }

    // Upcoming: status is scheduled OR (status is draft with scheduledAt in future)
    if (
      survey.status === SurveyStatus.SCHEDULED ||
      (survey.status === SurveyStatus.DRAFT && scheduledAt && scheduledAt > now)
    ) {
      return (
        <Badge className="bg-blue-100 text-blue-800 border-blue-200">
          Upcoming
        </Badge>
      )
    }

    // Default: Draft without scheduled date (no badge)
    return null
  }

  const canStartSurvey = (survey: any) => {
    // Check if survey status allows starting
    const statusAllowsStart = survey.status === SurveyStatus.DRAFT || 
                              survey.status === SurveyStatus.SCHEDULED || 
                              survey.status === SurveyStatus.PAUSED
    
    // All users (including CEO/Admin/HR) can only start surveys they created
    return statusAllowsStart && survey.createdBy === user?.id
  }

  const canPauseSurvey = (survey: any) => {
    return survey.status === SurveyStatus.ACTIVE
  }

  const canStopSurvey = (survey: any) => {
    return survey.status === SurveyStatus.ACTIVE || survey.status === SurveyStatus.PAUSED
  }

  const canCloseSurvey = (survey: any) => {
    return survey.status === SurveyStatus.ACTIVE || 
           survey.status === SurveyStatus.PAUSED || 
           survey.status === SurveyStatus.STOPPED
  }

  const getDurationText = (survey: any) => {
    if (!survey.scheduledAt) return null;
    
    const startDate = new Date(survey.scheduledAt);
    let endDate: Date;
    
    if (survey.endDate) {
      endDate = new Date(survey.endDate);
    } else {
      // Calculate duration based on common patterns
      // Default to 1 week if no end date
      endDate = new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000);
    }
    
    const diffTime = endDate.getTime() - startDate.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 7) return '1 Week';
    if (diffDays === 30) return '1 Month';
    return `${diffDays} Days`;
  };

  const getSectionStats = (survey: any) => {
    const sections = survey.sections || [];
    const sectionCount = sections.length;
    
    // Count eNPS questions: 1 for survey-level (if exists) + 1 per section
    let enpsCount = 0;
    if (survey.enpsQuestion || survey.enps_question) {
      enpsCount++;
    }
    enpsCount += sections.filter((s: any) => s.enpsQuestion || s.enps_question).length;
    
    // Count total custom questions across all sections
    const customQuestionCount = sections.reduce((total: number, section: any) => {
      const questions = section.questions || [];
      return total + questions.length;
    }, 0);
    
    return {
      sectionCount,
      enpsCount,
      customQuestionCount,
    };
  };

  // Get unique creators from surveys for the filter dropdown
  const uniqueCreators = useMemo(() => {
    // Always return an array to maintain consistent hook behavior
    if (!surveys || !isAdminOrCEOOrHR) return []
    if (!organizationUsers || organizationUsers.length === 0) return []
    
    const creatorIds = new Set(surveys.map((s: any) => s.createdBy).filter(Boolean))
    return Array.from(creatorIds)
      .map((creatorId: string) => {
        const user = organizationUsers.find((u: any) => u.id === creatorId)
        if (!user) return null
        return {
          id: creatorId,
          name: user.name,
          email: user.email,
          role: user.role,
        }
      })
      .filter(Boolean)
      .sort((a: any, b: any) => a.name.localeCompare(b.name))
  }, [surveys, organizationUsers, isAdminOrCEOOrHR])

  // Filter surveys based on search query, anonymous status, timeline, and created by
  const filteredSurveys = surveys?.filter((survey) => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        survey.title?.toLowerCase().includes(query) ||
        survey.description?.toLowerCase().includes(query) ||
        // Search in sections
        survey.sections?.some((section: any) => {
          const sectionMatches =
            section.title?.toLowerCase().includes(query) ||
            section.description?.toLowerCase().includes(query) ||
            // Search in section questions
            section.questions?.some((question: any) =>
              question.question?.toLowerCase().includes(query)
            );
          return sectionMatches;
        });
      
      if (!matchesSearch) return false;
    }

    // Anonymous filter
    if (anonymousFilter !== "all") {
      const isAnonymous = survey.isAnonymous !== false; // Default to true if undefined
      if (anonymousFilter === "anonymous" && !isAnonymous) {
        return false;
      }
      if (anonymousFilter === "non-anonymous" && isAnonymous) {
        return false;
      }
    }

    // Timeline filter
    if (timelineFilter !== "all") {
      const now = new Date();
      const scheduledAt = survey.scheduledAt ? new Date(survey.scheduledAt) : null;

      switch (timelineFilter) {
        case "active":
          if (survey.status !== SurveyStatus.ACTIVE) return false;
          break;
        case "upcoming":
          if (
            survey.status !== SurveyStatus.SCHEDULED &&
            !(survey.status === SurveyStatus.DRAFT && scheduledAt && scheduledAt > now)
          ) {
            return false;
          }
          break;
        case "past":
          if (survey.status !== SurveyStatus.CLOSED) return false;
          break;
        case "draft":
          if (survey.status !== SurveyStatus.DRAFT || (scheduledAt && scheduledAt > now)) {
            return false;
          }
          break;
        case "paused":
          if (survey.status !== SurveyStatus.PAUSED) return false;
          break;
        case "stopped":
          if (survey.status !== SurveyStatus.STOPPED) return false;
          break;
      }
    }

    // Created by filter (only for CEO/Admin/HR)
    if (isAdminOrCEOOrHR && createdByFilter !== "all") {
      if (survey.createdBy !== createdByFilter) {
        return false;
      }
    }

    return true;
  }) || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Surveys</h1>
        <p className="text-muted-foreground">
          Create and manage employee engagement surveys
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search by title, description, sections, or questions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="w-full sm:w-48">
              <Select value={anonymousFilter} onValueChange={setAnonymousFilter}>
                <SelectTrigger>
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="All Surveys" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Surveys</SelectItem>
                  <SelectItem value="anonymous">Anonymous</SelectItem>
                  <SelectItem value="non-anonymous">Non-Anonymous</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-full sm:w-48">
              <Select value={timelineFilter} onValueChange={setTimelineFilter}>
                <SelectTrigger>
                  <Calendar className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="All Timelines" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Timelines</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="upcoming">Upcoming</SelectItem>
                  <SelectItem value="past">Past</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="paused">Paused</SelectItem>
                  <SelectItem value="stopped">Stopped</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {isAdminOrCEOOrHR && (
              <div className="w-full sm:w-64">
                <Select value={createdByFilter} onValueChange={setCreatedByFilter}>
                  <SelectTrigger>
                    <User className="mr-2 h-4 w-4" />
                    <SelectValue placeholder="All Creators" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Creators</SelectItem>
                    {uniqueCreators.map((creator: any) => (
                      <SelectItem key={creator.id} value={creator.id}>
                        <span className="font-medium">
                          {creator.id === user?.id ? 'My' : creator.name} ({creator.role})
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <div className="mt-4 pt-4 border-t border-slate-200">
            <p className="text-sm text-slate-600">
              <span className="font-semibold text-slate-900">{filteredSurveys.length}</span>{" "}
              {filteredSurveys.length === 1 ? "survey" : "surveys"}
              {searchQuery || anonymousFilter !== "all" || timelineFilter !== "all" || (isAdminOrCEOOrHR && createdByFilter !== "all") ? (
                <span className="text-slate-500">
                  {" "}of {surveys?.length || 0} total
                </span>
              ) : null}
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {filteredSurveys.map((survey) => {
          const stats = getSectionStats(survey);
          return (
          <SurveyCardWithStats 
            key={survey.id} 
            survey={survey} 
            stats={stats}
            isAdminOrCEOOrHR={isAdminOrCEOOrHR}
            isDepartmentOrTeamManager={isDepartmentOrTeamManager}
            user={user}
            startSurveyMutation={startSurveyMutation}
            pauseSurveyMutation={pauseSurveyMutation}
            stopSurveyMutation={stopSurveyMutation}
            closeSurveyMutation={closeSurveyMutation}
            deleteMutation={deleteMutation}
            handleCloneClick={handleCloneClick}
            getStatusBadge={getStatusBadge}
            getTimelineBadge={getTimelineBadge}
            canStartSurvey={canStartSurvey}
            canPauseSurvey={canPauseSurvey}
            canStopSurvey={canStopSurvey}
            canCloseSurvey={canCloseSurvey}
            getDurationText={getDurationText}
            setSelectedSurveyForAssignment={setSelectedSurveyForAssignment}
            setAssignmentDialogOpen={setAssignmentDialogOpen}
            canEditOrDeleteSurvey={canEditOrDeleteSurvey}
            canPauseOrStopSurvey={canPauseOrStopSurvey}
          />
          );
        })}
      </div>

      {filteredSurveys.length === 0 && surveys && surveys.length > 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground">No surveys match your filters. Try adjusting your search criteria.</p>
          </CardContent>
        </Card>
      )}

      {surveys?.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground">No surveys yet. Use the "Create Survey" button in the sidebar to get started!</p>
          </CardContent>
        </Card>
      )}

      {/* Survey Assignments Dialog */}
      <Dialog open={assignmentDialogOpen} onOpenChange={setAssignmentDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Survey Assignments</DialogTitle>
            <DialogDescription>
              {selectedSurveyForAssignment?.title ? `View who "${selectedSurveyForAssignment.title}" is assigned to` : "View survey assignments"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {selectedSurveyForAssignment && (
              <>
                {selectedSurveyForAssignment.targetAllEmployees ? (
                  <div className="space-y-2">
                    <Label className="text-base font-semibold">All Employees</Label>
                    <p className="text-sm text-muted-foreground">This survey is assigned to all employees in the organization.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {selectedSurveyForAssignment.targetDepartments && selectedSurveyForAssignment.targetDepartments.length > 0 && (
                      <div className="space-y-2">
                        <Label className="text-base font-semibold">Departments</Label>
                        <div className="flex flex-wrap gap-2">
                          {selectedSurveyForAssignment.targetDepartments.map((deptId: string) => {
                            const dept = departments?.find((d) => d.id === deptId)
                            return (
                              <Badge key={deptId} variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                {dept?.name || deptId}
                              </Badge>
                            )
                          })}
                        </div>
                      </div>
                    )}
                    {selectedSurveyForAssignment.targetTeams && selectedSurveyForAssignment.targetTeams.length > 0 && (
                      <div className="space-y-2">
                        <Label className="text-base font-semibold">Teams</Label>
                        <div className="flex flex-wrap gap-2">
                          {selectedSurveyForAssignment.targetTeams.map((teamId: string) => {
                            const team = teams?.find((t) => t.id === teamId)
                            return (
                              <Badge key={teamId} variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                {team?.name || teamId}
                              </Badge>
                            )
                          })}
                        </div>
                      </div>
                    )}
                    {selectedSurveyForAssignment.targetLocations && selectedSurveyForAssignment.targetLocations.length > 0 && (
                      <div className="space-y-2">
                        <Label className="text-base font-semibold">Locations</Label>
                        <div className="flex flex-wrap gap-2">
                          {selectedSurveyForAssignment.targetLocations.map((locationId: string) => {
                            const location = locations?.find((l) => l.id === locationId)
                            return (
                              <Badge key={locationId} variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                                {location?.name || locationId}
                              </Badge>
                            )
                          })}
                        </div>
                      </div>
                    )}
                    {(!selectedSurveyForAssignment.targetDepartments || selectedSurveyForAssignment.targetDepartments.length === 0) &&
                     (!selectedSurveyForAssignment.targetTeams || selectedSurveyForAssignment.targetTeams.length === 0) &&
                     (!selectedSurveyForAssignment.targetLocations || selectedSurveyForAssignment.targetLocations.length === 0) && (
                      <p className="text-sm text-muted-foreground">No specific assignments. This survey may be available to all employees.</p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setAssignmentDialogOpen(false)
                setSelectedSurveyForAssignment(null)
              }}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Clone Survey Dialog */}
      <Dialog open={cloneDialogOpen} onOpenChange={setCloneDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Clone Survey</DialogTitle>
            <DialogDescription>
              Create a copy of this survey. Enter a unique title for the cloned survey.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="clone-title">Survey Title *</Label>
              <Input
                id="clone-title"
                value={cloneTitle}
                onChange={(e) => setCloneTitle(e.target.value)}
                placeholder="Enter survey title"
                disabled={cloneMutation.isPending}
              />
              <p className="text-xs text-muted-foreground">
                The title must be unique within your organization.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="continue-editing"
                checked={continueEditing}
                onCheckedChange={(checked) => setContinueEditing(checked as boolean)}
                disabled={cloneMutation.isPending}
              />
              <Label htmlFor="continue-editing" className="text-sm font-normal cursor-pointer">
                Continue editing the cloned survey after creation
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCloneDialogOpen(false)
                setCloneTitle("")
                setContinueEditing(false)
                setSurveyToClone(null)
              }}
              disabled={cloneMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCloneSubmit}
              disabled={cloneMutation.isPending || !cloneTitle.trim()}
            >
              {cloneMutation.isPending ? "Cloning..." : "Clone Survey"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function SurveyCardWithStats({ 
  survey, 
  stats, 
  isAdminOrCEOOrHR,
  isDepartmentOrTeamManager,
  user,
  startSurveyMutation,
  pauseSurveyMutation,
  stopSurveyMutation,
  closeSurveyMutation,
  deleteMutation,
  handleCloneClick,
  getStatusBadge,
  getTimelineBadge,
  canStartSurvey,
  canPauseSurvey,
  canStopSurvey,
  canCloseSurvey,
  getDurationText,
  setSelectedSurveyForAssignment,
  setAssignmentDialogOpen,
  canEditOrDeleteSurvey,
  canPauseOrStopSurvey,
}: any) {
  // Allow viewing responses if user is Admin/CEO/HR, or if user is Department/Team Manager and created this survey
  const canViewResponses = isAdminOrCEOOrHR || (isDepartmentOrTeamManager && survey.createdBy === user?.id)
  
  const { data: responseStats } = useQuery({
    queryKey: ["survey-response-stats", survey.id],
    queryFn: () => apiService.getSurveyResponseStats(survey.id),
    enabled: canViewResponses,
  })

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center justify-between gap-4 mb-2">
              <CardTitle className="text-xl">{survey.title}</CardTitle>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {getTimelineBadge(survey)}
                      {canStartSurvey(survey) && (
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => startSurveyMutation.mutate(survey.id)}
                          disabled={startSurveyMutation.isPending}
                        >
                          <Play className="mr-2 h-4 w-4" />
                          {survey.status === SurveyStatus.PAUSED ? "Resume" : "Start"}
                        </Button>
                      )}
                      {canPauseSurvey(survey) && canPauseOrStopSurvey(survey) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => pauseSurveyMutation.mutate(survey.id)}
                          disabled={pauseSurveyMutation.isPending}
                        >
                          <Pause className="mr-2 h-4 w-4" />
                          Pause
                        </Button>
                      )}
                      {canStopSurvey(survey) && canPauseOrStopSurvey(survey) && (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => stopSurveyMutation.mutate(survey.id)}
                          disabled={stopSurveyMutation.isPending}
                        >
                          <Square className="mr-2 h-4 w-4" />
                          Stop
                        </Button>
                      )}
                      {canCloseSurvey(survey) && survey.status !== SurveyStatus.ACTIVE && survey.status !== SurveyStatus.PAUSED && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => closeSurveyMutation.mutate(survey.id)}
                          disabled={closeSurveyMutation.isPending}
                        >
                          <XCircle className="mr-2 h-4 w-4" />
                          Close
                        </Button>
                      )}
                    </div>
                  </div>
                  {survey.description && (
                    <CardDescription className="mb-3">{survey.description}</CardDescription>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    {getStatusBadge(survey.status)}
                    {survey.scheduledAt && !isNaN(new Date(survey.scheduledAt).getTime()) && (
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                        <Calendar className="w-3 h-3 mr-1" />
                        {format(new Date(survey.scheduledAt), "MMM d, yyyy")}
                      </Badge>
                    )}
                    {getDurationText(survey) && (
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                        Duration: {getDurationText(survey)}
                      </Badge>
                    )}
                    {survey.createdByName && (
                      <Badge variant="outline" className="bg-cyan-50 text-cyan-700 border-cyan-200">
                        Created by: {survey.createdByName}
                      </Badge>
                    )}
                    {survey.isAnonymous !== false ? (
                      <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                        <UserX className="w-3 h-3 mr-1" />
                        Anonymous
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-pink-50 text-pink-700 border-pink-200">
                        <User className="w-3 h-3 mr-1" />
                        Non-anonymous
                      </Badge>
                    )}
                  </div>
                  {/* Section Titles Row */}
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                      {stats.sectionCount} {stats.sectionCount === 1 ? 'Section' : 'Sections'}
                    </Badge>
                    <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
                      {stats.enpsCount} eNPS {stats.enpsCount === 1 ? 'Question' : 'Questions'}
                    </Badge>
                    <Badge variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200">
                      {stats.customQuestionCount} {stats.customQuestionCount === 1 ? 'Question' : 'Questions'}
                    </Badge>
                    {survey.sections && survey.sections.length > 0 && (
                      <>
                        {survey.sections.map((section: any) => (
                          <Badge
                            key={section.id || section.title}
                            variant="outline"
                            className="bg-slate-50 text-slate-600 border-slate-200 text-xs font-normal uppercase"
                          >
                            {section.title}
                          </Badge>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  Created: {
                    survey.createdAt && !isNaN(new Date(survey.createdAt).getTime())
                      ? format(new Date(survey.createdAt), "MMM d, yyyy")
                      : "N/A"
                  }
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" asChild>
                    <Link to={`/surveys/${survey.id}/preview`}>
                      <Eye className="mr-2 h-4 w-4" />
                      Preview
                    </Link>
                  </Button>
                  {survey.status === SurveyStatus.CLOSED || 
                   survey.status === SurveyStatus.ACTIVE || 
                   survey.status === SurveyStatus.PAUSED || 
                   survey.status === SurveyStatus.STOPPED ? (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      disabled
                    >
                      <Pencil className="mr-2 h-4 w-4" />
                      Edit
                    </Button>
                  ) : canEditOrDeleteSurvey(survey) ? (
                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/surveys/${survey.id}/edit`}>
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit
                      </Link>
                    </Button>
                  ) : (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      disabled
                      title="You can only edit surveys you created"
                    >
                      <Pencil className="mr-2 h-4 w-4" />
                      Edit
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCloneClick(survey.id, survey.title)}
                  >
                    <Copy className="mr-2 h-4 w-4" />
                    Clone
                  </Button>
                  {canEditOrDeleteSurvey(survey) ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteMutation.mutate(survey.id)}
                      disabled={
                        survey.status === SurveyStatus.CLOSED ||
                        survey.status === SurveyStatus.ACTIVE ||
                        survey.status === SurveyStatus.PAUSED ||
                        survey.status === SurveyStatus.STOPPED
                      }
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled
                      title="You can only delete surveys you created"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </Button>
                  )}
                </div>
              </div>
              
              {/* Response Statistics Row - For Admin/CEO/HR or Department/Team Managers for their own surveys */}
              {canViewResponses && (
                <div className="mt-4 pt-4 border-t border-slate-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-6">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                        <span className="text-sm text-slate-600">
                          <span className="font-semibold text-slate-900">
                            {responseStats?.submitted_count || 0}
                          </span>{" "}
                          Submitted
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-amber-600" />
                        <span className="text-sm text-slate-600">
                          <span className="font-semibold text-slate-900">
                            {responseStats?.in_progress_count || 0}
                          </span>{" "}
                          In Progress
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          setSelectedSurveyForAssignment(survey)
                          setAssignmentDialogOpen(true)
                        }}
                      >
                        <Users className="mr-2 h-4 w-4" />
                        View Assignments
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        asChild
                        disabled={!responseStats?.submitted_count || responseStats.submitted_count === 0}
                      >
                        <Link to={`/surveys/${survey.id}/responses`}>
                          <FileText className="mr-2 h-4 w-4" />
                          View Responses
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
  )
}

