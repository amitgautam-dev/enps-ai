import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { apiService } from "@/services/api"
import { useAuth } from "@/hooks/useAuth"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { SurveyStatus, UserRole } from "@/types"
import { FileText, Calendar, ArrowRight, Pause, StopCircle, Eye, Lock, Clock, CheckCircle } from "lucide-react"
import { Link } from "react-router-dom"
import { format } from "date-fns"

export function Participate() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState("ongoing")
  const [selectedSurveyId, setSelectedSurveyId] = useState<string | null>(null)
  const { data: surveys, isLoading } = useQuery({
    queryKey: ["surveys"],
    queryFn: () => apiService.getSurveys(),
  })

  // Fetch user's response for the selected survey
  const { data: myResponse, isLoading: isLoadingResponse } = useQuery({
    queryKey: ["myResponse", selectedSurveyId],
    queryFn: () => {
      if (!selectedSurveyId) throw new Error("No survey selected")
      return apiService.getMyResponse(selectedSurveyId)
    },
    enabled: !!selectedSurveyId,
    retry: false,
  })

  // Helper function to check if survey is assigned to user
  const isSurveyAssignedToUser = (survey: any) => {
    if (!user) {
      return false
    }

    // CEO and Admin can see all surveys
    const isCEO = user.role === UserRole.CEO || user.role === 'ceo'
    const isAdmin = user.role === UserRole.ADMIN || user.role === 'admin'
    
    if (isCEO || isAdmin) {
      return true
    }

    // If survey targets all employees, include it
    if (survey.targetAllEmployees === true) {
      return true
    }

    // Normalize arrays (handle null/undefined)
    const targetDepartments = Array.isArray(survey.targetDepartments) ? survey.targetDepartments : []
    const targetTeams = Array.isArray(survey.targetTeams) ? survey.targetTeams : []
    const targetLocations = Array.isArray(survey.targetLocations) ? survey.targetLocations : []

    // If specific departments are targeted, check if user is in one of them
    if (targetDepartments.length > 0) {
      if (user.departmentId && targetDepartments.includes(user.departmentId)) {
        // If teams are also specified, user must be in one of those teams
        if (targetTeams.length > 0) {
          // User is in a targeted team
          if (user.teamId && targetTeams.includes(user.teamId)) {
            return true
          }
          // User is not in any targeted team, so they shouldn't see it
          // Note: "No Team Assigned" users would need special handling if that option was selected
          // For now, if teams are specified, only users in those teams see it
          return false
        }
        // No teams specified, so all users in the department (including managers) should see it
        return true
      }
      return false
    }

    // If only teams are specified (no departments), check if user is in one of those teams
    if (targetTeams.length > 0) {
      if (user.teamId && targetTeams.includes(user.teamId)) {
        return true
      }
      // User is not in any targeted team
      return false
    }

    // Check if user's location is in target locations
    if (user.locationId && targetLocations.length > 0 && targetLocations.includes(user.locationId)) {
      return true
    }

    return false
  }

  // Filter for ongoing surveys (active, paused, stopped) assigned to user
  const ongoingSurveys = surveys?.filter((survey) => {
    const isOngoing = survey.status === SurveyStatus.ACTIVE || 
                     survey.status === SurveyStatus.PAUSED || 
                     survey.status === SurveyStatus.STOPPED
    return isOngoing && isSurveyAssignedToUser(survey)
  }) ?? []

  // Filter for closed surveys assigned to user
  const closedSurveys = surveys?.filter((survey) => {
    return survey.status === SurveyStatus.CLOSED && isSurveyAssignedToUser(survey)
  }) ?? []

  // Render survey card component
  const renderSurveyCard = (survey: any) => (
    <Card key={survey.id} className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-xl mb-2">{survey.title}</CardTitle>
            {survey.description && (
              <CardDescription className="mb-3">{survey.description}</CardDescription>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                className={
                  survey.status === SurveyStatus.ACTIVE
                    ? "bg-green-100 text-green-800"
                    : survey.status === SurveyStatus.PAUSED
                    ? "bg-yellow-100 text-yellow-800"
                    : survey.status === SurveyStatus.STOPPED
                    ? "bg-red-100 text-red-800"
                    : "bg-gray-100 text-gray-800"
                }
              >
                {survey.status === SurveyStatus.ACTIVE
                  ? "Active"
                  : survey.status === SurveyStatus.PAUSED
                  ? "Paused"
                  : survey.status === SurveyStatus.STOPPED
                  ? "Stopped"
                  : "Closed"}
              </Badge>
              {survey.scheduledAt && !isNaN(new Date(survey.scheduledAt).getTime()) && (
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                  <Calendar className="w-3 h-3 mr-1" />
                  Started: {format(new Date(survey.scheduledAt), "MMM d, yyyy")}
                </Badge>
              )}
              {survey.endDate && !isNaN(new Date(survey.endDate).getTime()) && (
                <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">
                  Ends: {format(new Date(survey.endDate), "MMM d, yyyy")}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {survey.status === SurveyStatus.PAUSED && (
          <Alert className="mb-4 border-yellow-200 bg-yellow-50">
            <Pause className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="text-yellow-800 font-medium">
              This survey is currently paused. Please check back later to participate.
            </AlertDescription>
          </Alert>
        )}
        {survey.status === SurveyStatus.STOPPED && (
          <>
            <Alert className="mb-4 border-red-200 bg-red-50">
              <StopCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800 font-medium">
                This survey has been stopped and is no longer accepting responses.
              </AlertDescription>
            </Alert>
            {survey.isAnonymous !== false && (
              <Alert className="mb-4 border-orange-200 bg-orange-50">
                <Lock className="h-4 w-4 text-orange-600" />
                <AlertDescription className="text-orange-800 font-medium">
                  Since this survey was anonymous, we cannot show your responses.
                </AlertDescription>
              </Alert>
            )}
          </>
        )}
        {survey.status === SurveyStatus.CLOSED && survey.isAnonymous !== false && (
          <Alert className="mb-4 border-orange-200 bg-orange-50">
            <Lock className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800 font-medium">
              Since this survey was anonymous, we cannot show your responses.
            </AlertDescription>
          </Alert>
        )}
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            {survey.status === SurveyStatus.ACTIVE && "Ready for your feedback"}
            {survey.status === SurveyStatus.CLOSED && "This survey is now closed"}
          </div>
          <div className="flex gap-2">
            {(survey.status === SurveyStatus.STOPPED || survey.status === SurveyStatus.CLOSED) && 
             survey.isAnonymous === false && (
              <Button
                variant="outline"
                onClick={() => setSelectedSurveyId(survey.id)}
              >
                <Eye className="mr-2 h-4 w-4" />
                View My Response
              </Button>
            )}
            {survey.status === SurveyStatus.PAUSED || survey.status === SurveyStatus.STOPPED ? (
              <Button variant="default" disabled>
                Take Survey
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : survey.status === SurveyStatus.CLOSED ? (
              <Button variant="outline" disabled>
                Closed
              </Button>
            ) : (
              <Button asChild variant="default">
                <Link to={`/surveys/${survey.id}/take`}>
                  Take Survey
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Participate</h1>
          <p className="text-muted-foreground">Loading surveys...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Participate</h1>
        <p className="text-muted-foreground">
          Share your feedback and help improve our workplace
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="mb-8">
          <TabsList className="inline-flex h-auto p-1 bg-slate-100 rounded-lg border border-slate-200">
            <TabsTrigger 
              value="ongoing" 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 data-[state=active]:border data-[state=active]:border-blue-200 hover:bg-slate-50 whitespace-nowrap"
            >
              <Clock className="w-4 h-4" />
              <span className="font-medium">Ongoing</span>
            </TabsTrigger>
            <TabsTrigger 
              value="closed" 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-green-50 data-[state=active]:text-green-700 data-[state=active]:border data-[state=active]:border-green-200 hover:bg-slate-50 whitespace-nowrap"
            >
              <CheckCircle className="w-4 h-4" />
              <span className="font-medium">Closed</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="ongoing" className="mt-6">
          <div className="animate-in fade-in-50 duration-300">
            {ongoingSurveys.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <FileText className="h-12 w-12 text-muted-foreground mb-4 opacity-50" />
                  <p className="text-muted-foreground text-center">
                    No ongoing surveys assigned to you at this time. Check back later!
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {ongoingSurveys.map(renderSurveyCard)}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="closed" className="mt-6">
          <div className="animate-in fade-in-50 duration-300">
            {closedSurveys.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <FileText className="h-12 w-12 text-muted-foreground mb-4 opacity-50" />
                  <p className="text-muted-foreground text-center">
                    No closed surveys assigned to you at this time.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {closedSurveys.map(renderSurveyCard)}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Slideout panel for viewing user's response */}
      <Sheet open={!!selectedSurveyId} onOpenChange={(open) => !open && setSelectedSurveyId(null)}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>My Response</SheetTitle>
            <SheetDescription>
              View your submitted response for this survey
            </SheetDescription>
          </SheetHeader>
          {isLoadingResponse ? (
            <div className="flex items-center justify-center py-12">
              <p className="text-muted-foreground">Loading your response...</p>
            </div>
          ) : myResponse ? (
            <div className="mt-6 space-y-6">
              {myResponse.enpsScore !== null && myResponse.enpsScore !== undefined && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">eNPS Score</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold">{myResponse.enpsScore}</div>
                    <p className="text-sm text-muted-foreground mt-2">
                      Submitted on {format(new Date(myResponse.submittedAt), "MMM d, yyyy 'at' h:mm a")}
                    </p>
                  </CardContent>
                </Card>
              )}
              
              {myResponse.answers && myResponse.answers.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Your Answers</h3>
                  {Object.entries(
                    myResponse.answers.reduce((acc: Record<string, typeof myResponse.answers>, answer) => {
                      const sectionKey = answer.sectionId || 'no-section'
                      if (!acc[sectionKey]) {
                        acc[sectionKey] = []
                      }
                      acc[sectionKey].push(answer)
                      return acc
                    }, {})
                  ).map(([sectionKey, answers]) => {
                    const sectionTitle = answers[0]?.sectionTitle
                    return (
                      <div key={sectionKey} className="space-y-3">
                        {sectionTitle && (
                          <h4 className="font-medium text-base border-b pb-2">{sectionTitle}</h4>
                        )}
                        {answers
                          .sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0))
                          .map((answer, idx) => (
                            <Card key={`${answer.questionId}-${idx}`}>
                              <CardHeader>
                                <CardTitle className="text-sm font-medium">
                                  {answer.question || `Question ${idx + 1}`}
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                {answer.type === 'rating' || answer.type === 'multiple_choice' ? (
                                  <div className="text-lg font-semibold">
                                    {answer.answerNumber !== null && answer.answerNumber !== undefined
                                      ? answer.answerNumber
                                      : answer.answerText}
                                    {answer.type === 'multiple_choice' && answer.options && (
                                      <span className="text-sm text-muted-foreground ml-2">
                                        {answer.answerNumber !== null && answer.answerNumber !== undefined
                                          ? `(${answer.options[answer.answerNumber]})`
                                          : ''}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <p className="text-sm whitespace-pre-wrap">{answer.answerText || 'No answer provided'}</p>
                                )}
                              </CardContent>
                            </Card>
                          ))}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center py-12">
              <p className="text-muted-foreground">No response found</p>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}

