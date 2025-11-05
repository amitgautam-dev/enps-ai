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
  Users,
  Heart,
  Target,
  TrendingUp
} from 'lucide-react';

interface GuideSection {
  id: string;
  title: string;
  content: string;
  examples?: string[];
  keyPoints?: string[];
}

export function EmployeeEngagementGuideTab() {
  const [completedSections, setCompletedSections] = useState<string[]>([]);
  const [currentSection, setCurrentSection] = useState<string>('introduction');

  const sections: GuideSection[] = [
    {
      id: 'introduction',
      title: 'What is Employee Engagement?',
      content: `Employee engagement is the emotional commitment and connection employees have to their organization, its goals, and its values. Engaged employees are not just satisfied with their jobs—they are invested in the organization's success and actively contribute to its mission.

Key Characteristics of Engaged Employees:
- They feel a sense of purpose in their work
- They are committed to the organization's goals
- They put in discretionary effort beyond minimum requirements
- They act as advocates for the organization
- They are less likely to leave

Engagement vs. Satisfaction:
- Satisfaction: Content with current conditions (passive)
- Engagement: Actively committed and emotionally invested (active)

Engagement vs. Happiness:
- Happiness: Temporary emotional state
- Engagement: Sustained commitment and connection

Why Engagement Matters:
Engaged employees drive business results. Organizations with high engagement see:
- 21% higher profitability
- 17% higher productivity
- 10% higher customer ratings
- 41% lower absenteeism
- 59% lower turnover`,
      keyPoints: [
        'Engagement is emotional commitment to organization goals',
        'Engaged employees are advocates and give discretionary effort',
        'Different from satisfaction (passive) or happiness (temporary)',
        'High engagement drives profitability and productivity',
        'Reduces turnover and absenteeism significantly'
      ],
      examples: [
        "Engaged: \"I'm proud to work here and go above and beyond because I believe in our mission\"",
        "Satisfied: \"I'm happy with my pay and benefits, it's a decent place to work\"",
        "Disengaged: \"I do the minimum required and wouldn't recommend working here\""
      ]
    },
    {
      id: 'drivers',
      title: 'Drivers of Employee Engagement',
      content: `Understanding what drives engagement helps organizations focus their efforts:

1. Leadership & Management
   - Clear communication of vision and goals
   - Supportive, approachable managers
   - Regular feedback and recognition
   - Trust in leadership decisions
   - Fair and consistent treatment

2. Career Development
   - Clear growth paths and opportunities
   - Skills development and training
   - Challenging, meaningful work
   - Opportunities for advancement
   - Mentoring and coaching

3. Work-Life Balance
   - Flexible work arrangements
   - Respect for personal time
   - Manageable workloads
   - Support during personal challenges
   - Mental health and wellness support

4. Recognition & Rewards
   - Fair and competitive compensation
   - Regular appreciation and recognition
   - Performance-based rewards
   - Career milestone celebrations
   - Peer recognition programs

5. Communication
   - Transparent, frequent updates
   - Open feedback channels
   - Two-way dialogue with leadership
   - Clear expectations and goals
   - Information accessibility

6. Culture & Values
   - Alignment with personal values
   - Inclusive, diverse environment
   - Strong team relationships
   - Sense of belonging
   - Shared purpose and mission

7. Resources & Tools
   - Technology that enables efficiency
   - Adequate resources to do the job
   - Safe working environment
   - Access to information needed
   - Support from colleagues`,
      keyPoints: [
        'Leadership and management practices are critical drivers',
        'Career development opportunities build engagement',
        'Work-life balance prevents burnout',
        'Recognition and rewards show appreciation',
        'Culture and values alignment creates meaning'
      ],
      examples: [
        'Leadership: Monthly all-hands with transparent business updates',
        'Development: Skills training budget and career path planning',
        'Balance: Flexible hours and remote work options',
        'Recognition: Employee of the month and peer appreciation programs'
      ]
    },
    {
      id: 'measuring',
      title: 'Measuring Employee Engagement',
      content: `Measuring engagement provides insights for improvement:

Survey Methods:
1. Annual Engagement Surveys
   - Comprehensive, detailed feedback
   - Benchmark against industry standards
   - Track trends over time
   - Deep dive into specific areas

2. Pulse Surveys
   - Frequent, short surveys (monthly/quarterly)
   - Quick insights and trend tracking
   - Higher response rates
   - Real-time feedback

3. eNPS Surveys
   - Simple, single metric
   - Easy to understand and track
   - Predicts retention and advocacy
   - Can be used frequently

Key Metrics to Track:
- Overall Engagement Score
- eNPS (Employee Net Promoter Score)
- Intent to Stay
- Job Satisfaction
- Likelihood to Recommend
- Work-Life Balance Satisfaction
- Manager Effectiveness
- Career Development Opportunities
- Communication Effectiveness

Survey Best Practices:
- Ensure anonymity for honest responses
- Communicate results transparently
- Take action based on feedback
- Follow up on progress
- Segment by department/team for insights
- Track trends over time`,
      keyPoints: [
        'Use annual surveys for comprehensive insights',
        'Pulse surveys provide real-time feedback',
        'eNPS offers simple, trackable metric',
        'Measure multiple engagement dimensions',
        'Ensure anonymity and act on feedback'
      ],
      examples: [
        'Annual survey: Comprehensive 50-question survey covering all engagement drivers',
        'Pulse survey: Quick 5-question survey sent monthly to track trends',
        'Metrics: Engagement score 4.2/5, eNPS 45, 85% intent to stay'
      ]
    },
    {
      id: 'improving',
      title: 'Improving Employee Engagement',
      content: `Improving engagement requires a systematic, multi-faceted approach:

Phase 1: Assessment (Month 1)
- Conduct engagement survey
- Analyze results and identify priorities
- Segment by department/team
- Conduct focus groups or interviews
- Benchmark against industry standards

Phase 2: Planning (Month 2)
- Prioritize improvement areas
- Set engagement goals and targets
- Create action plans by department
- Assign accountability
- Allocate resources

Phase 3: Implementation (Months 3-6)
- Launch quick wins first
- Implement longer-term initiatives
- Communicate progress regularly
- Adjust based on feedback
- Monitor leading indicators

Phase 4: Evaluation (Month 6+)
- Re-survey to measure progress
- Analyze what worked and what didn't
- Refine strategies
- Celebrate successes
- Plan next cycle

Quick Wins (1-3 months):
- Improve manager communication (weekly check-ins)
- Increase recognition frequency
- Enhance onboarding experience
- Provide better resources/tools
- Address immediate pain points

Medium-term Initiatives (3-6 months):
- Career development programs
- Flexible work arrangements
- Enhanced benefits
- Team building activities
- Communication improvements

Long-term Strategies (6-12 months):
- Culture transformation
- Leadership development
- Compensation reviews
- Organizational structure changes
- Major policy updates`,
      keyPoints: [
        'Follow systematic approach: Assess, Plan, Implement, Evaluate',
        'Start with quick wins for momentum',
        'Address both immediate and long-term needs',
        'Track progress and adjust strategies',
        'Involve employees in solution design'
      ],
      examples: [
        'Quick win: Implement weekly manager check-ins, see 10% engagement increase in 2 months',
        'Medium-term: Launch career development program, see 20% improvement over 6 months',
        'Long-term: Culture transformation initiative, see sustained 30% improvement over 12 months'
      ]
    },
    {
      id: 'managers-role',
      title: 'Manager\'s Role in Engagement',
      content: `Managers are the single most important factor in employee engagement. Employees don't leave companies—they leave managers.

What Great Managers Do:

1. Build Relationships
   - Get to know employees personally
   - Show genuine care and concern
   - Build trust through consistency
   - Create psychological safety

2. Provide Clear Direction
   - Set clear expectations
   - Communicate goals and priorities
   - Explain the "why" behind decisions
   - Provide context and purpose

3. Give Regular Feedback
   - Provide frequent, specific feedback
   - Recognize achievements promptly
   - Address performance issues constructively
   - Conduct regular 1-on-1s

4. Support Development
   - Identify strengths and development areas
   - Create growth opportunities
   - Provide challenging assignments
   - Support learning and training

5. Remove Obstacles
   - Address resource constraints
   - Solve problems quickly
   - Advocate for team needs
   - Streamline processes

6. Recognize Contributions
   - Acknowledge good work regularly
   - Celebrate team and individual wins
   - Show appreciation for effort
   - Make recognition public when appropriate

7. Foster Inclusion
   - Encourage diverse perspectives
   - Create sense of belonging
   - Ensure everyone feels valued
   - Build strong team connections

Manager Training:
- Communication skills
- Emotional intelligence
- Giving and receiving feedback
- Conflict resolution
- Performance management
- Employee development`,
      keyPoints: [
        'Managers are the #1 driver of engagement',
        'Great managers build relationships and trust',
        'Regular feedback and recognition are critical',
        'Supporting development shows investment',
        'Remove obstacles and advocate for team'
      ],
      examples: [
        'Relationship: Weekly 1-on-1s focused on employee goals and challenges',
        'Feedback: Real-time recognition via team chat and monthly performance reviews',
        'Development: Stretch assignments and skills training opportunities'
      ]
    },
    {
      id: 'best-practices',
      title: 'Engagement Best Practices',
      content: `Proven practices for building and sustaining engagement:

1. Start with Leadership Commitment
   - Leadership must model engagement
   - Allocate resources and time
   - Make engagement a strategic priority
   - Hold leaders accountable

2. Make It Personal
   - Tailor initiatives to employee needs
   - Segment by department/role
   - Address individual concerns
   - Recognize different motivations

3. Communicate Transparently
   - Share business updates regularly
   - Explain decisions and changes
   - Be honest about challenges
   - Create feedback loops

4. Act on Feedback
   - Always respond to survey results
   - Create action plans with timelines
   - Update employees on progress
   - Show that feedback matters

5. Measure and Track
   - Survey regularly (not just annually)
   - Track leading indicators
   - Measure impact of initiatives
   - Use data to guide decisions

6. Create Quick Wins
   - Start with easy, high-impact changes
   - Build momentum with early successes
   - Address low-hanging fruit first
   - Show progress quickly

7. Build Long-term Foundation
   - Develop strong culture
   - Invest in leadership development
   - Create systems and processes
   - Ensure sustainability

8. Celebrate Successes
   - Recognize improvements
   - Share success stories
   - Reward achievements
   - Maintain momentum`,
      keyPoints: [
        'Leadership commitment is essential',
        'Personalize initiatives to employee needs',
        'Communicate transparently and act on feedback',
        'Measure regularly and create quick wins',
        'Build long-term foundation while celebrating successes'
      ],
      examples: [
        'Quick win: Implement flexible hours, see immediate positive feedback',
        'Long-term: Leadership development program shows sustained improvement over 2 years',
        'Celebration: Recognition event for achieving engagement score improvement goals'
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
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Employee Engagement Guide</h2>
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

