import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  CheckCircle, 
  Circle, 
  ArrowRight, 
  Lightbulb, 
  Star,
  MessageSquare,
  Brain,
  TrendingUp,
  BarChart3
} from 'lucide-react';

interface GuideSection {
  id: string;
  title: string;
  content: string;
  examples?: string[];
  keyPoints?: string[];
}

export function SentimentAnalysisGuideTab() {
  const [completedSections, setCompletedSections] = useState<string[]>([]);
  const [currentSection, setCurrentSection] = useState<string>('introduction');

  const sections: GuideSection[] = [
    {
      id: 'introduction',
      title: 'What is Sentiment Analysis?',
      content: `Sentiment analysis is the process of using natural language processing and AI to identify and extract emotional tone, attitudes, and opinions from text. In the context of employee surveys, sentiment analysis helps organizations understand the underlying emotions and feelings behind employee feedback.

How It Works:
Sentiment analysis uses AI algorithms to:
- Analyze written feedback from employees
- Identify positive, negative, or neutral sentiment
- Extract key themes and topics
- Surface important keywords and phrases
- Provide numerical sentiment scores

Types of Sentiment:
- Positive: Expressing satisfaction, enthusiasm, or approval
- Negative: Expressing dissatisfaction, concern, or disapproval
- Neutral: Expressing factual information without strong emotion

Why It Matters:
Employee feedback often contains more than just ratings. Text responses reveal:
- Underlying concerns not captured by scores
- Root causes of satisfaction or dissatisfaction
- Specific issues that need attention
- Trends and patterns across responses
- Actionable insights for improvement`,
      keyPoints: [
        'Uses AI to analyze emotional tone in text',
        'Categorizes sentiment as positive, negative, or neutral',
        'Extracts themes, keywords, and insights',
        'Provides deeper understanding than scores alone',
        'Reveals root causes and actionable insights'
      ],
      examples: [
        "Positive: \"I love working here! The team is supportive and I feel valued.\"",
        "Negative: \"The workload is overwhelming and there's no work-life balance.\"",
        "Neutral: \"The new office location is convenient and has good parking.\""
      ]
    },
    {
      id: 'ai-powered',
      title: 'AI-Powered Sentiment Analysis',
      content: `Modern sentiment analysis uses advanced AI to provide accurate, nuanced insights:

How AI Sentiment Analysis Works:
1. Text Processing
   - Analyzes sentence structure and grammar
   - Identifies emotional words and phrases
   - Understands context and tone
   - Recognizes sarcasm and complex emotions

2. Sentiment Scoring
   - Assigns numerical scores (-1 to +1)
   - Provides sentiment labels (positive/neutral/negative)
   - Weights different emotional indicators
   - Considers overall context

3. Theme Extraction
   - Identifies key topics discussed
   - Groups related feedback together
   - Surfaces common themes
   - Highlights important issues

4. Keyword Identification
   - Extracts significant words and phrases
   - Identifies frequently mentioned topics
   - Highlights actionable items
   - Reveals patterns across responses

Advantages of AI Analysis:
- Processes large volumes of feedback quickly
- Identifies patterns humans might miss
- Provides consistent, unbiased analysis
- Scales to analyze all responses
- Learns and improves over time

Benefits:
- Faster insights than manual analysis
- More consistent and objective
- Comprehensive coverage of all feedback
- Identifies hidden patterns and trends
- Provides actionable recommendations`,
      keyPoints: [
        'AI processes text structure, grammar, and context',
        'Provides numerical sentiment scores (-1 to +1)',
        'Extracts themes and keywords automatically',
        'Analyzes large volumes quickly and consistently',
        'Identifies patterns humans might miss'
      ],
      examples: [
        "Score: 0.8 (Positive) - \"Great team culture and supportive management\"",
        "Score: -0.6 (Negative) - \"Feeling overwhelmed and undervalued\"",
        'Themes extracted: Work-life balance, career growth, recognition, compensation'
      ]
    },
    {
      id: 'interpreting',
      title: 'Interpreting Sentiment Analysis Results',
      content: `Understanding sentiment analysis results helps you take action:

Sentiment Scores:
- Positive (0.5 to 1.0): Strong positive sentiment
- Slightly Positive (0.1 to 0.5): Mildly positive
- Neutral (-0.1 to 0.1): No strong emotion
- Slightly Negative (-0.5 to -0.1): Mildly negative
- Negative (-1.0 to -0.5): Strong negative sentiment

Average Sentiment Score:
- High (> 0.6): Very positive overall sentiment
- Good (0.3 to 0.6): Generally positive
- Mixed (0 to 0.3): Mixed emotions
- Poor (-0.3 to 0): Generally negative
- Very Poor (< -0.3): Strongly negative

Distribution Analysis:
- % Positive: Percentage of responses with positive sentiment
- % Neutral: Percentage with neutral sentiment
- % Negative: Percentage with negative sentiment
- Trend: Is sentiment improving or declining?

Theme Analysis:
- Most Common Themes: Top issues or topics mentioned
- Positive Themes: What employees appreciate
- Negative Themes: What needs improvement
- Trend Analysis: How themes change over time

What to Look For:
1. Overall Sentiment: Is it positive or negative?
2. Trends: Is sentiment improving or declining?
3. Segmentation: Sentiment by department, role, or tenure
4. Themes: What topics drive sentiment?
5. Keywords: What specific words appear frequently?

Action Thresholds:
- Average score > 0.6: Maintain positive culture
- Score 0.3-0.6: Strengthen positive areas
- Score 0-0.3: Address mixed feedback
- Score < 0: Urgent action needed`,
      keyPoints: [
        'Scores range from -1 (very negative) to +1 (very positive)',
        'Analyze distribution: % positive, neutral, negative',
        'Identify themes driving sentiment',
        'Track trends over time',
        'Segment by department for targeted insights'
      ],
      examples: [
        'Overall: Average sentiment 0.4 (Good), 65% positive, 20% neutral, 15% negative',
        'Top themes: Work-life balance (mentioned 45 times), Career growth (38 times)',
        'Department breakdown: Engineering 0.7, Sales 0.3, Support -0.1'
      ]
    },
    {
      id: 'using-insights',
      title: 'Using Sentiment Insights for Action',
      content: `Sentiment analysis provides actionable insights for improving employee experience:

Identify Priority Areas:
1. Analyze Negative Sentiment
   - Focus on high-impact negative themes
   - Identify root causes quickly
   - Prioritize issues affecting most employees
   - Create targeted action plans

2. Strengthen Positive Areas
   - Understand what employees appreciate
   - Reinforce successful practices
   - Share best practices across teams
   - Build on strengths

3. Address Themes
   - Work-life balance concerns
   - Career development needs
   - Recognition and appreciation gaps
   - Communication issues
   - Management effectiveness

Action Planning:
- Set improvement goals based on sentiment
- Create theme-specific action plans
- Assign accountability for each theme
- Set timelines and milestones
- Track progress with follow-up surveys

Quick Wins:
- Address frequently mentioned pain points
- Improve top negative themes
- Strengthen positive themes
- Enhance communication around improvements

Long-term Strategies:
- Culture transformation initiatives
- Leadership development programs
- Process improvements
- Policy changes
- Structural changes

Measuring Impact:
- Re-survey to measure sentiment improvement
- Track sentiment scores over time
- Monitor theme frequency changes
- Correlate with business metrics
- Celebrate improvements`,
      keyPoints: [
        'Prioritize actions based on sentiment themes',
        'Address negative themes while strengthening positive ones',
        'Create targeted action plans by theme',
        'Track progress with follow-up sentiment analysis',
        'Celebrate improvements and maintain momentum'
      ],
      examples: [
        'Action: Work-life balance theme (45 mentions, -0.3 sentiment) → Implement flexible hours',
        'Action: Recognition theme (38 mentions, -0.2 sentiment) → Launch appreciation program',
        'Result: Sentiment improved from 0.2 to 0.5 after 3 months of targeted actions'
      ]
    },
    {
      id: 'best-practices',
      title: 'Sentiment Analysis Best Practices',
      content: `Maximize the value of sentiment analysis:

1. Combine with Quantitative Data
   - Use sentiment analysis alongside eNPS scores
   - Correlate sentiment with engagement metrics
   - Identify relationships between sentiment and outcomes
   - Get complete picture of employee experience

2. Regular Analysis
   - Analyze sentiment after each survey
   - Track trends over multiple surveys
   - Compare sentiment across time periods
   - Monitor impact of initiatives

3. Segmentation
   - Analyze sentiment by department
   - Compare sentiment across roles
   - Review sentiment by tenure
   - Identify location-specific patterns

4. Theme Tracking
   - Track how themes change over time
   - Identify emerging issues early
   - Monitor theme frequency
   - Measure theme sentiment shifts

5. Action-Oriented
   - Always create action plans
   - Address negative themes promptly
   - Strengthen positive themes
   - Communicate actions to employees

6. Context Matters
   - Consider business events affecting sentiment
   - Account for seasonal patterns
   - Understand timing of surveys
   - Recognize external factors

7. Continuous Improvement
   - Learn from sentiment patterns
   - Refine analysis approach
   - Improve action planning
   - Build sentiment analysis into culture`,
      keyPoints: [
        'Combine sentiment with quantitative metrics',
        'Analyze regularly and track trends',
        'Segment by department, role, tenure',
        'Track themes over time',
        'Take action and communicate results'
      ],
      examples: [
        'Combined: eNPS 45 + sentiment 0.4 = Good overall but need to address work-life balance',
        'Trend: Sentiment improved from 0.2 (Q1) to 0.5 (Q2) after implementing flexible hours',
        'Segment: Engineering sentiment 0.7, Support sentiment -0.1 → Target support team improvements'
      ]
    },
    {
      id: 'ai-insights',
      title: 'AI-Generated Insights',
      content: `Advanced AI can generate insights from sentiment analysis:

Automated Insights:
AI analyzes sentiment patterns to generate:
- Risk alerts for declining sentiment
- Opportunity identification for improvement
- Trend analysis and predictions
- Department comparisons
- Action recommendations

Types of AI Insights:
1. Attrition Risk
   - Identifies employees at risk of leaving
   - Based on negative sentiment patterns
   - Provides early warning signals
   - Enables proactive retention

2. Engagement Drop
   - Detects declining engagement
   - Identifies root causes
   - Provides timeline of decline
   - Suggests intervention strategies

3. Culture Issues
   - Surfaces culture problems
   - Identifies toxic patterns
   - Highlights values misalignment
   - Recommends culture initiatives

4. Department Trends
   - Compares sentiment across departments
   - Identifies high and low performers
   - Highlights best practices
   - Enables knowledge sharing

Using AI Insights:
- Review insights regularly
- Prioritize high-severity insights
- Create action plans based on recommendations
- Track progress against insights
- Validate insights with additional data

Best Practices:
- Combine AI insights with human judgment
- Investigate root causes before acting
- Test interventions before scaling
- Measure impact of actions
- Refine insights over time`,
      keyPoints: [
        'AI generates automated insights from sentiment patterns',
        'Identifies risks, opportunities, and trends',
        'Provides actionable recommendations',
        'Enables proactive intervention',
        'Combine AI insights with human judgment'
      ],
      examples: [
        "Insight: \"Support team sentiment declining - work-life balance theme increasing\"",
        "Recommendation: \"Implement flexible scheduling and reduce after-hours support\"",
        "Action: Flexible hours implemented → Sentiment improved from -0.1 to 0.3"
      ]
    }
  ];

  const toggleSectionCompletion = (sectionId: string) => {
    setCompletedSections(prev => 
      prev.includes(sectionId) 
        ? prev.filter(id => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const currentSectionData = sections.find(s => s.id === currentSection);

  return (
    <div className="flex">
      {/* Sidebar Navigation */}
      <div className="w-80 border-r border-slate-200 pr-4">
        <div className="sticky top-0">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Sentiment Analysis Guide</h2>
          <ScrollArea className="h-[calc(100vh-300px)]">
            <nav className="space-y-2">
              {sections.map((section) => (
                <Button
                  key={section.id}
                  variant={currentSection === section.id ? "default" : "ghost"}
                  className="w-full justify-start text-left h-auto p-3"
                  onClick={() => setCurrentSection(section.id)}
                >
                  <div className="flex items-center gap-2 w-full">
                    {completedSections.includes(section.id) ? (
                      <CheckCircle className="h-4 w-4 text-green-600 flex-shrink-0" />
                    ) : (
                      <Circle className="h-4 w-4 text-slate-400 flex-shrink-0" />
                    )}
                    <span className="text-sm font-medium">{section.title}</span>
                  </div>
                </Button>
              ))}
            </nav>
          </ScrollArea>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 pl-6">
        <ScrollArea className="h-full">
          {currentSectionData && (
            <div className="max-w-4xl">
              <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold text-slate-900">{currentSectionData.title}</h1>
                <Button
                  variant="outline"
                  onClick={() => toggleSectionCompletion(currentSectionData.id)}
                  className="flex items-center gap-2"
                >
                  {completedSections.includes(currentSectionData.id) ? (
                    <>
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      Completed
                    </>
                  ) : (
                    <>
                      <Circle className="h-4 w-4" />
                      Mark Complete
                    </>
                  )}
                </Button>
              </div>

              <div className="prose prose-slate max-w-none">
                <p className="text-slate-700 leading-relaxed mb-6 whitespace-pre-line">
                  {currentSectionData.content}
                </p>

                {currentSectionData.keyPoints && (
                  <Card className="mb-6">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Lightbulb className="h-5 w-5 text-yellow-500" />
                        Key Points
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {currentSectionData.keyPoints.map((point, index) => (
                          <li key={index} className="flex items-start gap-2">
                            <ArrowRight className="h-4 w-4 text-blue-600 mt-1 flex-shrink-0" />
                            <span className="text-slate-700">{point}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                {currentSectionData.examples && (
                  <Card className="mb-6">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Star className="h-5 w-5 text-purple-500" />
                        Examples
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {currentSectionData.examples.map((example, index) => (
                          <div key={index} className="p-3 bg-slate-50 rounded-lg">
                            <p className="text-slate-700">{example}</p>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Progress indicator */}
                <div className="mt-8 p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-blue-900">Course Progress</span>
                    <span className="text-sm text-blue-700">
                      {completedSections.length} of {sections.length} sections completed
                    </span>
                  </div>
                  <div className="w-full bg-blue-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${(completedSections.length / sections.length) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  );
}

