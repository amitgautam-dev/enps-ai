import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, ArrowRight } from "lucide-react"
import type { Survey } from "@/types"

interface SurveyEnpsPageProps {
  survey: Survey
  enpsScore?: number
  onUpdate: (score: number) => void
  onNext: () => void
  onBack: () => void
  isSubmitting?: boolean
  isLastPage?: boolean
}

export function SurveyEnpsPage({
  survey,
  enpsScore,
  onUpdate,
  onNext,
  onBack,
  isSubmitting = false,
  isLastPage = false,
}: SurveyEnpsPageProps) {
  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl mb-2">{survey.title}</CardTitle>
        {survey.description && (
          <CardDescription className="text-base">{survey.description}</CardDescription>
        )}
        <div className="mt-3">
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            Survey eNPS Question
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-8">
        <div className="space-y-4 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
          <div className="flex items-center gap-2 mb-4">
            <h3 className="text-lg font-semibold text-slate-900">
              {survey.enpsQuestion}
            </h3>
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
                  onClick={() => onUpdate(i)}
                  className={`
                    py-4 px-3 rounded-lg border-2 transition-all font-semibold text-base
                    ${
                      enpsScore === i
                        ? "bg-blue-600 text-white border-blue-600 shadow-md scale-105"
                        : "bg-white text-slate-700 border-slate-300 hover:border-blue-400 hover:bg-blue-50"
                    }
                  `}
                >
                  {i}
                </button>
              ))}
            </div>
            {enpsScore !== undefined && (
              <div className="mt-4 p-4 bg-white rounded-lg border border-blue-200">
                <p className="text-sm text-slate-600">
                  <span className="font-semibold">Selected: {enpsScore}</span>
                  {enpsScore >= 9 && " - Promoter"}
                  {enpsScore >= 7 && enpsScore <= 8 && " - Passive"}
                  {enpsScore <= 6 && " - Detractor"}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between pt-6 border-t border-slate-200">
          <Button variant="outline" onClick={onBack} className="flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>

          <Button
            onClick={onNext}
            disabled={enpsScore === undefined || isSubmitting}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
          >
            {isSubmitting ? "Submitting..." : isLastPage ? "Submit Survey" : "Continue"}
            {!isSubmitting && <ArrowRight className="h-4 w-4" />}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

