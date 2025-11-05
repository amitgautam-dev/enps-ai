import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  CheckCircle, 
  Circle, 
  ArrowRight, 
  Lightbulb, 
  TrendingUp,
  Star,
  Users,
  BarChart3,
  Target
} from 'lucide-react';

interface GuideSection {
  id: string;
  title: string;
  content: string;
  examples?: string[];
  keyPoints?: string[];
}

export function ENPSGuideTab() {
  const [completedSections, setCompletedSections] = useState<string[]>([]);
  const [currentSection, setCurrentSection] = useState<string>('introduction');

  const sections: GuideSection[] = [
    {
      id: 'introduction',
      title: 'What is eNPS?',
      content: `Employee Net Promoter Score (eNPS) is a metric used to measure employee loyalty and satisfaction. It's based on the Net Promoter Score (NPS) methodology, adapted for measuring employee engagement rather than customer satisfaction.

eNPS asks employees a simple question: "On a scale of 0-10, how likely are you to recommend this organization as a place to work to a friend or colleague?"

Based on their responses, employees are categorized into three groups:
- Promoters (9-10): Highly engaged employees who are likely to recommend the organization
- Passives (7-8): Satisfied but not enthusiastic employees
- Detractors (0-6): Unhappy employees who may spread negative feedback

The eNPS score is calculated as: % Promoters - % Detractors. Scores can range from -100 to +100.`,
      keyPoints: [
        'eNPS measures employee loyalty and engagement',
        "Based on the question: \"How likely are you to recommend this organization?\"",
        'Employees scored 0-10: Promoters (9-10), Passives (7-8), Detractors (0-6)',
        'Score calculated as: % Promoters - % Detractors',
        'Scores range from -100 to +100'
      ],
      examples: [
        'Score of 50: 75% promoters, 15% passives, 10% detractors (75% - 10% = 65, but typically reported as 50)',
        'Score of 0: Equal numbers of promoters and detractors',
        'Score of -30: More detractors than promoters, indicating low engagement'
      ]
    },
    {
      id: 'why-important',
      title: 'Why eNPS Matters',
      content: `eNPS is a powerful metric because it:

1. Predicts Business Outcomes
   - High eNPS correlates with better retention, productivity, and customer satisfaction
   - Engaged employees are more likely to provide excellent customer service
   - Organizations with high eNPS often have lower turnover costs

2. Provides Quick Insights
   - Single metric that captures overall employee sentiment
   - Easy to understand and communicate across the organization
   - Can be tracked over time to measure improvement

3. Identifies Risks
   - Detractors signal potential retention issues
   - Helps identify departments or teams needing attention
   - Early warning system for culture problems

4. Enables Action
   - Clear segmentation (promoters/passives/detractors) enables targeted interventions
   - Helps prioritize improvement efforts
   - Tracks impact of engagement initiatives`,
      keyPoints: [
        'Predicts retention, productivity, and customer satisfaction',
        "Single metric that's easy to understand and track",
        'Identifies at-risk employees and departments',
        'Enables targeted improvement actions',
        'Measures impact of engagement initiatives'
      ]
    },
    {
      id: 'calculating',
      title: 'How to Calculate eNPS',
      content: `Calculating eNPS is straightforward:

Step 1: Collect Responses
Ask all employees: "On a scale of 0-10, how likely are you to recommend this organization as a place to work?"

Step 2: Categorize Responses
- Promoters: Scores of 9 or 10
- Passives: Scores of 7 or 8
- Detractors: Scores of 0 to 6

Step 3: Calculate Percentages
- Percentage of Promoters = (Number of Promoters / Total Responses) × 100
- Percentage of Detractors = (Number of Detractors / Total Responses) × 100

Step 4: Calculate eNPS Score
eNPS = % Promoters - % Detractors

Example Calculation:
- Total responses: 100 employees
- Promoters (9-10): 60 employees = 60%
- Passives (7-8): 25 employees = 25%
- Detractors (0-6): 15 employees = 15%
- eNPS = 60% - 15% = 45

Best Practices:
- Survey all employees, not just a sample
- Ensure anonymity to get honest responses
- Calculate separately by department for deeper insights
- Track trends over time (monthly or quarterly)`,
      keyPoints: [
        'Categorize responses: Promoters (9-10), Passives (7-8), Detractors (0-6)',
        'Calculate percentages for each category',
        'eNPS = % Promoters - % Detractors',
        'Survey all employees for accurate results',
        'Calculate by department for actionable insights'
      ],
      examples: [
        '100 employees: 60 promoters (60%), 25 passives (25%), 15 detractors (15%)',
        'eNPS = 60% - 15% = 45',
        'Department breakdown: Engineering eNPS 65, Sales eNPS 40, Support eNPS 20'
      ]
    },
    {
      id: 'interpreting',
      title: 'Interpreting eNPS Scores',
      content: `Understanding what your eNPS score means:

Score Ranges:
- Above 50: Excellent - Highly engaged workforce
- 20 to 50: Good - Engaged workforce with room for improvement
- 0 to 20: Fair - Mixed sentiment, needs attention
- Below 0: Poor - Significant engagement issues

Benchmarks:
- Top quartile companies: eNPS of 50+
- Median companies: eNPS of 20-30
- Bottom quartile companies: eNPS below 0

What to Look For:
1. Overall Score: Your organization-wide eNPS
2. Trends: Is the score improving or declining?
3. Segmentation: Scores by department, tenure, role, or location
4. Distribution: Balance between promoters and detractors
5. Response Rate: Are employees participating?

Action Thresholds:
- eNPS > 50: Maintain momentum, focus on sustaining engagement
- eNPS 20-50: Strengthen engagement programs, identify quick wins
- eNPS 0-20: Conduct deeper analysis, address culture issues
- eNPS < 0: Urgent action needed, comprehensive engagement strategy required`,
      keyPoints: [
        'Above 50: Excellent engagement',
        '20-50: Good with room for improvement',
        '0-20: Fair, needs attention',
        'Below 0: Poor, urgent action needed',
        'Track trends and segment by department'
      ],
      examples: [
        'Company eNPS: 45 (Good)',
        'Engineering eNPS: 65 (Excellent)',
        'Sales eNPS: 30 (Good)',
        'Support eNPS: -10 (Poor - needs urgent attention)'
      ]
    },
    {
      id: 'improving',
      title: 'How to Improve eNPS',
      content: `Improving eNPS requires a systematic approach:

Focus on Detractors First:
- Conduct follow-up interviews to understand concerns
- Address specific pain points (management, work-life balance, career growth)
- Create action plans with clear timelines
- Assign accountability for improvements

Convert Passives to Promoters:
- Identify what prevents them from being promoters
- Enhance career development opportunities
- Improve communication and transparency
- Recognize and reward contributions

Sustain Promoters:
- Continue practices that make them advocates
- Provide growth opportunities
- Maintain strong culture and values
- Include them in feedback and decision-making

Key Improvement Areas:
1. Leadership: Strong, supportive management
2. Career Growth: Clear development paths
3. Work-Life Balance: Respect for personal time
4. Recognition: Regular appreciation and rewards
5. Communication: Transparent, frequent updates
6. Culture: Positive, inclusive environment
7. Compensation: Fair, competitive packages
8. Tools & Resources: What employees need to succeed

Action Planning:
- Set eNPS improvement goals (e.g., increase by 10 points)
- Identify quick wins (low effort, high impact)
- Create department-specific action plans
- Track progress monthly
- Celebrate improvements`,
      keyPoints: [
        'Focus on converting detractors first',
        'Turn passives into promoters',
        'Sustain and strengthen promoter engagement',
        'Address leadership, growth, balance, and recognition',
        'Create actionable plans with accountability'
      ],
      examples: [
        'Detractor action: Monthly 1-on-1s with managers, address work-life balance',
        'Passive conversion: Career development plans, skill-building workshops',
        'Promoter sustainment: Employee recognition programs, growth opportunities'
      ]
    },
    {
      id: 'best-practices',
      title: 'eNPS Best Practices',
      content: `Maximize the value of your eNPS program:

Survey Frequency:
- Quarterly: Recommended for most organizations
- Monthly: For organizations undergoing rapid change
- Annually: Minimum frequency, not recommended

Survey Design:
- Keep it simple: One core eNPS question
- Add optional open-ended questions for context
- Ensure anonymity to get honest responses
- Make it quick (under 5 minutes)

Communication:
- Share results transparently with employees
- Explain what eNPS means and why it matters
- Show how feedback leads to action
- Celebrate improvements publicly

Follow-up Actions:
- Always follow up on survey results
- Share action plans with employees
- Update on progress regularly
- Show how feedback led to changes

Department Analysis:
- Calculate eNPS by department
- Identify high and low performers
- Share best practices from high-scoring teams
- Provide targeted support to low-scoring teams

Trend Analysis:
- Track eNPS over time (6+ months minimum)
- Look for seasonal patterns
- Correlate with business events
- Measure impact of initiatives`,
      keyPoints: [
        'Survey quarterly (minimum annually)',
        'Keep surveys simple and anonymous',
        'Communicate results transparently',
        'Take action based on feedback',
        'Analyze by department and track trends'
      ],
      examples: [
        'Survey frequency: Q1, Q2, Q3, Q4 each year',
        'Communication: All-hands meeting to share results and action plans',
        'Trend tracking: eNPS increased from 25 to 45 over 6 months after implementing new initiatives'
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
          <h2 className="text-lg font-semibold text-slate-900 mb-4">eNPS Guide</h2>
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

