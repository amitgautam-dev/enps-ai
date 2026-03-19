import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { apiService } from "@/services/api"
import { useAuth } from "@/hooks/useAuth"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { ArrowLeft, ArrowRight, Save, CheckCircle2, MessageSquare } from "lucide-react"
import { toast } from "sonner"
import { SurveyCoverPage } from "@/components/survey/SurveyCoverPage"
import { SurveyEnpsPage } from "@/components/survey/SurveyEnpsPage"
import { SurveySectionPage } from "@/components/survey/SurveySectionPage"
import { SurveyThankYouPage } from "@/components/survey/SurveyThankYouPage"

type SurveyPage = "cover" | "survey-enps" | "section" | "thankyou"

interface AnswerData {
  questionId: string
  answerText?: string
  answerNumber?: number
}

interface SurveyResponseData {
  enpsScore?: number
  sectionEnpsScores: Record<string, number>
  answers: AnswerData[]
}

export function TakeSurvey() {
  const { id: surveyId } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [currentPage, setCurrentPage] = useState<SurveyPage>("cover")
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0)
  const [responseData, setResponseData] = useState<SurveyResponseData>({
    enpsScore: undefined,
    sectionEnpsScores: {},
    answers: [],
  })
  const [hasLoadedDraft, setHasLoadedDraft] = useState(false)

  const { data: survey, isLoading: surveyLoading } = useQuery({
    queryKey: ["survey", surveyId],
    queryFn: () => apiService.getSurvey(surveyId!),
    enabled: !!surveyId,
  })

  const { data: draftResponse, isLoading: draftLoading, isError: draftError } = useQuery({
    queryKey: ["survey-draft", surveyId],
    queryFn: () => apiService.getDraftResponse(surveyId!),
    enabled: !!surveyId,
    retry: false,
  })

  useEffect(() => {
    if (hasLoadedDraft) return

    if (draftResponse) {
      setResponseData({
        enpsScore: draftResponse.enpsScore || undefined,
        sectionEnpsScores: {},
        answers: draftResponse.answers || [],
      })
      setHasLoadedDraft(true)
      toast.info("Resuming from saved draft")
      return
    }

    if (draftError) {
      // No draft exists, which is fine.
      setHasLoadedDraft(true)
    }
  }, [draftResponse, draftError, hasLoadedDraft])

  const saveDraftMutation = useMutation({
    mutationFn: (data: {
      enpsScore?: number
      answers: AnswerData[]
      sectionEnpsScores: Record<string, number>
    }) => apiService.saveDraftResponse(surveyId!, data),
    onSuccess: () => {
      toast.success("Progress saved! You can resume later.")
    },
    onError: () => {
      toast.error("Failed to save draft")
    },
  })

  const submitMutation = useMutation({
    mutationFn: (data: {
      enpsScore?: number
      answers: AnswerData[]
      sectionEnpsScores: Record<string, number>
    }) => apiService.submitResponse(surveyId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["surveys"] })
      setCurrentPage("thankyou")
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || "Failed to submit survey")
    },
  })

  // Calculate progress
  const calculateProgress = () => {
    if (!survey) return 0
    if (currentPage === "cover") return 0
    if (currentPage === "thankyou") return 100

    const totalSections = (survey.sections?.length || 0) + (survey.enpsQuestion ? 1 : 0)
    const completedSections = currentSectionIndex + (currentPage === "section" ? 1 : 0)
    return Math.round((completedSections / totalSections) * 100)
  }

  // Check if survey is still available
  const isSurveyAvailable = () => {
    if (!survey) return false
    if (survey.status !== "active" && survey.status !== "paused") return false
    
    // Check end date
    if (survey.endDate) {
      const endDate = new Date(survey.endDate)
      const now = new Date()
      if (endDate < now) return false
    }
    
    return true
  }

  const handleSaveDraft = () => {
    saveDraftMutation.mutate(responseData)
  }

  const handleNext = () => {
    if (currentPage === "cover") {
      // Always show survey-level eNPS page if it exists
      if (survey?.enpsQuestion) {
        setCurrentPage("survey-enps")
      } else if (survey?.sections && survey.sections.length > 0) {
        setCurrentPage("section")
        setCurrentSectionIndex(0)
      } else {
        // No eNPS and no sections - submit directly
        handleSubmit()
      }
    } else if (currentPage === "survey-enps") {
      // After survey eNPS, go to sections or submit
      if (survey?.sections && survey.sections.length > 0) {
        setCurrentPage("section")
        setCurrentSectionIndex(0)
      } else {
        handleSubmit()
      }
    } else if (currentPage === "section") {
      if (survey?.sections && currentSectionIndex < survey.sections.length - 1) {
        setCurrentSectionIndex(currentSectionIndex + 1)
      } else {
        handleSubmit()
      }
    }
  }

  const handleBack = () => {
    if (currentPage === "section") {
      if (currentSectionIndex > 0) {
        setCurrentSectionIndex(currentSectionIndex - 1)
      } else {
        // Go back to survey-enps if it exists, otherwise cover
        if (survey?.enpsQuestion) {
          setCurrentPage("survey-enps")
        } else {
          setCurrentPage("cover")
        }
      }
    } else if (currentPage === "survey-enps") {
      setCurrentPage("cover")
    }
  }

  const handleSubmit = () => {
    // Validate required fields
    if (!validateResponse()) {
      toast.error("Please complete all required questions")
      return
    }

    submitMutation.mutate(responseData)
  }

  const validateResponse = (): boolean => {
    // Validate survey-level eNPS
    if (survey?.enpsQuestion && !responseData.enpsScore) {
      return false
    }

    // Validate sections
    if (survey?.sections) {
      for (const section of survey.sections) {
        // Validate section eNPS if exists
        if (section.enpsQuestion && !responseData.sectionEnpsScores[section.id]) {
          return false
        }

        // Validate required questions
        if (section.questions) {
          for (const question of section.questions) {
            if (question.required) {
              const answer = responseData.answers.find((a) => a.questionId === question.id)
              if (!answer || (!answer.answerText && answer.answerNumber === undefined)) {
                return false
              }
            }
          }
        }
      }
    }

    return true
  }

  const updateResponse = (updates: Partial<SurveyResponseData>) => {
    setResponseData((prev) => ({ ...prev, ...updates }))
  }

  if (surveyLoading || (draftLoading && !hasLoadedDraft)) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading survey...</p>
        </div>
      </div>
    )
  }

  if (!survey || !isSurveyAvailable()) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <p className="text-slate-600">
                This survey is no longer available.
              </p>
              <Button onClick={() => navigate("/participate")}>Go Back</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const sections = survey.sections || []
  const currentSection = currentPage === "section" ? sections[currentSectionIndex] : null

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Progress Bar */}
      {currentPage !== "cover" && currentPage !== "thankyou" && (
        <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm border-b border-slate-200 px-6 py-4">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-slate-700">
                {currentPage === "section" && sections.length > 0
                  ? `Section ${currentSectionIndex + 1} of ${sections.length}`
                  : "Progress"}
              </span>
              <span className="text-sm text-slate-500">{calculateProgress()}%</span>
            </div>
            <Progress value={calculateProgress()} className="h-2" />
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto p-6">
        {/* Header Navigation */}
        {currentPage !== "thankyou" && (
          <div className="flex items-center justify-between mb-6">
            <Button
              variant="ghost"
              onClick={() => {
                if (currentPage === "cover") {
                  navigate("/participate")
                } else {
                  handleBack()
                }
              }}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              {currentPage === "cover" ? "Back to Surveys" : "Back"}
            </Button>

            {currentPage !== "cover" && (
              <Button
                variant="outline"
                onClick={handleSaveDraft}
                disabled={saveDraftMutation.isPending}
                className="flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                {saveDraftMutation.isPending ? "Saving..." : "Save Progress"}
              </Button>
            )}
          </div>
        )}

        {/* Page Content */}
        {currentPage === "cover" && (
          <SurveyCoverPage
            survey={survey}
            onStart={() => handleNext()}
          />
        )}

        {currentPage === "survey-enps" && survey.enpsQuestion && (
          <SurveyEnpsPage
            survey={survey}
            enpsScore={responseData.enpsScore}
            onUpdate={(score) => updateResponse({ enpsScore: score })}
            onNext={handleNext}
            onBack={handleBack}
            isSubmitting={submitMutation.isPending}
            isLastPage={!survey.sections || survey.sections.length === 0}
          />
        )}

        {currentPage === "section" && currentSection && (
          <SurveySectionPage
            survey={survey}
            section={currentSection}
            sectionIndex={currentSectionIndex}
            totalSections={sections.length}
            responseData={responseData}
            onUpdate={updateResponse}
            onNext={handleNext}
            onBack={handleBack}
            isLastSection={currentSectionIndex === sections.length - 1}
            isSubmitting={submitMutation.isPending}
          />
        )}

        {currentPage === "thankyou" && (
          <SurveyThankYouPage
            survey={survey}
            onClose={() => navigate("/participate")}
          />
        )}
      </div>
    </div>
  )
}

