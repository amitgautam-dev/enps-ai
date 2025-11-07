import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authenticateToken, extractOrganization } from '../lib/middleware';
import { query } from '../lib/database';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Configure multer for file uploads
const uploadsDir = path.join(process.cwd(), 'uploads', 'survey-media');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp|mp4|webm/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image and video files are allowed'));
    }
  },
});

/**
 * GET /api/surveys
 * Get all surveys for the organization
 */
router.get('/', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const user = req.user;
    const userId = user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'User authentication required' });
    }

    // Fetch current user data from database to get latest isDepartmentManager and isTeamManager flags
    const userResult = await query(
      `SELECT role, is_department_manager, is_team_manager
       FROM users
       WHERE id = $1 AND organization_id = $2`,
      [userId, req.organizationId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userResult.rows[0];
    const userRole = userData.role;
    const isDepartmentManager = userData.is_department_manager || false;
    const isTeamManager = userData.is_team_manager || false;

    // Build WHERE clause based on user role
    let whereClause = 'WHERE s.organization_id = $1';
    const params: any[] = [req.organizationId];
    let paramIndex = 2;

    // Check if 'all' query parameter is set to bypass creator filter
    const includeAll = req.query.all === 'true';

    // CEO, HR, and Admin can see all surveys
    // Department Manager and Team Manager can only see surveys they created
    // Unless 'all=true' parameter is provided, which allows viewing all surveys
    if (!includeAll && userRole !== 'ceo' && userRole !== 'hr' && userRole !== 'admin') {
      if (isDepartmentManager || isTeamManager) {
        whereClause += ` AND s.created_by = $${paramIndex}`;
        params.push(userId);
        paramIndex++;
      }
    }

    const result = await query(
      `SELECT s.id, s.organization_id, s.created_by, s.title, s.description, s.enps_question, 
              s.status, s.scheduled_at, s.started_on, s.end_date, s.cover_message, s.cover_media, s.thank_you_message,
              s.recurring_frequency, s.recurring_start_date, s.recurring_end_date,
              s.target_all_employees, s.target_departments, s.target_teams, s.target_locations,
              s.is_anonymous, s.created_at, s.updated_at,
              u.name as created_by_name, u.email as created_by_email
       FROM surveys s
       LEFT JOIN users u ON s.created_by = u.id
       ${whereClause}
       ORDER BY s.created_at DESC`,
      params
    );

    // Get sections and questions for each survey
    const surveysWithSections = await Promise.all(
      result.rows.map(async (survey) => {
        // Get sections
        const sectionsResult = await query(
          'SELECT id, title, description, enps_question, order_index FROM survey_sections WHERE survey_id = $1 ORDER BY order_index ASC',
          [survey.id]
        );

        // Get questions for each section (including section eNPS question with order_index = -1)
        const sections = await Promise.all(
          sectionsResult.rows.map(async (section: any) => {
            const questionsResult = await query(
              'SELECT id, question, type, required, options, order_index FROM custom_questions WHERE section_id = $1 ORDER BY order_index ASC',
              [section.id]
            );
            
            // Find the section eNPS question (order_index = -1)
            const sectionEnpsQuestion = questionsResult.rows.find((q: any) => q.order_index === -1);
            
            return {
              id: section.id,
              title: section.title,
              description: section.description,
              enpsQuestion: section.enps_question,
              enpsQuestionId: sectionEnpsQuestion?.id, // Include the question ID for section eNPS
              orderIndex: section.order_index,
              questions: questionsResult.rows.filter((q: any) => q.order_index !== -1), // Exclude eNPS from regular questions
            };
          })
        );

        // Also get legacy questions without section_id for backward compatibility
        const legacyQuestionsResult = await query(
          'SELECT id, question, type, required, options, order_index FROM custom_questions WHERE survey_id = $1 AND section_id IS NULL ORDER BY order_index ASC',
          [survey.id]
        );

        return {
          ...survey,
          enpsQuestion: survey.enps_question,
          coverMessage: survey.cover_message,
          thankYouMessage: survey.thank_you_message,
          scheduledAt: survey.scheduled_at,
          startedOn: survey.started_on,
          endDate: survey.end_date,
          createdAt: survey.created_at,
          updatedAt: survey.updated_at,
          targetAllEmployees: survey.target_all_employees,
          targetDepartments: survey.target_departments || [],
          targetTeams: survey.target_teams || [],
          targetLocations: survey.target_locations || [],
          isAnonymous: survey.is_anonymous,
          createdBy: survey.created_by,
          createdByName: survey.created_by_name,
          createdByEmail: survey.created_by_email,
          sections: sections.length > 0 ? sections : undefined,
          customQuestions: legacyQuestionsResult.rows.length > 0 ? legacyQuestionsResult.rows : undefined,
        };
      })
    );

    res.json(surveysWithSections);
  } catch (error) {
    console.error('Get surveys error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/surveys/templates
 * Get active survey templates for tenants
 */
router.get('/templates', authenticateToken, async (req, res) => {
  try {
    const { category } = req.query;

    let sql = `
      SELECT id, title, description, category, enps_question, 
             usage_count, created_at, updated_at
      FROM survey_templates
      WHERE is_active = true
    `;
    const params: any[] = [];
    let paramIndex = 1;

    if (category) {
      sql += ` AND category = $${paramIndex}`;
      params.push(category);
      paramIndex++;
    }

    sql += ` ORDER BY usage_count DESC, created_at DESC`;

    const result = await query(sql, params);

    // Get custom questions for each template
    const templatesWithQuestions = await Promise.all(
      result.rows.map(async (template) => {
        const questionsResult = await query(
          `SELECT id, question, type, required, options, order_index 
           FROM survey_template_questions 
           WHERE template_id = $1 
           ORDER BY order_index ASC`,
          [template.id]
        );
        return {
          ...template,
          customQuestions: questionsResult.rows,
        };
      })
    );

    res.json(templatesWithQuestions);
  } catch (error) {
    console.error('Get survey templates error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/surveys/templates/:id/increment-usage
 * Increment usage count for a template when it's used
 */
router.post('/templates/:id/increment-usage', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Increment usage count
    await query(
      `UPDATE survey_templates 
       SET usage_count = usage_count + 1 
       WHERE id = $1`,
      [id]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Increment template usage error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/surveys/templates/:id
 * Get a specific survey template for tenants
 */
router.get('/templates/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const templateResult = await query(
      `SELECT id, title, description, category, enps_question, 
              usage_count, created_at, updated_at
       FROM survey_templates
       WHERE id = $1 AND is_active = true`,
      [id]
    );

    if (templateResult.rows.length === 0) {
      return res.status(404).json({ error: 'Survey template not found' });
    }

    const template = templateResult.rows[0];

    // Get custom questions
    const questionsResult = await query(
      `SELECT id, question, type, required, options, order_index 
       FROM survey_template_questions 
       WHERE template_id = $1 
       ORDER BY order_index ASC`,
      [id]
    );

    res.json({
      ...template,
      customQuestions: questionsResult.rows,
    });
  } catch (error) {
    console.error('Get survey template error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/surveys/:id
 * Get a specific survey
 */
router.get('/:id', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT s.id, s.organization_id, s.created_by, s.title, s.description, s.enps_question, 
              s.status, s.scheduled_at, s.started_on, s.end_date, s.cover_message, s.cover_media, s.thank_you_message,
              s.recurring_frequency, s.recurring_start_date, s.recurring_end_date,
              s.target_all_employees, s.target_departments, s.target_teams, s.target_locations, s.is_anonymous,
              s.created_at, s.updated_at,
              u.name as created_by_name, u.email as created_by_email
       FROM surveys s
       LEFT JOIN users u ON s.created_by = u.id
       WHERE s.id = $1 AND s.organization_id = $2`,
      [id, req.organizationId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    const survey = result.rows[0];

    // Get sections
    const sectionsResult = await query(
      'SELECT id, title, description, enps_question, order_index FROM survey_sections WHERE survey_id = $1 ORDER BY order_index ASC',
      [id]
    );

    // Get questions for each section (including section eNPS question with order_index = -1)
    const sections = await Promise.all(
      sectionsResult.rows.map(async (section: any) => {
        const questionsResult = await query(
          'SELECT id, question, type, required, options, order_index FROM custom_questions WHERE section_id = $1 ORDER BY order_index ASC',
          [section.id]
        );
        
        // Find the section eNPS question (order_index = -1)
        const sectionEnpsQuestion = questionsResult.rows.find((q: any) => q.order_index === -1);
        
        return {
          ...section,
          enpsQuestionId: sectionEnpsQuestion?.id, // Include the question ID for section eNPS
          questions: questionsResult.rows.filter((q: any) => q.order_index !== -1), // Exclude eNPS from regular questions
        };
      })
    );

    // Also get legacy questions without section_id for backward compatibility
    const legacyQuestionsResult = await query(
      'SELECT id, question, type, required, options, order_index FROM custom_questions WHERE survey_id = $1 AND section_id IS NULL ORDER BY order_index ASC',
      [id]
    );

    res.json({
      ...survey,
      enpsQuestion: survey.enps_question,
      coverMessage: survey.cover_message,
      coverMedia: survey.cover_media,
      thankYouMessage: survey.thank_you_message,
      scheduledAt: survey.scheduled_at,
      startedOn: survey.started_on,
      endDate: survey.end_date,
      isAnonymous: survey.is_anonymous,
      targetAllEmployees: survey.target_all_employees,
      targetDepartments: survey.target_departments || [],
      targetTeams: survey.target_teams || [],
      targetLocations: survey.target_locations || [],
      createdBy: survey.created_by,
      createdByName: survey.created_by_name,
      createdByEmail: survey.created_by_email,
      sections: sections.map((s: any) => ({
        ...s,
        enpsQuestion: s.enps_question,
      })),
      customQuestions: legacyQuestionsResult.rows.length > 0 ? legacyQuestionsResult.rows : undefined,
    });
  } catch (error) {
    console.error('Get survey error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/surveys
 * Create a new survey
 */
router.post('/', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const {
      title,
      description,
      enpsQuestion,
      customQuestions,
      sections,
      status,
      scheduledAt,
      endDate,
      coverMessage,
      coverMedia,
      thankYouMessage,
      recurring,
      targetAudience,
      isAnonymous,
    } = req.body;

    // Debug logging
    console.log('=== CREATE SURVEY DEBUG ===');
    console.log('Request body keys:', Object.keys(req.body));
    console.log('targetAudience:', JSON.stringify(targetAudience, null, 2));
    console.log('req.body.targetAllEmployees:', req.body.targetAllEmployees);
    console.log('req.body.targetDepartments:', req.body.targetDepartments);
    console.log('req.body.targetTeams:', req.body.targetTeams);
    console.log('req.body.targetLocations:', req.body.targetLocations);

    if (!title || !enpsQuestion) {
      return res.status(400).json({ error: 'Title and eNPS question are required' });
    }

    const surveyId = uuidv4();

    // Extract target audience information
    const targetAllEmployees = targetAudience?.allEmployees || req.body.targetAllEmployees || false;
    const targetDepartments = targetAudience?.departments || req.body.targetDepartments || [];
    const targetTeams = targetAudience?.teams || req.body.targetTeams || [];
    const targetLocations = targetAudience?.locations || req.body.targetLocations || [];

    console.log('Extracted values:');
    console.log('  targetAllEmployees:', targetAllEmployees);
    console.log('  targetDepartments:', targetDepartments, '(type:', typeof targetDepartments, ', isArray:', Array.isArray(targetDepartments), ')');
    console.log('  targetTeams:', targetTeams, '(type:', typeof targetTeams, ', isArray:', Array.isArray(targetTeams), ')');
    console.log('  targetLocations:', targetLocations, '(type:', typeof targetLocations, ', isArray:', Array.isArray(targetLocations), ')');

    // Create survey
    await query(
      `INSERT INTO surveys (id, organization_id, created_by, title, description, enps_question, 
                           status, scheduled_at, end_date, cover_message, cover_media, thank_you_message,
                           recurring_frequency, recurring_start_date, recurring_end_date, 
                           target_all_employees, target_departments, target_teams, target_locations, is_anonymous)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)`,
      [
        surveyId,
        req.organizationId,
        req.user?.id || null,
        title,
        description || null,
        enpsQuestion,
        status || 'draft',
        scheduledAt || null,
        endDate || null,
        coverMessage || null,
        coverMedia ? (typeof coverMedia === 'string' ? coverMedia : JSON.stringify(coverMedia)) : null,
        thankYouMessage || null,
        recurring?.frequency || null,
        recurring?.startDate || null,
        recurring?.endDate || null,
        targetAllEmployees,
        Array.isArray(targetDepartments) && targetDepartments.length > 0 ? targetDepartments : null,
        Array.isArray(targetTeams) && targetTeams.length > 0 ? targetTeams : null,
        Array.isArray(targetLocations) && targetLocations.length > 0 ? targetLocations : null,
        isAnonymous !== undefined ? isAnonymous : true,
      ]
    );

    console.log('Values being inserted:');
    console.log('  target_all_employees:', targetAllEmployees);
    console.log('  target_departments:', Array.isArray(targetDepartments) && targetDepartments.length > 0 ? targetDepartments : null);
    console.log('  target_teams:', Array.isArray(targetTeams) && targetTeams.length > 0 ? targetTeams : null);
    console.log('  target_locations:', Array.isArray(targetLocations) && targetLocations.length > 0 ? targetLocations : null);

    // Create sections if provided
    if (sections && Array.isArray(sections) && sections.length > 0) {
      console.log(`Creating ${sections.length} sections for survey ${surveyId}`);
      for (let sectionIndex = 0; sectionIndex < sections.length; sectionIndex++) {
        const section = sections[sectionIndex];
        const sectionId = uuidv4();
        
        console.log(`Creating section ${sectionIndex + 1}/${sections.length}: ${section.title}`);
        
        await query(
          `INSERT INTO survey_sections (id, survey_id, title, description, enps_question, order_index)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            sectionId,
            surveyId,
            section.title,
            section.description || null,
            section.enpsQuestion || null,
            sectionIndex,
          ]
        );

        // Create a custom_question entry for the section eNPS question if it exists
        // This allows us to store responses with a valid question_id UUID
        let sectionEnpsQuestionId: string | null = null;
        if (section.enpsQuestion && section.enpsQuestion.trim()) {
          sectionEnpsQuestionId = uuidv4();
          await query(
            `INSERT INTO custom_questions (id, survey_id, section_id, question, type, required, order_index)
             VALUES ($1, $2, $3, $4, 'rating', true, -1)`,
            [
              sectionEnpsQuestionId,
              surveyId,
              sectionId,
              section.enpsQuestion,
            ]
          );
        }

        // Create questions for this section
        if (section.questions && Array.isArray(section.questions)) {
          console.log(`  Creating ${section.questions.length} questions for section ${section.title}`);
          for (let qIndex = 0; qIndex < section.questions.length; qIndex++) {
            const q = section.questions[qIndex];
            await query(
              `INSERT INTO custom_questions (id, survey_id, section_id, question, type, required, options, order_index)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
              [
                uuidv4(),
                surveyId,
                sectionId,
                q.question,
                q.type,
                q.required || false,
                q.options || null,
                qIndex,
              ]
            );
          }
        } else {
          console.log(`  No questions for section ${section.title}`);
        }
      }
      console.log(`Successfully created ${sections.length} sections`);
    } else {
      console.log('No sections provided or sections is not an array');
    }

    // Create legacy custom questions (without section) if provided for backward compatibility
    if (customQuestions && Array.isArray(customQuestions)) {
      for (let i = 0; i < customQuestions.length; i++) {
        const q = customQuestions[i];
        await query(
          `INSERT INTO custom_questions (id, survey_id, question, type, required, options, order_index)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            uuidv4(),
            surveyId,
            q.question,
            q.type,
            q.required || false,
            q.options || null,
            i,
          ]
        );
      }
    }

    // Get the created survey with sections
    const surveyResult = await query(
      'SELECT * FROM surveys WHERE id = $1',
      [surveyId]
    );

    console.log('Survey saved to database:');
    console.log('  target_all_employees:', surveyResult.rows[0]?.target_all_employees);
    console.log('  target_departments:', surveyResult.rows[0]?.target_departments);
    console.log('  target_teams:', surveyResult.rows[0]?.target_teams);
    console.log('  target_locations:', surveyResult.rows[0]?.target_locations);
    console.log('=== END CREATE SURVEY DEBUG ===');

    // Get sections
    const sectionsResult = await query(
      'SELECT id, title, description, enps_question, order_index FROM survey_sections WHERE survey_id = $1 ORDER BY order_index ASC',
      [surveyId]
    );

    const sectionsWithQuestions = await Promise.all(
      sectionsResult.rows.map(async (section: any) => {
        const questionsResult = await query(
          'SELECT id, question, type, required, options, order_index FROM custom_questions WHERE section_id = $1 ORDER BY order_index ASC',
          [section.id]
        );
        return {
          ...section,
          questions: questionsResult.rows,
        };
      })
    );

    res.status(201).json({
      ...surveyResult.rows[0],
      sections: sectionsWithQuestions.length > 0 ? sectionsWithQuestions : undefined,
    });
  } catch (error) {
    console.error('Create survey error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PATCH /api/surveys/:id
 * Update a survey
 */
router.patch('/:id', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const { sections } = updates;

    // Debug logging
    console.log('=== UPDATE SURVEY DEBUG ===');
    console.log('Survey ID:', id);
    console.log('Request body keys:', Object.keys(updates));
    console.log('updates.targetAudience:', JSON.stringify(updates.targetAudience, null, 2));
    console.log('updates.targetAllEmployees:', updates.targetAllEmployees);
    console.log('updates.targetDepartments:', updates.targetDepartments);
    console.log('updates.targetTeams:', updates.targetTeams);
    console.log('updates.targetLocations:', updates.targetLocations);

    // Check if survey exists and belongs to organization
    const checkResult = await query(
      'SELECT id, created_by FROM surveys WHERE id = $1 AND organization_id = $2',
      [id, req.organizationId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    const survey = checkResult.rows[0];
    const userId = req.user?.id;
    const userRole = req.user?.role;
    const isAdminOrCEOOrHR = userRole === 'admin' || userRole === 'ceo' || userRole === 'hr';

    // Check if this is only a status change (excluding sections)
    const updateKeys = Object.keys(updates).filter(key => key !== 'sections');
    const isOnlyStatusChange = updateKeys.length === 1 && updates.status !== undefined;
    const isPauseOrStop = isOnlyStatusChange && (updates.status === 'paused' || updates.status === 'stopped');
    const isStart = isOnlyStatusChange && (updates.status === 'active');

    // Check permissions:
    // - CEO/Admin/HR can pause/stop any survey (if only status is being changed)
    // - All users (including CEO/Admin/HR) can only start surveys they created
    // - CEO/Admin/HR can only edit other fields of surveys they created
    // - Others can only edit/delete their own surveys
    if (survey.created_by !== userId) {
      if (isPauseOrStop && isAdminOrCEOOrHR) {
        // Allow CEO/Admin/HR to pause/stop any survey (only status change)
        console.log('Allowing CEO/Admin/HR to pause/stop survey they did not create');
      } else if (isStart) {
        // No one can start a survey they didn't create (including CEO/Admin/HR)
        return res.status(403).json({ error: 'You can only start surveys you created' });
      } else {
        // Even if user is CEO/Admin/HR, they can't edit other fields of someone else's survey
        return res.status(403).json({ error: 'You can only edit surveys you created' });
      }
    }

    // Build update query dynamically
    const updateFields: string[] = [];
    const updateValues: any[] = [];
    let paramIndex = 1;

    const allowedFields = [
      'title', 'description', 'enps_question', 'status',
      'scheduled_at', 'end_date', 'cover_message', 'cover_media', 'thank_you_message',
      'recurring_frequency', 'recurring_start_date', 'recurring_end_date',
      'target_all_employees', 'is_anonymous'
    ];

    // Handle target audience fields separately (they come as camelCase from frontend)
    const targetAudience = updates.targetAudience || {};
    const targetAllEmployees = targetAudience.allEmployees !== undefined ? targetAudience.allEmployees : (updates.targetAllEmployees !== undefined ? updates.targetAllEmployees : undefined);
    const targetDepartments = targetAudience.departments !== undefined ? targetAudience.departments : (updates.targetDepartments !== undefined ? updates.targetDepartments : undefined);
    const targetTeams = targetAudience.teams !== undefined ? targetAudience.teams : (updates.targetTeams !== undefined ? updates.targetTeams : undefined);
    const targetLocations = targetAudience.locations !== undefined ? targetAudience.locations : (updates.targetLocations !== undefined ? updates.targetLocations : undefined);

    console.log('Extracted target audience values:');
    console.log('  targetAllEmployees:', targetAllEmployees, '(undefined?', targetAllEmployees === undefined, ')');
    console.log('  targetDepartments:', targetDepartments, '(undefined?', targetDepartments === undefined, ', type:', typeof targetDepartments, ', isArray:', Array.isArray(targetDepartments), ')');
    console.log('  targetTeams:', targetTeams, '(undefined?', targetTeams === undefined, ', type:', typeof targetTeams, ', isArray:', Array.isArray(targetTeams), ')');
    console.log('  targetLocations:', targetLocations, '(undefined?', targetLocations === undefined, ', type:', typeof targetLocations, ', isArray:', Array.isArray(targetLocations), ')');

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        updateFields.push(`${field} = $${paramIndex}`);
        // Handle cover_media - convert object to JSON string if needed
        if (field === 'cover_media' && updates[field] !== null && typeof updates[field] === 'object') {
          updateValues.push(JSON.stringify(updates[field]));
        } else {
          updateValues.push(updates[field]);
        }
        paramIndex++;
      }
    }

    // Handle target audience fields
    if (targetAllEmployees !== undefined) {
      console.log('Adding target_all_employees to update:', targetAllEmployees);
      updateFields.push(`target_all_employees = $${paramIndex}`);
      updateValues.push(targetAllEmployees);
      paramIndex++;
    }
    if (targetDepartments !== undefined) {
      const deptValue = Array.isArray(targetDepartments) && targetDepartments.length > 0 ? targetDepartments : null;
      console.log('Adding target_departments to update:', deptValue);
      updateFields.push(`target_departments = $${paramIndex}`);
      updateValues.push(deptValue);
      paramIndex++;
    }
    if (targetTeams !== undefined) {
      const teamsValue = Array.isArray(targetTeams) && targetTeams.length > 0 ? targetTeams : null;
      console.log('Adding target_teams to update:', teamsValue);
      updateFields.push(`target_teams = $${paramIndex}`);
      updateValues.push(teamsValue);
      paramIndex++;
    }
    if (targetLocations !== undefined) {
      const locValue = Array.isArray(targetLocations) && targetLocations.length > 0 ? targetLocations : null;
      console.log('Adding target_locations to update:', locValue);
      updateFields.push(`target_locations = $${paramIndex}`);
      updateValues.push(locValue);
      paramIndex++;
    }

    // If survey is being started (status changing to 'active'), set started_on
    if (isStart) {
      // Check current status to only set started_on if it's not already set
      const currentSurvey = await query(
        'SELECT status, started_on FROM surveys WHERE id = $1 AND organization_id = $2',
        [id, req.organizationId]
      );
      
      if (currentSurvey.rows.length > 0 && !currentSurvey.rows[0].started_on) {
        updateFields.push(`started_on = CURRENT_TIMESTAMP`);
      }
    }

    console.log('Update fields:', updateFields);
    console.log('Update values:', updateValues);

    // Update survey fields if any
    if (updateFields.length > 0) {
      updateValues.push(id, req.organizationId);
      await query(
        `UPDATE surveys SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP
         WHERE id = $${paramIndex} AND organization_id = $${paramIndex + 1}`,
        updateValues
      );
    }

    // Update sections if provided
    if (sections !== undefined && Array.isArray(sections)) {
      // Delete existing sections and their questions (CASCADE will handle questions)
      await query(
        'DELETE FROM survey_sections WHERE survey_id = $1',
        [id]
      );

      // Create new sections
      if (sections.length > 0) {
        for (let sectionIndex = 0; sectionIndex < sections.length; sectionIndex++) {
          const section = sections[sectionIndex];
          const sectionId = uuidv4();
          
          await query(
            `INSERT INTO survey_sections (id, survey_id, title, description, enps_question, order_index)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
              sectionId,
              id,
              section.title,
              section.description || null,
              section.enpsQuestion || section.enps_question || null,
              sectionIndex,
            ]
          );

          // Create a custom_question entry for the section eNPS question if it exists
          let sectionEnpsQuestionId: string | null = null;
          if ((section.enpsQuestion || section.enps_question) && (section.enpsQuestion || section.enps_question).trim()) {
            sectionEnpsQuestionId = uuidv4();
            await query(
              `INSERT INTO custom_questions (id, survey_id, section_id, question, type, required, order_index)
               VALUES ($1, $2, $3, $4, 'rating', true, -1)`,
              [
                sectionEnpsQuestionId,
                id,
                sectionId,
                section.enpsQuestion || section.enps_question,
              ]
            );
          }

          // Create questions for this section
          if (section.questions && Array.isArray(section.questions)) {
            for (let qIndex = 0; qIndex < section.questions.length; qIndex++) {
              const q = section.questions[qIndex];
              await query(
                `INSERT INTO custom_questions (id, survey_id, section_id, question, type, required, options, order_index)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                [
                  uuidv4(),
                  id,
                  sectionId,
                  q.question,
                  q.type,
                  q.required || false,
                  q.options || null,
                  qIndex,
                ]
              );
            }
          }
        }
      }
    }

    // Get updated survey with sections
    const result = await query(
      `SELECT id, organization_id, title, description, enps_question, 
              status, scheduled_at, end_date, cover_message, thank_you_message,
              recurring_frequency, recurring_start_date, recurring_end_date,
              target_all_employees, target_departments, target_teams, target_locations, is_anonymous,
              created_at, updated_at
       FROM surveys WHERE id = $1`,
      [id]
    );

    const updatedSurvey = result.rows[0];

    console.log('Survey after update:');
    console.log('  target_all_employees:', updatedSurvey.target_all_employees);
    console.log('  target_departments:', updatedSurvey.target_departments);
    console.log('  target_teams:', updatedSurvey.target_teams);
    console.log('  target_locations:', updatedSurvey.target_locations);
    console.log('=== END UPDATE SURVEY DEBUG ===');

    // Get sections
    const sectionsResult = await query(
      'SELECT id, title, description, enps_question, order_index FROM survey_sections WHERE survey_id = $1 ORDER BY order_index ASC',
      [id]
    );

    // Get questions for each section (including section eNPS question with order_index = -1)
    const sectionsWithQuestions = await Promise.all(
      sectionsResult.rows.map(async (section: any) => {
        const questionsResult = await query(
          'SELECT id, question, type, required, options, order_index FROM custom_questions WHERE section_id = $1 ORDER BY order_index ASC',
          [section.id]
        );
        
        // Find the section eNPS question (order_index = -1)
        const sectionEnpsQuestion = questionsResult.rows.find((q: any) => q.order_index === -1);
        
        return {
          ...section,
          enpsQuestion: section.enps_question,
          enpsQuestionId: sectionEnpsQuestion?.id, // Include the question ID for section eNPS
          questions: questionsResult.rows.filter((q: any) => q.order_index !== -1), // Exclude eNPS from regular questions
        };
      })
    );

    res.json({
      ...updatedSurvey,
      enpsQuestion: updatedSurvey.enps_question,
      coverMessage: updatedSurvey.cover_message,
      thankYouMessage: updatedSurvey.thank_you_message,
      scheduledAt: updatedSurvey.scheduled_at,
      endDate: updatedSurvey.end_date,
      isAnonymous: updatedSurvey.is_anonymous,
      targetAllEmployees: updatedSurvey.target_all_employees,
      targetDepartments: updatedSurvey.target_departments || [],
      targetTeams: updatedSurvey.target_teams || [],
      targetLocations: updatedSurvey.target_locations || [],
      sections: sectionsWithQuestions,
    });
  } catch (error) {
    console.error('Update survey error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/surveys/:id/clone
 * Clone a survey
 */
router.post('/:id/clone', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { id } = req.params;
    const { newTitle } = req.body;

    if (!newTitle || !newTitle.trim()) {
      return res.status(400).json({ error: 'Survey title is required' });
    }

    // Verify original survey exists and belongs to organization
    const originalSurveyResult = await query(
      `SELECT id, organization_id, title, description, enps_question, 
              status, scheduled_at, end_date, cover_message, thank_you_message,
              recurring_frequency, recurring_start_date, recurring_end_date,
              target_all_employees, is_anonymous
       FROM surveys
       WHERE id = $1 AND organization_id = $2`,
      [id, req.organizationId]
    );

    if (originalSurveyResult.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    // Check if title already exists for this organization
    const titleCheck = await query(
      'SELECT id FROM surveys WHERE title = $1 AND organization_id = $2',
      [newTitle.trim(), req.organizationId]
    );

    if (titleCheck.rows.length > 0) {
      return res.status(400).json({ error: 'A survey with this title already exists' });
    }

    const originalSurvey = originalSurveyResult.rows[0];
    const newSurveyId = uuidv4();

    // Create the cloned survey (as draft, no schedule)
    await query(
      `INSERT INTO surveys (id, organization_id, created_by, title, description, enps_question, 
                           status, scheduled_at, end_date, cover_message, thank_you_message,
                           recurring_frequency, recurring_start_date, recurring_end_date, 
                           target_all_employees, is_anonymous)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
      [
        newSurveyId,
        req.organizationId,
        req.user?.id || null,
        newTitle.trim(),
        originalSurvey.description,
        originalSurvey.enps_question,
        'draft',
        null, // No schedule for cloned survey
        null,
        originalSurvey.cover_message,
        originalSurvey.thank_you_message,
        originalSurvey.recurring_frequency,
        originalSurvey.recurring_start_date,
        originalSurvey.recurring_end_date,
        originalSurvey.target_all_employees,
        originalSurvey.is_anonymous !== undefined ? originalSurvey.is_anonymous : true,
      ]
    );

    // Clone sections and questions
    const sectionsResult = await query(
      'SELECT id, title, description, enps_question, order_index FROM survey_sections WHERE survey_id = $1 ORDER BY order_index ASC',
      [id]
    );

    for (const section of sectionsResult.rows) {
      const newSectionId = uuidv4();
      
      await query(
        `INSERT INTO survey_sections (id, survey_id, title, description, enps_question, order_index)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          newSectionId,
          newSurveyId,
          section.title,
          section.description,
          section.enps_question,
          section.order_index,
        ]
      );

      // Clone questions for this section
      const questionsResult = await query(
        'SELECT question, type, required, options, order_index FROM custom_questions WHERE section_id = $1 ORDER BY order_index ASC',
        [section.id]
      );

      for (const question of questionsResult.rows) {
        await query(
          `INSERT INTO custom_questions (id, survey_id, section_id, question, type, required, options, order_index)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            uuidv4(),
            newSurveyId,
            newSectionId,
            question.question,
            question.type,
            question.required,
            question.options,
            question.order_index,
          ]
        );
      }
    }

    // Get the cloned survey with sections
    const clonedSurveyResult = await query(
      `SELECT id, organization_id, title, description, enps_question, 
              status, scheduled_at, end_date, cover_message, thank_you_message,
              recurring_frequency, recurring_start_date, recurring_end_date,
              target_all_employees,
              created_at, updated_at
       FROM surveys WHERE id = $1`,
      [newSurveyId]
    );

    const clonedSurvey = clonedSurveyResult.rows[0];

    // Get sections
    const clonedSectionsResult = await query(
      'SELECT id, title, description, enps_question, order_index FROM survey_sections WHERE survey_id = $1 ORDER BY order_index ASC',
      [newSurveyId]
    );

    // Get questions for each section
    const sectionsWithQuestions = await Promise.all(
      clonedSectionsResult.rows.map(async (section: any) => {
        const questionsResult = await query(
          'SELECT id, question, type, required, options, order_index FROM custom_questions WHERE section_id = $1 ORDER BY order_index ASC',
          [section.id]
        );
        return {
          ...section,
          enpsQuestion: section.enps_question,
          questions: questionsResult.rows,
        };
      })
    );

    res.status(201).json({
      ...clonedSurvey,
      enpsQuestion: clonedSurvey.enps_question,
      coverMessage: clonedSurvey.cover_message,
      thankYouMessage: clonedSurvey.thank_you_message,
      scheduledAt: clonedSurvey.scheduled_at,
      endDate: clonedSurvey.end_date,
      createdAt: clonedSurvey.created_at,
      updatedAt: clonedSurvey.updated_at,
      sections: sectionsWithQuestions,
    });
  } catch (error) {
    console.error('Clone survey error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/surveys/:id
 * Delete a survey
 */
router.delete('/:id', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    // Check if survey exists and belongs to organization
    const checkResult = await query(
      'SELECT id, created_by FROM surveys WHERE id = $1 AND organization_id = $2',
      [id, req.organizationId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    const survey = checkResult.rows[0];

    // Check permissions: CEO/Admin/HR can only delete surveys they created
    // Others can only delete their own surveys
    if (survey.created_by !== userId) {
      // Even if user is CEO/Admin/HR, they can't delete someone else's survey
      return res.status(403).json({ error: 'You can only delete surveys you created' });
    }

    const result = await query(
      'DELETE FROM surveys WHERE id = $1 AND organization_id = $2 RETURNING id',
      [id, req.organizationId]
    );

    res.json({ message: 'Survey deleted successfully' });
  } catch (error) {
    console.error('Delete survey error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/surveys/:id/responses/stats
 * Get response statistics for a survey (submitted and in-progress counts)
 */
router.get('/:id/responses/stats', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User authentication required' });
    }

    // Fetch current user data from database to get latest role and manager flags
    const userResult = await query(
      `SELECT role, is_department_manager, is_team_manager
       FROM users
       WHERE id = $1 AND organization_id = $2`,
      [userId, req.organizationId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userResult.rows[0];
    const userRole = userData.role;
    const isDepartmentManager = userData.is_department_manager || false;
    const isTeamManager = userData.is_team_manager || false;

    // Verify survey belongs to organization
    const surveyCheck = await query(
      'SELECT id, created_by FROM surveys WHERE id = $1 AND organization_id = $2',
      [id, req.organizationId]
    );

    if (surveyCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    const survey = surveyCheck.rows[0];

    // Check permissions: CEO, HR, Admin can see all, Department/Team Managers can only see their own
    const canAccess = 
      userRole === 'ceo' || 
      userRole === 'hr' || 
      userRole === 'admin' ||
      (isDepartmentManager && survey.created_by === userId) ||
      (isTeamManager && survey.created_by === userId);

    if (!canAccess) {
      return res.status(403).json({ error: 'You do not have permission to view responses for this survey' });
    }

    const statsResult = await query(
      `SELECT 
        COUNT(CASE WHEN status = 'submitted' THEN 1 END)::int as submitted_count,
        COUNT(CASE WHEN status = 'draft' THEN 1 END)::int as in_progress_count
       FROM survey_responses
       WHERE survey_id = $1 AND organization_id = $2`,
      [id, req.organizationId]
    );

    res.json(statsResult.rows[0] || { submitted_count: 0, in_progress_count: 0 });
  } catch (error) {
    console.error('Get survey response stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/surveys/:id/responses
 * Get responses for a survey
 */
router.get('/:id/responses', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User authentication required' });
    }

    // Fetch current user data from database to get latest role and manager flags
    const userResult = await query(
      `SELECT role, is_department_manager, is_team_manager
       FROM users
       WHERE id = $1 AND organization_id = $2`,
      [userId, req.organizationId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userResult.rows[0];
    const userRole = userData.role;
    const isDepartmentManager = userData.is_department_manager || false;
    const isTeamManager = userData.is_team_manager || false;

    // Verify survey belongs to organization
    const surveyCheck = await query(
      'SELECT id, created_by FROM surveys WHERE id = $1 AND organization_id = $2',
      [id, req.organizationId]
    );

    if (surveyCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    const survey = surveyCheck.rows[0];

    // Check permissions: CEO, HR, Admin can see all, Department/Team Managers can only see their own
    const canAccess = 
      userRole === 'ceo' || 
      userRole === 'hr' || 
      userRole === 'admin' ||
      (isDepartmentManager && survey.created_by === userId) ||
      (isTeamManager && survey.created_by === userId);

    if (!canAccess) {
      return res.status(403).json({ error: 'You do not have permission to view responses for this survey' });
    }

    const result = await query(
      `SELECT sr.id, sr.survey_id, sr.user_id, sr.enps_score, sr.is_anonymous,
              sr.submitted_at, sr.department_id, sr.team_id, sr.location_id, sr.tenure_months,
              COALESCE(d.name, u_d.name) as department_name,
              COALESCE(t.name, u_t.name) as team_name,
              COALESCE(l.name, u_l.name) as location_name,
              u.name as user_name, u.email as user_email
       FROM survey_responses sr
       LEFT JOIN departments d ON sr.department_id = d.id AND d.organization_id = sr.organization_id
       LEFT JOIN teams t ON sr.team_id = t.id AND t.organization_id = sr.organization_id
       LEFT JOIN locations l ON sr.location_id = l.id AND l.organization_id = sr.organization_id
       LEFT JOIN users u ON sr.user_id = u.id
       LEFT JOIN departments u_d ON u.department_id = u_d.id AND u_d.organization_id = sr.organization_id
       LEFT JOIN teams u_t ON u.team_id = u_t.id AND u_t.organization_id = sr.organization_id
       LEFT JOIN locations u_l ON u.location_id = u_l.id AND u_l.organization_id = sr.organization_id
       WHERE sr.survey_id = $1 AND sr.organization_id = $2 AND sr.status = 'submitted'
       ORDER BY sr.submitted_at DESC`,
      [id, req.organizationId]
    );

    // Get answers for each response
    const responsesWithAnswers = await Promise.all(
      result.rows.map(async (response) => {
        const answersResult = await query(
          `SELECT sra.question_id, sra.answer_text, sra.answer_number,
                  cq.question, cq.type, cq.options, cq.order_index
           FROM survey_response_answers sra
           LEFT JOIN custom_questions cq ON sra.question_id = cq.id
           WHERE sra.response_id = $1
           ORDER BY cq.order_index ASC, sra.created_at ASC`,
          [response.id]
        );

        return {
          ...response,
          answers: answersResult.rows,
        };
      })
    );

    res.json(responsesWithAnswers);
  } catch (error) {
    console.error('Get survey responses error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/surveys/:id/responses/draft
 * Get draft response for current user
 */
router.get('/:id/responses/draft', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { id: surveyId } = req.params;
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User authentication required' });
    }

    // Check if draft response exists
    const draftResponse = await query(
      `SELECT id, survey_id, enps_score, status, saved_at, submitted_at
       FROM survey_responses
       WHERE survey_id = $1 AND user_id = $2 AND status = 'draft'
       ORDER BY saved_at DESC
       LIMIT 1`,
      [surveyId, userId]
    );

    if (draftResponse.rows.length === 0) {
      return res.status(404).json({ error: 'No draft found' });
    }

    const responseId = draftResponse.rows[0].id;

    // Get answers
    const answersResult = await query(
      `SELECT question_id, answer_text, answer_number
       FROM survey_response_answers
       WHERE response_id = $1`,
      [responseId]
    );

    res.json({
      ...draftResponse.rows[0],
      answers: answersResult.rows.map(a => ({
        questionId: a.question_id,
        answerText: a.answer_text,
        answerNumber: a.answer_number,
      })),
    });
  } catch (error) {
    console.error('Get draft response error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/surveys/:id/responses/my
 * Get current user's own response for a survey (only for non-anonymous surveys)
 */
router.get('/:id/responses/my', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { id: surveyId } = req.params;
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User authentication required' });
    }

    // Verify survey exists and belongs to organization
    const surveyCheck = await query(
      'SELECT id, organization_id, is_anonymous FROM surveys WHERE id = $1 AND organization_id = $2',
      [surveyId, req.organizationId]
    );

    if (surveyCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    const survey = surveyCheck.rows[0];

    // Only allow viewing own response for non-anonymous surveys
    if (survey.is_anonymous !== false) {
      return res.status(403).json({ error: 'Cannot view responses for anonymous surveys' });
    }

    // Get user's submitted response
    const responseResult = await query(
      `SELECT sr.id, sr.survey_id, sr.user_id, sr.enps_score, sr.is_anonymous,
              sr.submitted_at, sr.department_id, sr.team_id, sr.location_id, sr.tenure_months
       FROM survey_responses sr
       WHERE sr.survey_id = $1 AND sr.user_id = $2 AND sr.status = 'submitted'
       ORDER BY sr.submitted_at DESC
       LIMIT 1`,
      [surveyId, userId]
    );

    if (responseResult.rows.length === 0) {
      return res.status(404).json({ error: 'No response found' });
    }

    const response = responseResult.rows[0];
    const responseId = response.id;

    // Get answers
    const answersResult = await query(
      `SELECT sra.question_id, sra.answer_text, sra.answer_number,
              cq.question, cq.type, cq.options, cq.order_index, cq.section_id,
              ss.title as section_title, ss.order_index as section_order_index
       FROM survey_response_answers sra
       LEFT JOIN custom_questions cq ON sra.question_id = cq.id
       LEFT JOIN survey_sections ss ON cq.section_id = ss.id
       WHERE sra.response_id = $1
       ORDER BY COALESCE(ss.order_index, 999), COALESCE(cq.order_index, 999), sra.created_at ASC`,
      [responseId]
    );

    res.json({
      ...response,
      answers: answersResult.rows.map(a => ({
        questionId: a.question_id,
        question: a.question,
        type: a.type,
        options: a.options,
        answerText: a.answer_text,
        answerNumber: a.answer_number,
        sectionId: a.section_id,
        sectionTitle: a.section_title,
        orderIndex: a.order_index,
      })),
    });
  } catch (error) {
    console.error('Get my response error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/surveys/:id/responses/draft
 * Save draft response (can be called multiple times)
 */
router.post('/:id/responses/draft', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { id: surveyId } = req.params;
    const { enpsScore, answers, sectionEnpsScores } = req.body;
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User authentication required' });
    }

    // Verify survey exists and belongs to organization
    const surveyCheck = await query(
      'SELECT id, organization_id, is_anonymous FROM surveys WHERE id = $1 AND organization_id = $2',
      [surveyId, req.organizationId]
    );

    if (surveyCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    const survey = surveyCheck.rows[0];
    
    // For anonymous surveys, do not record user_id even in drafts
    // However, we still need user_id temporarily to link draft to user for resume functionality
    // But we'll mark it as anonymous
    const isSurveyAnonymous = survey.is_anonymous !== false;
    
    // Always get user info for demographics (department/team/location)
    // This demographic data should be recorded even for anonymous surveys
    let user: any = null;
    if (userId) {
      const userResult = await query(
        'SELECT department_id, team_id, location_id FROM users WHERE id = $1',
        [userId]
      );
      user = userResult.rows[0];
    }
    
    // Always record demographic data (department/team/location) even for anonymous surveys
    const draftDeptId = user?.department_id || null;
    const draftTeamId = user?.team_id || null;
    const draftLocationId = user?.location_id || null;

    // Check if draft already exists
    const existingDraft = await query(
      `SELECT id FROM survey_responses
       WHERE survey_id = $1 AND user_id = $2 AND status = 'draft'
       LIMIT 1`,
      [surveyId, userId]
    );

    let responseId: string;

    if (existingDraft.rows.length > 0) {
      // Update existing draft
      responseId = existingDraft.rows[0].id;
      await query(
        `UPDATE survey_responses
         SET enps_score = $1, saved_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [enpsScore, responseId]
      );

      // Delete existing answers
      await query('DELETE FROM survey_response_answers WHERE response_id = $1', [responseId]);
    } else {
      // Create new draft
      // For anonymous surveys, we still temporarily store user_id for draft linking
      // but mark is_anonymous = true. On final submission, user_id will be removed
      // However, we ALWAYS store department_id and team_id (demographic data) even for anonymous
      const responseResult = await query(
        `INSERT INTO survey_responses (
          id, survey_id, organization_id, user_id, enps_score, is_anonymous,
          department_id, team_id, location_id, status, saved_at
        )
        VALUES (uuid_generate_v4(), $1, $2, $3, $4, $5, $6, $7, $8, 'draft', CURRENT_TIMESTAMP)
        RETURNING id`,
        [
          surveyId,
          req.organizationId,
          userId, // Keep user_id for draft linking, will be removed on submit if anonymous
          enpsScore || null,
          isSurveyAnonymous, // Use survey's anonymous setting
          draftDeptId, // Always record department even for anonymous
          draftTeamId, // Always record team even for anonymous
          draftLocationId, // Always record location even for anonymous
        ]
      );
      responseId = responseResult.rows[0].id;
    }

    // Save answers
    if (answers && Array.isArray(answers)) {
      for (const answer of answers) {
        await query(
          `INSERT INTO survey_response_answers (response_id, question_id, answer_text, answer_number)
           VALUES ($1, $2, $3, $4)`,
          [responseId, answer.questionId, answer.answerText || null, answer.answerNumber || null]
        );
      }
    }

    // Save section-level eNPS scores if provided
    // Need to find the actual question_id for each section's eNPS question
    if (sectionEnpsScores && typeof sectionEnpsScores === 'object') {
      for (const [sectionId, score] of Object.entries(sectionEnpsScores)) {
        if (score !== null && score !== undefined) {
          // Find the section eNPS question ID (where order_index = -1 for this section)
          const enpsQuestionResult = await query(
            'SELECT id FROM custom_questions WHERE section_id = $1 AND order_index = -1 LIMIT 1',
            [sectionId]
          );
          
          if (enpsQuestionResult.rows.length > 0) {
            const questionId = enpsQuestionResult.rows[0].id;
            await query(
              `INSERT INTO survey_response_answers (response_id, question_id, answer_number)
               VALUES ($1, $2, $3)`,
              [responseId, questionId, score as number]
            );
          } else {
            console.warn(`Section eNPS question not found for section ${sectionId}`);
          }
        }
      }
    }

    res.json({
      id: responseId,
      surveyId,
      status: 'draft',
      message: 'Draft saved successfully',
    });
  } catch (error) {
    console.error('Save draft response error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/surveys/:id/responses
 * Submit a survey response with automatic sentiment analysis
 */
router.post('/:id/responses', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { id: surveyId } = req.params;
    const { enpsScore, answers, isAnonymous = true, departmentId, teamId, locationId, tenureMonths } = req.body;

    // Verify survey exists and belongs to organization
    const surveyCheck = await query(
      'SELECT id, organization_id, is_anonymous FROM surveys WHERE id = $1 AND organization_id = $2',
      [surveyId, req.organizationId]
    );

    if (surveyCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    const survey = surveyCheck.rows[0];
    const userId = (req as any).user?.id;
    
    // For anonymous surveys, do not record user_id, but DO record department_id and team_id
    const shouldRecordUserId = survey.is_anonymous === false;
    const finalUserId = shouldRecordUserId ? userId : null;

    // Always get user info for demographics (department/team/location)
    // This demographic data should be recorded even for anonymous surveys
    let user: any = null;
    if (userId) {
      const userResult = await query(
        'SELECT department_id, team_id, location_id FROM users WHERE id = $1',
        [userId]
      );
      user = userResult.rows[0];
    }
    
    // Priority for demographic data:
    // 1. User's current department/team/location (from users table)
    // 2. Explicitly provided departmentId/teamId/locationId from request
    // This ensures we always have demographic data even for anonymous surveys
    const finalDepartmentId = user?.department_id || departmentId || null;
    const finalTeamId = user?.team_id || teamId || null;
    const finalLocationId = user?.location_id || locationId || null;

    // Check if there's a draft to convert to submitted
    // For anonymous surveys, we still need to check by user_id during draft phase
    // but will remove it on final submission
    const existingDraft = await query(
      `SELECT id FROM survey_responses
       WHERE survey_id = $1 AND user_id = $2 AND status = 'draft'
       LIMIT 1`,
      [surveyId, userId]
    );

    let responseId: string;

    if (existingDraft.rows.length > 0) {
      // Convert draft to submitted
      responseId = existingDraft.rows[0].id;
      
      // Get existing draft to preserve department/team/location if already set
      const existingDraftData = await query(
        'SELECT department_id, team_id, location_id FROM survey_responses WHERE id = $1',
        [responseId]
      );
      const draftData = existingDraftData.rows[0];
      
      // Priority: existing draft data > user's current data > explicitly provided data
      // This ensures we preserve department/team/location even when converting anonymous drafts
      const finalDeptId = draftData?.department_id || finalDepartmentId;
      const finalTeamId = draftData?.team_id || finalTeamId;
      const finalLocationId = draftData?.location_id || finalLocationId;
      
      await query(
        `UPDATE survey_responses
         SET enps_score = $1, status = 'submitted', submitted_at = CURRENT_TIMESTAMP,
             user_id = $2, is_anonymous = $3,
             department_id = $4, team_id = $5, location_id = $6
         WHERE id = $7`,
        [
          enpsScore,
          finalUserId,
          survey.is_anonymous !== false,
          finalDeptId,
          finalTeamId,
          finalLocationId,
          responseId
        ]
      );

      // Delete existing answers
      await query('DELETE FROM survey_response_answers WHERE response_id = $1', [responseId]);
    } else {
      // Create new submitted response
      // For anonymous surveys: user_id = NULL, but department_id and team_id should still be recorded
      const responseResult = await query(
        `INSERT INTO survey_responses (
          id, survey_id, organization_id, user_id, enps_score, is_anonymous,
          department_id, team_id, location_id, status, submitted_at
        )
        VALUES (uuid_generate_v4(), $1, $2, $3, $4, $5, $6, $7, $8, 'submitted', CURRENT_TIMESTAMP)
        RETURNING id`,
        [
          surveyId,
          req.organizationId,
          finalUserId, // NULL for anonymous surveys
          enpsScore,
          survey.is_anonymous !== false,
          finalDepartmentId, // Always record department even for anonymous
          finalTeamId, // Always record team even for anonymous
          finalLocationId, // Always record location even for anonymous
        ]
      );
      responseId = responseResult.rows[0].id;
    }

    // Save answers
    if (answers && Array.isArray(answers)) {
      for (const answer of answers) {
        await query(
          `INSERT INTO survey_response_answers (response_id, question_id, answer_text, answer_number)
           VALUES ($1, $2, $3, $4)`,
          [responseId, answer.questionId, answer.answerText || null, answer.answerNumber || null]
        );
      }
    }

    // Save section-level eNPS scores if provided
    // Need to find the actual question_id for each section's eNPS question
    if (req.body.sectionEnpsScores && typeof req.body.sectionEnpsScores === 'object') {
      for (const [sectionId, score] of Object.entries(req.body.sectionEnpsScores)) {
        if (score !== null && score !== undefined) {
          // Find the section eNPS question ID (where order_index = -1 for this section)
          const enpsQuestionResult = await query(
            'SELECT id FROM custom_questions WHERE section_id = $1 AND order_index = -1 LIMIT 1',
            [sectionId]
          );
          
          if (enpsQuestionResult.rows.length > 0) {
            const questionId = enpsQuestionResult.rows[0].id;
            await query(
              `INSERT INTO survey_response_answers (response_id, question_id, answer_number)
               VALUES ($1, $2, $3)`,
              [responseId, questionId, score as number]
            );
          } else {
            console.warn(`Section eNPS question not found for section ${sectionId}`);
          }
        }
      }
    }

    // Get the created response for returning to client
    const createdResponse = await query(
      `SELECT sr.id, sr.survey_id, sr.user_id, sr.enps_score, sr.is_anonymous,
              sr.submitted_at, sr.department_id, sr.team_id, sr.location_id, sr.tenure_months
       FROM survey_responses sr
       WHERE sr.id = $1`,
      [responseId]
    );

    // Send response immediately to user
    res.status(201).json(createdResponse.rows[0]);

    // Analyze sentiment for text answers in the background (non-blocking)
    // This runs after the response is sent, so it doesn't delay the user
    if (req.organizationId) {
      // Use setImmediate to ensure response is sent first, then run sentiment analysis
      setImmediate(async () => {
        try {
          const { analyzeSurveyResponses } = await import('../lib/ai-service');
          await analyzeSurveyResponses(surveyId, req.organizationId);
        } catch (error) {
          console.error('Sentiment analysis error (non-fatal):', error);
          // Sentiment analysis failures don't affect the user's submission
        }
      });
    }
  } catch (error) {
    console.error('Submit survey response error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/surveys/upload-media
 * Upload media file (image or video) for survey cover
 */
router.post('/upload-media', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Generate URL - in production, this should be a CDN or cloud storage URL
    const fileUrl = `/uploads/survey-media/${req.file.filename}`;
    
    res.json({
      url: fileUrl,
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype,
    });
  } catch (error: any) {
    console.error('Upload media error:', error);
    if (error.message) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to upload media' });
  }
});

export default router;

