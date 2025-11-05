import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckCircle2 } from "lucide-react"
import type { Survey } from "@/types"
import { sanitizeHtml } from "@/lib/utils"

interface SurveyThankYouPageProps {
  survey: Survey
  onClose: () => void
}

export function SurveyThankYouPage({ survey, onClose }: SurveyThankYouPageProps) {
  return (
    <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-200 shadow-xl">
      <CardContent className="pt-12 pb-12">
        <div className="text-center space-y-6 max-w-2xl mx-auto">
          <div className="flex justify-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-lg">
              <CheckCircle2 className="w-10 h-10 text-white" />
            </div>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl font-bold text-slate-900">Thank You!</h1>
            <p className="text-xl text-slate-600">
              Your response has been submitted successfully.
            </p>
          </div>

          {survey.thankYouMessage && (
            <div className="mt-8 p-8 bg-white/80 rounded-xl backdrop-blur-sm border border-white/50 shadow-sm">
              <div 
                className="text-slate-700 leading-relaxed text-lg prose prose-lg max-w-none prose-p:my-2 prose-ul:my-2 prose-ol:my-2 prose-li:my-1 prose-a:text-blue-600 prose-a:underline"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(survey.thankYouMessage) }}
              />
            </div>
          )}

          <div className="mt-10">
            <Button
              size="lg"
              onClick={onClose}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white px-8 py-6 text-lg shadow-lg hover:shadow-xl transition-all"
            >
              Close
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

