import { Client } from 'pg';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || process.env.USER || 'amitgautam',
  password: process.env.DB_PASSWORD || 'Ingiyf2009',
  database: process.env.DB_NAME || 'enps_ai',
};

const surveyTemplates = [
  {
    title: 'Core eNPS Survey',
    description: 'The standard Employee Net Promoter Score survey with the classic recommendation question.',
    category: 'core-enps',
    enpsQuestion: 'On a scale of 0-10, how likely are you to recommend [Company Name] as a place to work to a friend or colleague?',
    customQuestions: [
      {
        question: 'What is the primary reason for your score?',
        type: 'text',
        required: false,
      },
      {
        question: 'What one thing would make you more likely to recommend us?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Employee Pulse Survey',
    description: 'Quick, frequent check-ins to gauge employee sentiment and engagement levels.',
    category: 'pulse',
    enpsQuestion: 'How likely are you to recommend working here to a friend or colleague? (0-10)',
    customQuestions: [
      {
        question: 'How satisfied are you with your current role?',
        type: 'rating',
        required: true,
      },
      {
        question: 'I feel my work is meaningful and impactful',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What\'s working well right now?',
        type: 'text',
        required: false,
      },
      {
        question: 'What needs immediate attention?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'New Employee Onboarding Survey',
    description: 'Gather feedback from new hires about their onboarding experience.',
    category: 'onboarding',
    enpsQuestion: 'How likely are you to recommend our onboarding process to a friend starting a new job?',
    customQuestions: [
      {
        question: 'How would you rate your onboarding experience overall?',
        type: 'rating',
        required: true,
      },
      {
        question: 'I received clear information about my role and responsibilities',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I felt welcomed and included by my team',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What was the most helpful part of onboarding?',
        type: 'text',
        required: false,
      },
      {
        question: 'What could we improve in the onboarding process?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Exit Interview Survey',
    description: 'Comprehensive survey for departing employees to understand reasons for leaving.',
    category: 'exit',
    enpsQuestion: 'How likely are you to recommend [Company Name] as a former employee?',
    customQuestions: [
      {
        question: 'What is your primary reason for leaving?',
        type: 'multiple_choice',
        required: true,
        options: [
          'Career growth opportunities',
          'Compensation and benefits',
          'Work-life balance',
          'Management/Leadership',
          'Company culture',
          'Job security',
          'Better opportunity elsewhere',
          'Personal reasons',
          'Other',
        ],
      },
      {
        question: 'What did you like most about working here?',
        type: 'text',
        required: false,
      },
      {
        question: 'What would you change about the company?',
        type: 'text',
        required: false,
      },
      {
        question: 'How would you rate your overall experience?',
        type: 'rating',
        required: true,
      },
    ],
  },
  {
    title: 'Manager Effectiveness Survey',
    description: 'Assess leadership quality and manager performance from direct reports.',
    category: 'manager-effectiveness',
    enpsQuestion: 'How likely are you to recommend your manager to others?',
    customQuestions: [
      {
        question: 'My manager provides clear direction and expectations',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'My manager provides helpful feedback',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'My manager supports my professional development',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What are your manager\'s biggest strengths?',
        type: 'text',
        required: false,
      },
      {
        question: 'How could your manager better support you?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Culture & Values Alignment Survey',
    description: 'Measure how well employees align with company culture and values.',
    category: 'culture-values',
    enpsQuestion: 'How likely are you to recommend working here based on our company culture?',
    customQuestions: [
      {
        question: 'The company\'s values align with my personal values',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I understand and can clearly articulate our company values',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I see our values reflected in daily decision-making',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'How would you describe our company culture?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Benefits & Compensation Survey',
    description: 'Gather feedback on compensation, benefits, and total rewards package.',
    category: 'benefits-compensation',
    enpsQuestion: 'How likely are you to recommend our company based on our compensation and benefits?',
    customQuestions: [
      {
        question: 'I am satisfied with my current compensation',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Our benefits package meets my needs',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I understand all the benefits available to me',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What additional benefits would you value most?',
        type: 'multiple_choice',
        required: false,
        options: [
          'Better health insurance',
          'More paid time off',
          'Retirement savings plans',
          'Wellness programs',
          'Professional development budget',
          'Flexible working arrangements',
          'Other',
        ],
      },
      {
        question: 'Additional comments about compensation and benefits',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Work-Life Balance Survey',
    description: 'Assess employee satisfaction with workload, flexibility, and work-life balance.',
    category: 'work-life-balance',
    enpsQuestion: 'How likely are you to recommend working here based on work-life balance?',
    customQuestions: [
      {
        question: 'I have a good work-life balance',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'My workload is manageable',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I feel stressed or overwhelmed at work',
        type: 'multiple_choice',
        required: true,
        options: ['Never', 'Rarely', 'Sometimes', 'Often', 'Always'],
      },
      {
        question: 'I can take time off when I need it',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What would improve your work-life balance?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Diversity & Inclusion Survey',
    description: 'Measure employee perceptions of diversity, equity, and inclusion initiatives.',
    category: 'diversity-inclusion',
    enpsQuestion: 'How likely are you to recommend our company based on our commitment to diversity and inclusion?',
    customQuestions: [
      {
        question: 'I feel I can be my authentic self at work',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'All employees are treated fairly regardless of background',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I see diversity represented in leadership positions',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'The company actively promotes diversity and inclusion',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What could we do better to promote diversity and inclusion?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Remote Work Experience Survey',
    description: 'Assess satisfaction with remote work arrangements and hybrid work policies.',
    category: 'remote-work',
    enpsQuestion: 'How likely are you to recommend our remote/hybrid work arrangement?',
    customQuestions: [
      {
        question: 'I have the tools and resources needed to work effectively remotely',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I can collaborate effectively with my team remotely',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I prefer working',
        type: 'multiple_choice',
        required: true,
        options: ['Fully Remote', 'Hybrid (some days in office)', 'Fully in-office', 'No preference'],
      },
      {
        question: 'What challenges do you face with remote work?',
        type: 'text',
        required: false,
      },
      {
        question: 'What would improve your remote work experience?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Training & Development Survey',
    description: 'Evaluate employee satisfaction with learning opportunities and professional growth.',
    category: 'training-development',
    enpsQuestion: 'How likely are you to recommend our company based on learning and development opportunities?',
    customQuestions: [
      {
        question: 'I have access to learning and development opportunities',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'My manager supports my professional development',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I see a clear path for career growth here',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What type of training would be most valuable to you?',
        type: 'multiple_choice',
        required: false,
        options: [
          'Technical skills',
          'Leadership development',
          'Soft skills',
          'Industry-specific knowledge',
          'Certification programs',
          'Other',
        ],
      },
      {
        question: 'Additional comments about training and development',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Annual Employee Engagement Survey',
    description: 'Comprehensive annual survey covering all aspects of the employee experience.',
    category: 'annual-engagement',
    enpsQuestion: 'On a scale of 0-10, how likely are you to recommend [Company Name] as a place to work?',
    customQuestions: [
      {
        question: 'Overall, I am satisfied with my job',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I feel valued and appreciated for my work',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I understand how my work contributes to company goals',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Communication within the company is effective',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What are the top three things you value most about working here?',
        type: 'text',
        required: false,
      },
      {
        question: 'What are the top three things you would change?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Quarterly Check-In Survey',
    description: 'Regular quarterly surveys to track engagement trends and address issues proactively.',
    category: 'quarterly-checkin',
    enpsQuestion: 'How likely are you to recommend working here right now?',
    customQuestions: [
      {
        question: 'How satisfied are you with your current role?',
        type: 'rating',
        required: true,
      },
      {
        question: 'How has your satisfaction changed since last quarter?',
        type: 'multiple_choice',
        required: true,
        options: ['Significantly improved', 'Somewhat improved', 'Stayed the same', 'Somewhat decreased', 'Significantly decreased'],
      },
      {
        question: 'What has improved this quarter?',
        type: 'text',
        required: false,
      },
      {
        question: 'What concerns you most going into the next quarter?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Team/Department Survey',
    description: 'Department-specific survey to gather targeted feedback from teams.',
    category: 'team-department',
    enpsQuestion: 'How likely are you to recommend working in this department/team?',
    customQuestions: [
      {
        question: 'I feel like part of the team',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Team communication is clear and effective',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I have the resources I need to do my job effectively',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What is working well in your team/department?',
        type: 'text',
        required: false,
      },
      {
        question: 'What could improve in your team/department?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Communication Effectiveness Survey',
    description: 'Assess the quality and effectiveness of internal communication across the organization.',
    category: 'communication',
    enpsQuestion: 'How likely are you to recommend our company based on the quality of internal communication?',
    customQuestions: [
      {
        question: 'I receive timely and relevant information from leadership',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I understand how company decisions affect my work',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I feel comfortable sharing feedback and concerns upward',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Communication channels (email, meetings, Slack, etc.) are effective',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I know where to find important company information',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What communication improvements would have the biggest impact?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Organizational Change Readiness Survey',
    description: 'Measure employee readiness and support during organizational changes, mergers, or strategic pivots.',
    category: 'change-management',
    enpsQuestion: 'How likely are you to recommend our company based on how we handle organizational changes?',
    customQuestions: [
      {
        question: 'I understand why changes are happening',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I feel prepared for upcoming changes',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Leadership communicates changes clearly',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I have the support I need to adapt to changes',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Changes are implemented thoughtfully',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What concerns do you have about current or upcoming changes?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Innovation & Creativity Survey',
    description: 'Assess whether employees feel empowered to innovate and share creative ideas.',
    category: 'innovation',
    enpsQuestion: 'How likely are you to recommend our company as a place that values innovation?',
    customQuestions: [
      {
        question: 'I am encouraged to share new ideas',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I have time and resources to explore innovative solutions',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Good ideas are recognized and implemented',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'The company takes calculated risks to innovate',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I feel empowered to experiment and try new approaches',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What barriers prevent innovation in your work area?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Recognition & Appreciation Survey',
    description: 'Measure how well employees feel recognized and appreciated for their contributions.',
    category: 'recognition',
    enpsQuestion: 'How likely are you to recommend our company based on how we recognize employee contributions?',
    customQuestions: [
      {
        question: 'My contributions are recognized and appreciated',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Recognition happens in a timely manner',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Different types of contributions are valued (not just big wins)',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I feel valued by my manager',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I feel valued by the company',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What form of recognition would be most meaningful to you?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Technology & Tools Survey',
    description: 'Evaluate employee satisfaction with technology, tools, and digital resources.',
    category: 'technology-tools',
    enpsQuestion: 'How likely are you to recommend our company based on the technology and tools we provide?',
    customQuestions: [
      {
        question: 'I have access to the tools I need to do my job effectively',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Our technology and tools are up-to-date and reliable',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I receive adequate training on new tools',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Technology enables me to work efficiently',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I can easily collaborate with my team using our tools',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What tools or technology would improve your productivity?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Employee Wellness & Mental Health Survey',
    description: 'Assess employee wellbeing, mental health support, and wellness initiatives.',
    category: 'wellness',
    enpsQuestion: 'How likely are you to recommend our company based on how we support employee wellness?',
    customQuestions: [
      {
        question: 'The company prioritizes employee mental health and wellbeing',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I feel comfortable discussing stress or mental health concerns',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I have access to wellness resources and programs',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'My workload allows for a healthy work-life balance',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I feel supported when I need to take time for my health',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What wellness initiatives would you find most valuable?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Company Strategy & Vision Alignment Survey',
    description: 'Measure employee understanding of and alignment with company strategy and vision.',
    category: 'strategy-vision',
    enpsQuestion: 'How likely are you to recommend our company based on clarity of our vision and strategy?',
    customQuestions: [
      {
        question: 'I understand the company\'s long-term vision',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I understand our company\'s strategic priorities',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I see how my work connects to company goals',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Leadership clearly communicates our strategy',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I believe we\'re on the right strategic path',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What would help you better understand our strategy?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Leadership Trust & Confidence Survey',
    description: 'Assess employee trust in senior leadership and confidence in company direction.',
    category: 'leadership-trust',
    enpsQuestion: 'How likely are you to recommend our company based on your trust in senior leadership?',
    customQuestions: [
      {
        question: 'I trust senior leadership to make the right decisions',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Leadership acts with integrity and transparency',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Leadership genuinely cares about employees',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I have confidence in the company\'s future',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Leadership communicates openly and honestly',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What would increase your trust in leadership?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Retention Risk Assessment Survey',
    description: 'Identify employees at risk of leaving to enable proactive retention efforts.',
    category: 'retention-risk',
    enpsQuestion: 'How likely are you to recommend staying with our company for the next 2 years?',
    customQuestions: [
      {
        question: 'I plan to be with the company in 2 years',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I am actively looking for other job opportunities',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I would recommend this company to a friend looking for work',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'My current role aligns with my career goals',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I feel valued and want to stay',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What would make you more likely to stay long-term?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Collaboration & Cross-functional Work Survey',
    description: 'Evaluate how effectively teams collaborate across departments and functions.',
    category: 'collaboration',
    enpsQuestion: 'How likely are you to recommend our company based on how we collaborate across teams?',
    customQuestions: [
      {
        question: 'I can easily collaborate with other departments',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Cross-functional projects are well-coordinated',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Different teams work together effectively',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I have clear communication channels with other departments',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Organizational silos don\'t hinder my work',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What would improve cross-functional collaboration?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Performance Management Process Survey',
    description: 'Assess employee satisfaction with performance reviews and feedback processes.',
    category: 'performance-management',
    enpsQuestion: 'How likely are you to recommend our company based on our performance management process?',
    customQuestions: [
      {
        question: 'Performance reviews are fair and accurate',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I receive meaningful feedback on my performance',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Performance goals are clear and achievable',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'The review process helps me grow and develop',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Performance is evaluated based on clear criteria',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'How could we improve the performance review process?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Career Development & Planning Survey',
    description: 'Evaluate career growth opportunities, advancement paths, and development planning.',
    category: 'career-development',
    enpsQuestion: 'How likely are you to recommend our company based on career development opportunities?',
    customQuestions: [
      {
        question: 'I have a clear career path at this company',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I understand what I need to do to advance',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'There are opportunities for internal mobility',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'My manager supports my career aspirations',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'The company invests in my long-term career growth',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What career development support would be most helpful?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Employee Voice & Feedback Culture Survey',
    description: 'Measure how well the company values and acts on employee feedback.',
    category: 'employee-voice',
    enpsQuestion: 'How likely are you to recommend our company based on how we value employee feedback?',
    customQuestions: [
      {
        question: 'My feedback is actively sought and valued',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I see action taken based on employee feedback',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I feel comfortable speaking up about concerns',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Different perspectives are welcomed and respected',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Leadership listens to employee input',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What would make you feel more heard?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Productivity & Efficiency Survey',
    description: 'Identify bottlenecks, inefficiencies, and barriers that impact employee productivity.',
    category: 'productivity',
    enpsQuestion: 'How likely are you to recommend our company based on our focus on productivity and efficiency?',
    customQuestions: [
      {
        question: 'I can work efficiently without unnecessary obstacles',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Processes and procedures help rather than hinder my work',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Meetings are productive and necessary',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I have the information I need to make decisions',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Bureaucracy doesn\'t slow down important work',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What gets in the way of your productivity?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Employee Resource Groups & Community Survey',
    description: 'Assess sense of belonging, community, and effectiveness of employee resource groups.',
    category: 'community',
    enpsQuestion: 'How likely are you to recommend our company based on our sense of community?',
    customQuestions: [
      {
        question: 'I feel a sense of belonging and community at work',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Employee resource groups or communities are valuable',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I can connect with colleagues who share my interests',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'The company fosters a supportive community',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I have opportunities to build relationships beyond my team',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What would strengthen our sense of community?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Hybrid Work Policy & Implementation Survey',
    description: 'Evaluate clarity, fairness, and effectiveness of hybrid work policies and implementation.',
    category: 'hybrid-work-policy',
    enpsQuestion: 'How likely are you to recommend our company based on our hybrid work policies?',
    customQuestions: [
      {
        question: 'Our hybrid work policy is clear and fair',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'The policy is applied consistently across teams',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I understand expectations for in-office vs. remote work',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'The policy supports my productivity and work-life balance',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I have flexibility within the policy framework',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'How could our hybrid work policy be improved?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Workplace Safety & Health Survey',
    description: 'Assess workplace safety practices, health protocols, and employee awareness of safety procedures.',
    category: 'workplace-safety',
    enpsQuestion: 'How likely are you to recommend our company based on our commitment to workplace safety and health?',
    customQuestions: [
      {
        question: 'I feel safe in my work environment',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Safety procedures and protocols are clearly communicated',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I have received adequate safety training for my role',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Safety equipment and protective gear are readily available when needed',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I know how to report safety concerns or hazards',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What safety improvements would you recommend?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Information Security & Data Privacy Survey',
    description: 'Evaluate employee awareness and compliance with cybersecurity and data protection policies.',
    category: 'information-security',
    enpsQuestion: 'How likely are you to recommend our company based on our information security and data privacy practices?',
    customQuestions: [
      {
        question: 'I understand our company\'s information security policies',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I have received adequate training on cybersecurity best practices',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I know how to identify and report potential security threats',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'The company takes data privacy seriously',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I feel confident in my ability to protect company data',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What additional security training or resources would be helpful?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Sexual Harassment Prevention & Reporting Survey',
    description: 'Assess awareness of sexual harassment policies, reporting mechanisms, and sense of safety.',
    category: 'sexual-harassment',
    enpsQuestion: 'How likely are you to recommend our company based on our commitment to preventing sexual harassment?',
    customQuestions: [
      {
        question: 'I understand what constitutes sexual harassment in the workplace',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I know how to report incidents of sexual harassment',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I feel safe reporting sexual harassment without fear of retaliation',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'The company takes sexual harassment complaints seriously',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I have received adequate training on sexual harassment prevention',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What would improve our sexual harassment prevention efforts?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Workplace Harassment & Discrimination Survey',
    description: 'Evaluate the workplace environment regarding harassment and discrimination of any kind.',
    category: 'harassment-discrimination',
    enpsQuestion: 'How likely are you to recommend our company based on our commitment to a harassment-free workplace?',
    customQuestions: [
      {
        question: 'I feel respected and treated fairly at work regardless of my background',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I understand our anti-harassment and anti-discrimination policies',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I know how to report harassment or discrimination',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I trust that harassment and discrimination complaints are handled appropriately',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'The workplace culture promotes respect and inclusion',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What could we do better to prevent harassment and discrimination?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Compliance & Ethics Survey',
    description: 'Assess employee understanding and adherence to regulatory compliance and ethical standards.',
    category: 'compliance-ethics',
    enpsQuestion: 'How likely are you to recommend our company based on our commitment to compliance and ethics?',
    customQuestions: [
      {
        question: 'I understand our company\'s code of conduct and ethical standards',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I have received adequate training on compliance requirements',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I know how to report ethical concerns or compliance violations',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Leadership demonstrates ethical behavior',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I feel comfortable raising ethical concerns without fear of retaliation',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What compliance or ethics training would be most valuable?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Physical Security Survey',
    description: 'Evaluate workplace physical security measures, access controls, and security awareness.',
    category: 'physical-security',
    enpsQuestion: 'How likely are you to recommend our company based on our physical security measures?',
    customQuestions: [
      {
        question: 'I feel secure in our workplace premises',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Access control measures are appropriate and well-managed',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I understand our physical security procedures',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Security personnel or measures are visible and effective',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I know how to report security concerns or suspicious activity',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What physical security improvements would you recommend?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Women\'s Safety & Equity Survey',
    description: 'Assess safety, equity, and inclusion specifically from the perspective of women employees.',
    category: 'womens-safety',
    enpsQuestion: 'How likely are you to recommend our company based on our commitment to women\'s safety and equity?',
    customQuestions: [
      {
        question: 'I feel safe and respected as a woman in this workplace',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I have equal opportunities for career advancement regardless of gender',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'The company addresses gender-specific safety concerns',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I feel comfortable reporting gender-based harassment or discrimination',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Women are represented in leadership positions',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What would improve women\'s safety and equity at our company?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'Incident Reporting & Safety Culture Survey',
    description: 'Evaluate the culture around reporting safety incidents, near-misses, and concerns.',
    category: 'incident-reporting',
    enpsQuestion: 'How likely are you to recommend our company based on our safety reporting culture?',
    customQuestions: [
      {
        question: 'I feel comfortable reporting safety incidents without fear of blame',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'I know how to report safety incidents or near-misses',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'Reported incidents are investigated and addressed promptly',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'The company learns from incidents to prevent future occurrences',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'We have a culture that encourages proactive safety reporting',
        type: 'multiple_choice',
        required: true,
        options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'],
      },
      {
        question: 'What would encourage more proactive safety reporting?',
        type: 'text',
        required: false,
      },
    ],
  },
  {
    title: 'AI Adoption & Integration Survey',
    description: 'Assess employee readiness, adoption, and satisfaction with AI tools and technologies in the workplace.',
    category: 'ai-adoption',
    enpsQuestion: 'How likely are you to recommend our company based on how we integrate AI into our work processes?',
    customQuestions: [
      { question: 'I understand how AI tools can help me in my role', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I have access to AI tools that improve my productivity', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I have received adequate training on using AI tools', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'AI integration has improved my work quality', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I feel comfortable using AI in my daily work', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'What AI tools or capabilities would be most helpful for your role?', type: 'text', required: false },
    ],
  },
  {
    title: 'AI Assistants Usage Survey',
    description: 'Evaluate employee experience and satisfaction with AI assistants (ChatGPT, Copilot, etc.) in daily work.',
    category: 'ai-assistants',
    enpsQuestion: 'How likely are you to recommend our company based on our support for using AI assistants?',
    customQuestions: [
      { question: 'I use AI assistants (like ChatGPT, Copilot, etc.) regularly in my work', type: 'multiple_choice', required: true, options: ['Daily', 'Several times a week', 'Weekly', 'Rarely', 'Never'] },
      { question: 'AI assistants help me complete tasks more efficiently', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'The company provides clear guidance on appropriate AI assistant usage', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I feel confident using AI assistants while maintaining data security', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'AI assistants have improved the quality of my work output', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'What would make AI assistants more useful for your work?', type: 'text', required: false },
    ],
  },
  {
    title: 'Company AI Strategy & Vision Survey',
    description: 'Measure employee understanding and alignment with company\'s AI initiatives and strategic direction.',
    category: 'ai-strategy',
    enpsQuestion: 'How likely are you to recommend our company based on our AI strategy and vision?',
    customQuestions: [
      { question: 'I understand our company\'s AI strategy and goals', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'Leadership clearly communicates our AI direction', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I see how AI initiatives connect to company success', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'The company is investing appropriately in AI capabilities', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I am excited about our company\'s AI future', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'What concerns do you have about our AI strategy?', type: 'text', required: false },
    ],
  },
  {
    title: 'Job Security & Stability Survey',
    description: 'Assess employee perceptions of job security, stability, and confidence in future employment.',
    category: 'job-security',
    enpsQuestion: 'How likely are you to recommend our company based on job security and stability?',
    customQuestions: [
      { question: 'I feel secure in my current role', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I am confident about the company\'s financial stability', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I worry about potential layoffs or job loss', type: 'multiple_choice', required: true, options: ['Never', 'Rarely', 'Sometimes', 'Often', 'Always'] },
      { question: 'The company communicates transparently about business challenges', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I have confidence in my role\'s future within the company', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'What would increase your sense of job security?', type: 'text', required: false },
    ],
  },
  {
    title: 'Developer Experience & Vibe Coding Survey',
    description: 'Evaluate developer satisfaction with coding environment, tools, workflow, and overall developer experience.',
    category: 'developer-experience',
    enpsQuestion: 'How likely are you to recommend our company based on the developer experience and coding environment?',
    customQuestions: [
      { question: 'I have the tools and resources needed for great developer experience', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'The coding environment and workflows allow me to be productive', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I can focus on coding without excessive meetings or interruptions', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'Our development practices and processes support quality code', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I enjoy the "vibe" and culture of our development team', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'What would improve your developer experience?', type: 'text', required: false },
    ],
  },
  {
    title: 'Automation & Process Efficiency Survey',
    description: 'Assess employee satisfaction with automation initiatives and process improvements.',
    category: 'automation',
    enpsQuestion: 'How likely are you to recommend our company based on our automation and efficiency initiatives?',
    customQuestions: [
      { question: 'Automation has reduced time spent on repetitive tasks', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I understand how automation benefits my work', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'The company identifies and automates inefficient processes', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I have input into which processes should be automated', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'Automation has improved my job satisfaction', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'What processes should we prioritize for automation?', type: 'text', required: false },
    ],
  },
  {
    title: 'Digital Transformation Survey',
    description: 'Evaluate employee experience during digital transformation initiatives and technology modernization.',
    category: 'digital-transformation',
    enpsQuestion: 'How likely are you to recommend our company based on how we handle digital transformation?',
    customQuestions: [
      { question: 'I understand the goals of our digital transformation initiatives', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I feel prepared for technology changes and modernization', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I receive adequate training and support during transitions', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'Digital transformation has improved my work experience', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'The pace of digital transformation is appropriate', type: 'multiple_choice', required: true, options: ['Too slow', 'Just right', 'Too fast', 'Not sure'] },
      { question: 'What concerns do you have about digital transformation?', type: 'text', required: false },
    ],
  },
  {
    title: 'Future of Work Survey',
    description: 'Assess employee perspectives on emerging work trends, skills needed, and workplace evolution.',
    category: 'future-of-work',
    enpsQuestion: 'How likely are you to recommend our company based on how we prepare for the future of work?',
    customQuestions: [
      { question: 'The company is preparing employees for future work trends', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I am developing skills relevant to the future of my role', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I understand how my role might evolve in the future', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'The company supports continuous learning and adaptation', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I feel confident about my career future here', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'What future work trends concern you most?', type: 'text', required: false },
    ],
  },
  {
    title: 'Sustainability & ESG Survey',
    description: 'Evaluate employee awareness and alignment with company sustainability and ESG (Environmental, Social, Governance) initiatives.',
    category: 'sustainability',
    enpsQuestion: 'How likely are you to recommend our company based on our commitment to sustainability and ESG?',
    customQuestions: [
      { question: 'I understand our company\'s sustainability goals and initiatives', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'The company is genuinely committed to environmental responsibility', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I see sustainability practices reflected in our daily operations', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'Our ESG commitments align with my personal values', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I can contribute to sustainability initiatives in my role', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'What sustainability initiatives would you like to see?', type: 'text', required: false },
    ],
  },
  {
    title: 'Burnout Prevention & Mental Resilience Survey',
    description: 'Assess employee burnout risk, mental resilience, and company support for preventing burnout.',
    category: 'burnout-prevention',
    enpsQuestion: 'How likely are you to recommend our company based on how we prevent and address employee burnout?',
    customQuestions: [
      { question: 'I feel burned out or exhausted from work', type: 'multiple_choice', required: true, options: ['Never', 'Rarely', 'Sometimes', 'Often', 'Always'] },
      { question: 'My workload is sustainable over the long term', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I can disconnect from work during non-work hours', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'The company actively works to prevent employee burnout', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I have resources and support to manage stress effectively', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'What would help prevent burnout in your role?', type: 'text', required: false },
    ],
  },
  {
    title: 'Employee Autonomy & Decision-Making Survey',
    description: 'Measure employee sense of autonomy, empowerment, and ability to make decisions in their work.',
    category: 'autonomy',
    enpsQuestion: 'How likely are you to recommend our company based on the autonomy and empowerment you have?',
    customQuestions: [
      { question: 'I have autonomy in how I approach my work', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I can make decisions without excessive approval layers', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I am trusted to use good judgment in my role', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'Micromanagement is not an issue in my work', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I feel empowered to take initiative and ownership', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'What would increase your sense of autonomy?', type: 'text', required: false },
    ],
  },
  {
    title: 'Communication Overload Survey',
    description: 'Assess employee experience with communication volume, email overload, and notification fatigue.',
    category: 'communication-overload',
    enpsQuestion: 'How likely are you to recommend our company based on how we manage communication volume?',
    customQuestions: [
      { question: 'I receive too many emails, messages, or notifications', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I can effectively manage my communication channels', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I feel overwhelmed by the volume of communications', type: 'multiple_choice', required: true, options: ['Never', 'Rarely', 'Sometimes', 'Often', 'Always'] },
      { question: 'The company respects boundaries around communication (e.g., after hours)', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'Communication tools are configured effectively to reduce noise', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'What would reduce communication overload for you?', type: 'text', required: false },
    ],
  },
  {
    title: 'Meeting Effectiveness Survey',
    description: 'Evaluate the quality, frequency, and effectiveness of meetings and their impact on productivity.',
    category: 'meeting-effectiveness',
    enpsQuestion: 'How likely are you to recommend our company based on the effectiveness of our meetings?',
    customQuestions: [
      { question: 'Most meetings I attend are necessary and productive', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I attend too many meetings that could be replaced by async communication', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'Meetings have clear agendas and objectives', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'Meeting time is used efficiently', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I have enough time for focused work outside of meetings', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'How could we improve meeting effectiveness?', type: 'text', required: false },
    ],
  },
  {
    title: 'Tool Integration & Workflow Survey',
    description: 'Assess how well work tools integrate with each other and support seamless workflows.',
    category: 'tool-integration',
    enpsQuestion: 'How likely are you to recommend our company based on how our tools integrate and work together?',
    customQuestions: [
      { question: 'Our work tools integrate well with each other', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I can access information I need without switching between many tools', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'Tool switching doesn\'t disrupt my workflow', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I understand how to use our tools effectively together', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'Our tool ecosystem supports efficient workflows', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'What tool integrations would improve your workflow?', type: 'text', required: false },
    ],
  },
  {
    title: 'Career Path Transparency Survey',
    description: 'Evaluate clarity of career advancement paths, promotion criteria, and growth opportunities.',
    category: 'career-transparency',
    enpsQuestion: 'How likely are you to recommend our company based on transparency of career paths?',
    customQuestions: [
      { question: 'I understand the career path options available to me', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'Promotion and advancement criteria are clear and transparent', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I know what skills and experiences I need for advancement', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'Career conversations with my manager are helpful and clear', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'I see examples of career growth within the company', type: 'multiple_choice', required: true, options: ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'] },
      { question: 'What would make career paths more transparent?', type: 'text', required: false },
    ],
  },
];

async function seedSurveyTemplates() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database');

    for (const template of surveyTemplates) {
      // Check if template already exists by title
      const checkResult = await client.query(
        'SELECT id FROM survey_templates WHERE LOWER(TRIM(title)) = LOWER(TRIM($1))',
        [template.title]
      );

      let existingTemplateId;
      
      if (checkResult.rows.length > 0) {
        // Template already exists, use existing ID
        existingTemplateId = checkResult.rows[0].id;
        console.log(`⚠️  Template already exists: ${template.title} (skipping)`);
      } else {
        // Template doesn't exist, create it
        const templateId = uuidv4();
        await client.query(
          `INSERT INTO survey_templates (id, title, description, category, enps_question, is_active)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [templateId, template.title, template.description, template.category, template.enpsQuestion, true]
        );
        existingTemplateId = templateId;
      }

      if (existingTemplateId) {

        // Insert custom questions
        for (let i = 0; i < template.customQuestions.length; i++) {
          const q = template.customQuestions[i];
          await client.query(
            `INSERT INTO survey_template_questions 
             (id, template_id, question, type, required, options, order_index)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             ON CONFLICT DO NOTHING`,
            [
              uuidv4(),
              existingTemplateId,
              q.question,
              q.type,
              q.required || false,
              q.options || null,
              i,
            ]
          );
        }

        console.log(`✅ Seeded template: ${template.title}`);
      } else {
        console.log(`⚠️  Template already exists: ${template.title}`);
      }
    }

    console.log('🎉 Survey templates seeding completed!');
  } catch (error) {
    console.error('❌ Error seeding survey templates:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

seedSurveyTemplates();

