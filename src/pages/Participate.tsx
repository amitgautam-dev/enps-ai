import { useQuery } from "@tanstack/react-query"
import { apiService } from "@/services/api"
import { useAuth } from "@/hooks/useAuth"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { SurveyStatus, UserRole } from "@/types"
import { FileText, Calendar, ArrowRight } from "lucide-react"
import { Link } from "react-router-dom"
import { format } from "date-fns"

export function Participate() {
  const { user } = useAuth()
  const { data: surveys, isLoading } = useQuery({
    queryKey: ["surveys"],
    queryFn: () => apiService.getSurveys(),
  })

  // Filter for surveys assigned to the current user
  const availableSurveys = surveys?.filter((survey) => {
    // Only show active or paused surveys
    if (survey.status !== SurveyStatus.ACTIVE && survey.status !== SurveyStatus.PAUSED) {
      return false
    }

    if (!user) {
      return false
    }

    // CEO and Admin can see all active/paused surveys
    // Check both the enum value and string value to ensure compatibility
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

    // Check if user's department is in target departments
    if (user.departmentId && targetDepartments.length > 0 && targetDepartments.includes(user.departmentId)) {
      return true
    }

    // Check if user's team is in target teams
    if (user.teamId && targetTeams.length > 0 && targetTeams.includes(user.teamId)) {
      return true
    }

    // Check if user's location is in target locations
    if (user.locationId && targetLocations.length > 0 && targetLocations.includes(user.locationId)) {
      return true
    }

    return false
  }) ?? []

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

      {availableSurveys.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mb-4 opacity-50" />
            <p className="text-muted-foreground text-center">
              No surveys assigned to you at this time. Check back later!
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {availableSurveys.map((survey) => (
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
                            : "bg-yellow-100 text-yellow-800"
                        }
                      >
                        {survey.status === SurveyStatus.ACTIVE ? "Active" : "Paused"}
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
                <div className="flex items-center justify-between">
                  <div className="text-sm text-muted-foreground">
                    {survey.status === SurveyStatus.PAUSED
                      ? "This survey is currently paused"
                      : "Ready for your feedback"}
                  </div>
                  <Button asChild variant="default" disabled={survey.status === SurveyStatus.PAUSED}>
                    <Link to={`/surveys/${survey.id}/take`}>
                      {survey.status === SurveyStatus.PAUSED ? "View Survey" : "Take Survey"}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

