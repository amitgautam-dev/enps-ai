# API Routes Documentation

## Base URL
`http://localhost:3001/api`

## Authentication

All routes except `/api/auth/login` require a Bearer token in the Authorization header:
```
Authorization: Bearer <token>
```

---

## Auth Routes

### POST /api/auth/login
Login with email and password.

**Request:**
```json
{
  "email": "admin@company.com",
  "password": "admin123"
}
```

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "email": "admin@company.com",
    "name": "Admin User",
    "role": "admin",
    "organizationId": "uuid",
    "department": "Executive",
    "team": null,
    "location": null
  },
  "token": "jwt_token_here"
}
```

### GET /api/auth/me
Get current authenticated user.

**Response:**
```json
{
  "id": "uuid",
  "email": "admin@company.com",
  "name": "Admin User",
  "role": "admin",
  "organizationId": "uuid",
  "department": "Executive",
  "team": null,
  "location": null
}
```

---

## Organization Routes

### GET /api/organization/users
Get all users in the organization.

**Response:**
```json
[
  {
    "id": "uuid",
    "email": "user@company.com",
    "name": "User Name",
    "role": "employee",
    "status": "active",
    "department_id": "uuid",
    "team_id": "uuid",
    "location_id": "uuid",
    "department_name": "Engineering",
    "team_name": "Frontend Team",
    "location_name": "San Francisco, CA",
    "is_department_manager": false,
    "is_team_manager": false,
    "created_at": "2025-01-01T00:00:00Z"
  }
]
```

### GET /api/organization/departments
Get all departments in the organization.

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "Engineering",
    "description": "Software development",
    "manager_id": "uuid",
    "manager_name": "John Doe",
    "total_users": 10,
    "created_at": "2025-01-01T00:00:00Z"
  }
]
```

### GET /api/organization/teams
Get all teams in the organization.

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "Frontend Team",
    "description": "Frontend development",
    "department_id": "uuid",
    "department_name": "Engineering",
    "manager_id": "uuid",
    "manager_name": "Jane Smith",
    "total_users": 5,
    "created_at": "2025-01-01T00:00:00Z"
  }
]
```

### GET /api/organizations/current
Get current organization details.

**Response:**
```json
{
  "id": "uuid",
  "name": "Acme Corporation",
  "logo": null,
  "primary_color": "#3b82f6",
  "created_at": "2025-01-01T00:00:00Z"
}
```

---

## Survey Routes

### GET /api/surveys
Get all surveys for the organization.

**Response:**
```json
[
  {
    "id": "uuid",
    "organization_id": "uuid",
    "title": "Q4 2025 Employee Engagement Survey",
    "description": "Quarterly survey",
    "enps_question": "How likely are you to recommend...",
    "status": "active",
    "scheduled_at": "2025-01-01T00:00:00Z",
    "recurring_frequency": "quarterly",
    "customQuestions": [
      {
        "id": "uuid",
        "question": "What can we improve?",
        "type": "text",
        "required": false,
        "options": null,
        "order_index": 0
      }
    ],
    "created_at": "2025-01-01T00:00:00Z",
    "updated_at": "2025-01-01T00:00:00Z"
  }
]
```

### GET /api/surveys/:id
Get a specific survey.

### POST /api/surveys
Create a new survey.

**Request:**
```json
{
  "title": "Q4 2025 Survey",
  "description": "Quarterly survey",
  "enpsQuestion": "How likely are you to recommend...",
  "status": "draft",
  "scheduledAt": "2025-01-01T00:00:00Z",
  "recurring": {
    "frequency": "quarterly",
    "startDate": "2025-01-01",
    "endDate": "2025-12-31"
  },
  "targetAudience": {
    "allEmployees": true
  },
  "customQuestions": [
    {
      "question": "What can we improve?",
      "type": "text",
      "required": false
    }
  ]
}
```

### PATCH /api/surveys/:id
Update a survey.

### DELETE /api/surveys/:id
Delete a survey.

### GET /api/surveys/:id/responses
Get responses for a survey.

---

## Analytics Routes

### GET /api/analytics/dashboard
Get dashboard metrics.

**Response:**
```json
{
  "currentENPS": 58,
  "previousENPS": 52,
  "trend": "up",
  "responseRate": 78,
  "totalResponses": 234,
  "activeSurveys": 2,
  "atRiskEmployees": 12,
  "departmentBreakdown": [
    {
      "department": "Engineering",
      "enps": 65,
      "responseRate": 85,
      "sentimentScore": 0.72,
      "responseCount": 85
    }
  ]
}
```

### GET /api/analytics/enps?surveyId=uuid
Get eNPS score (optionally filtered by survey).

**Response:**
```json
{
  "organizationId": "uuid",
  "surveyId": "uuid",
  "score": 58,
  "promoters": 142,
  "passives": 65,
  "detractors": 27,
  "totalResponses": 234,
  "calculatedAt": "2025-01-01T00:00:00Z"
}
```

---

## Insights Routes

### GET /api/insights
Get all insights for the organization.

**Response:**
```json
[
  {
    "id": "uuid",
    "organization_id": "uuid",
    "type": "attrition_risk",
    "title": "High Attrition Risk",
    "description": "AI models predict...",
    "severity": "high",
    "recommendations": ["Recommendation 1", "Recommendation 2"],
    "metrics": {
      "atRiskCount": 5,
      "riskPercentage": 35
    },
    "created_at": "2025-01-01T00:00:00Z"
  }
]
```

### GET /api/insights/:id
Get a specific insight.

