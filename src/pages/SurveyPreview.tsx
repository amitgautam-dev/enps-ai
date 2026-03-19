import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiService } from '@/services/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, MessageSquare, CheckCircle2 } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { sanitizeHtml } from '@/lib/utils';

export function SurveyPreview() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: survey, isLoading } = useQuery({
    queryKey: ['survey', id],
    queryFn: () => apiService.getSurvey(id!),
    enabled: !!id,
  });

  // Debug: Log survey data
  useEffect(() => {
    if (survey) {
      console.log('Survey data:', survey);
      console.log('Sections:', survey.sections);
      console.log('Sections count:', survey.sections?.length);
      if (survey.sections) {
        survey.sections.forEach((section: any, index: number) => {
          console.log(`Section ${index}:`, section);
        });
      }
    }
  }, [survey]);

  if (isLoading) {
    return (
      <div className="p-6">
        <div>Loading...</div>
      </div>
    );
  }

  if (!survey) {
    return (
      <div className="p-6">
        <div>Survey not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => navigate('/surveys')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Surveys
          </Button>
        </div>

        {/* Cover Message */}
        {survey.coverMessage && (
          <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="text-center space-y-4 py-8">
                <MessageSquare className="w-16 h-16 mx-auto text-blue-600" />
                <div className="space-y-2">
                  <h1 className="text-3xl font-bold text-slate-900">{survey.title}</h1>
                  {survey.description && (
                    <p className="text-lg text-slate-600">{survey.description}</p>
                  )}
                </div>
                <div className="mt-6 p-6 bg-white/60 rounded-lg backdrop-blur-sm">
                  <div 
                    className="text-slate-700 leading-relaxed prose prose-lg max-w-none prose-p:my-2 prose-ul:my-2 prose-ol:my-2 prose-li:my-1 prose-a:text-blue-600 prose-a:underline"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(survey.coverMessage) }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Survey Content */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl">{survey.title}</CardTitle>
            {survey.description && (
              <CardDescription className="text-base">{survey.description}</CardDescription>
            )}
          </CardHeader>
          <CardContent className="space-y-8">
            {/* Survey-level eNPS Question */}
            {(survey.enpsQuestion || (survey as any).enps_question) && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-semibold">Survey eNPS Question</h3>
                  <span className="text-sm text-slate-500 bg-slate-100 px-2 py-1 rounded">Required</span>
                </div>
                <p className="text-base text-slate-700">{survey.enpsQuestion || (survey as any).enps_question}</p>
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                  <p className="text-sm text-slate-600">Scale: 0-10 (0 = Not at all likely, 10 = Extremely likely)</p>
                </div>
              </div>
            )}

            {/* Sections */}
            {survey.sections && survey.sections.length > 0 ? (
              <>
                <Separator />
                {survey.sections.map((section, sectionIndex) => (
                  <div key={section.id || sectionIndex} className="space-y-4">
                    <div className="space-y-2">
                      <h3 className="text-xl font-semibold text-slate-900">
                        {section.title}
                      </h3>
                      {section.description && (
                        <p className="text-slate-600">{section.description}</p>
                      )}
                    </div>
                    
                    {/* Section eNPS Question */}
                    {(section.enpsQuestion || (section as any).enps_question) && (
                      <div className="space-y-2 p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="flex items-center gap-2">
                          <h4 className="text-base font-semibold text-slate-900">eNPS Question</h4>
                          <span className="text-xs text-slate-500 bg-white px-2 py-0.5 rounded">Required</span>
                        </div>
                        <p className="text-sm text-slate-700">{section.enpsQuestion || (section as any).enps_question}</p>
                        <div className="bg-white p-2 rounded border border-blue-100">
                          <p className="text-xs text-slate-600">Scale: 0-10 (0 = Not at all likely, 10 = Extremely likely)</p>
                        </div>
                      </div>
                    )}
                    
                    {section.questions && section.questions.length > 0 ? (
                      <div className="space-y-4 pl-4 border-l-2 border-blue-200">
                        {section.questions.map((question, qIndex) => (
                          <div key={question.id || qIndex} className="space-y-2">
                            <div className="flex items-start gap-2">
                              <span className="text-sm font-medium text-slate-700">
                                {qIndex + 1}. {question.question}
                              </span>
                              {question.required && (
                                <span className="text-xs text-red-600 bg-red-50 px-2 py-0.5 rounded">
                                  Required
                                </span>
                              )}
                              <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                {question.type === 'text' && 'Text'}
                                {question.type === 'multiple_choice' && 'Multiple Choice'}
                                {question.type === 'rating' && 'Rating'}
                              </span>
                            </div>
                            
                            {question.type === 'multiple_choice' && question.options && (
                              <div className="ml-4 space-y-2">
                                {question.options.map((option, optIndex) => (
                                  <div key={optIndex} className="flex items-center gap-2 text-sm text-slate-600">
                                    <div className="w-2 h-2 rounded-full bg-blue-500" />
                                    <span>{option}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                            
                            {question.type === 'rating' && (
                              <div className="ml-4 text-sm text-slate-600">
                                Rating scale question
                              </div>
                            )}
                            
                            {question.type === 'text' && (
                              <div className="ml-4 p-3 bg-slate-50 rounded border border-slate-200 min-h-[80px]">
                                <p className="text-sm text-slate-400 italic">Text response area</p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500 italic">No questions in this section</p>
                    )}
                    
                    {sectionIndex < (survey.sections?.length ?? 0) - 1 && <Separator className="my-6" />}
                  </div>
                ))}
              </>
            ) : (
              // Fallback to legacy customQuestions
              survey.customQuestions && survey.customQuestions.length > 0 && (
                <>
                  <Separator />
                  <div className="space-y-4">
                    <h3 className="text-xl font-semibold">Additional Questions</h3>
                    {survey.customQuestions.map((question, qIndex) => (
                      <div key={question.id || qIndex} className="space-y-2">
                        <div className="flex items-start gap-2">
                          <span className="text-sm font-medium text-slate-700">
                            {qIndex + 1}. {question.question}
                          </span>
                          {question.required && (
                            <span className="text-xs text-red-600 bg-red-50 px-2 py-0.5 rounded">
                              Required
                            </span>
                          )}
                          <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                            {question.type === 'text' && 'Text'}
                            {question.type === 'multiple_choice' && 'Multiple Choice'}
                            {question.type === 'rating' && 'Rating'}
                          </span>
                        </div>
                        
                        {question.type === 'multiple_choice' && question.options && (
                          <div className="ml-4 space-y-2">
                            {question.options.map((option, optIndex) => (
                              <div key={optIndex} className="flex items-center gap-2 text-sm text-slate-600">
                                <div className="w-2 h-2 rounded-full bg-blue-500" />
                                <span>{option}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )
            )}
          </CardContent>
        </Card>

        {/* Thank You Message */}
        {survey.thankYouMessage && (
          <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="text-center space-y-4 py-8">
                <CheckCircle2 className="w-16 h-16 mx-auto text-green-600" />
                <div className="p-6 bg-white/60 rounded-lg backdrop-blur-sm">
                  <div 
                    className="text-lg text-slate-700 leading-relaxed prose prose-lg max-w-none prose-p:my-2 prose-ul:my-2 prose-ol:my-2 prose-li:my-1 prose-a:text-blue-600 prose-a:underline"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(survey.thankYouMessage) }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

