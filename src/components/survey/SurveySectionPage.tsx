import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react"
import type { Survey, SurveySection } from "@/types"

interface SurveyResponseData {
  enpsScore?: number
  sectionEnpsScores: Record<string, number>
  answers: Array<{
    questionId: string
    answerText?: string
    answerNumber?: number
  }>
}

interface SurveySectionPageProps {
  survey: Survey
  section: SurveySection
  sectionIndex: number
  totalSections: number
  responseData: SurveyResponseData
  onUpdate: (updates: Partial<SurveyResponseData>) => void
  onNext: () => void
  onBack: () => void
  isLastSection: boolean
  isSubmitting?: boolean
}

export function SurveySectionPage({
  survey,
  section,
  sectionIndex,
  totalSections,
  responseData,
  onUpdate,
  onNext,
  onBack,
  isLastSection,
  isSubmitting = false,
}: SurveySectionPageProps) {
  const [localAnswers, setLocalAnswers] = useState<Record<string, string | number>>(() => {
    const initial: Record<string, string | number> = {}
    responseData.answers.forEach((answer) => {
      if (answer.answerText !== undefined) {
        initial[answer.questionId] = answer.answerText
      } else if (answer.answerNumber !== undefined) {
        initial[answer.questionId] = answer.answerNumber
      }
    })
    return initial
  })

  const [sectionEnpsScore, setSectionEnpsScore] = useState<number | undefined>(
    responseData.sectionEnpsScores[section.id]
  )

  const updateLocalAnswer = (questionId: string, value: string | number) => {
    setLocalAnswers((prev) => ({ ...prev, [questionId]: value }))
    
    // Update response data
    const updatedAnswers = [...responseData.answers]
    const existingIndex = updatedAnswers.findIndex((a) => a.questionId === questionId)
    
    if (existingIndex >= 0) {
      if (typeof value === "string") {
        updatedAnswers[existingIndex] = { questionId, answerText: value }
      } else {
        updatedAnswers[existingIndex] = { questionId, answerNumber: value }
      }
    } else {
      if (typeof value === "string") {
        updatedAnswers.push({ questionId, answerText: value })
      } else {
        updatedAnswers.push({ questionId, answerNumber: value })
      }
    }

    onUpdate({ answers: updatedAnswers })
  }

  const updateSectionEnps = (score: number) => {
    setSectionEnpsScore(score)
    onUpdate({
      sectionEnpsScores: {
        ...responseData.sectionEnpsScores,
        [section.id]: score,
      },
    })
  }

  const handleNext = () => {
    // Save section eNPS if it exists
    if (section.enpsQuestion && sectionEnpsScore !== undefined) {
      updateSectionEnps(sectionEnpsScore)
    }
    onNext()
  }

  const isSectionComplete = () => {
    // Check section eNPS if required
    if (section.enpsQuestion && sectionEnpsScore === undefined) {
      return false
    }

    // Check required questions
    if (section.questions) {
      for (const question of section.questions) {
        if (question.required) {
          const answer = localAnswers[question.id]
          if (answer === undefined || answer === "" || answer === null) {
            return false
          }
        }
      }
    }

    return true
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <CardTitle className="text-2xl mb-2">{section.title}</CardTitle>
            {section.description && (
              <CardDescription className="text-base">{section.description}</CardDescription>
            )}
            <div className="mt-3">
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                Section {sectionIndex + 1} of {totalSections}
              </Badge>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-8">
        {/* Section-level eNPS Question */}
        {section.enpsQuestion && (
          <div className="space-y-4 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
            <div className="flex items-center gap-2 mb-4">
              <Label className="text-lg font-semibold text-slate-900">
                {section.enpsQuestion}
              </Label>
              <Badge className="bg-red-100 text-red-800">Required</Badge>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-slate-600 mb-4">
                Scale: 0-10 (0 = Not at all likely, 10 = Extremely likely)
              </p>
              <div className="grid grid-cols-11 gap-2 max-w-2xl">
                {Array.from({ length: 11 }, (_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => updateSectionEnps(i)}
                    className={`
                      py-3 px-2 rounded-lg border-2 transition-all font-semibold
                      ${
                        sectionEnpsScore === i
                          ? "bg-blue-600 text-white border-blue-600 shadow-md scale-105"
                          : "bg-white text-slate-700 border-slate-300 hover:border-blue-400 hover:bg-blue-50"
                      }
                    `}
                  >
                    {i}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Section Questions */}
        {section.questions && section.questions.length > 0 && (
          <div className="space-y-8">
            <div className="flex items-center gap-2 mb-4">
              <h3 className="text-lg font-semibold text-slate-900">Questions</h3>
            </div>

            {section.questions.map((question, qIndex) => {
              const currentAnswer = localAnswers[question.id]

              return (
                <div key={question.id} className="space-y-3 p-6 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="flex items-start gap-2">
                    <Label className="text-base font-semibold text-slate-900 flex-1">
                      {qIndex + 1}. {question.question}
                    </Label>
                    {question.required && (
                      <Badge className="bg-red-100 text-red-800">Required</Badge>
                    )}
                  </div>

                  {/* Text Question */}
                  {question.type === "text" && (
                    <Textarea
                      value={(currentAnswer as string) || ""}
                      onChange={(e) => updateLocalAnswer(question.id, e.target.value)}
                      placeholder="Enter your answer here..."
                      className="min-h-[120px] bg-white"
                      required={question.required}
                    />
                  )}

                  {/* Multiple Choice Question */}
                  {question.type === "multiple_choice" && question.options && (
                    <RadioGroup
                      value={String(currentAnswer || "")}
                      onValueChange={(value) => updateLocalAnswer(question.id, value)}
                      className="space-y-3"
                    >
                      {question.options.map((option, optIndex) => (
                        <div
                          key={optIndex}
                          className="flex items-center space-x-3 p-3 bg-white rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 transition-colors"
                        >
                          <RadioGroupItem value={option} id={`${question.id}-${optIndex}`} />
                          <Label
                            htmlFor={`${question.id}-${optIndex}`}
                            className="flex-1 cursor-pointer text-slate-700"
                          >
                            {option}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  )}

                  {/* Rating Question */}
                  {question.type === "rating" && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-5 gap-3 max-w-md">
                        {Array.from({ length: 5 }, (_, i) => {
                          const rating = i + 1
                          const isSelected = currentAnswer === rating

                          return (
                            <button
                              key={rating}
                              type="button"
                              onClick={() => updateLocalAnswer(question.id, rating)}
                              className={`
                                py-4 px-4 rounded-lg border-2 transition-all font-semibold
                                ${
                                  isSelected
                                    ? "bg-purple-600 text-white border-purple-600 shadow-md scale-105"
                                    : "bg-white text-slate-700 border-slate-300 hover:border-purple-400 hover:bg-purple-50"
                                }
                              `}
                            >
                              {rating}
                            </button>
                          )
                        })}
                      </div>
                      <div className="flex justify-between text-xs text-slate-500 max-w-md">
                        <span>Poor</span>
                        <span>Excellent</span>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-6 border-t border-slate-200">
          <Button variant="outline" onClick={onBack} className="flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>

          <div className="flex items-center gap-4">
            {isSectionComplete() && (
              <div className="flex items-center gap-2 text-sm text-green-600">
                <CheckCircle2 className="h-4 w-4" />
                <span>Section Complete</span>
              </div>
            )}
            <Button
              onClick={handleNext}
              disabled={!isSectionComplete() || isSubmitting}
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
            >
              {isSubmitting ? "Submitting..." : isLastSection ? "Submit Survey" : "Next Section"}
              {!isSubmitting && <ArrowRight className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

