# Backend Setup Guide

## Database Setup

1. **Create `.env` file** in the root directory:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=enps_ai
DB_USER=postgres
DB_PASSWORD=your_postgres_password

# Server Configuration
PORT=3001
NODE_ENV=development

# JWT Secret
JWT_SECRET=your-secret-key-change-in-production

# OpenAI API Key (for AI insights and sentiment analysis)
OPENAI_API_KEY=your-openai-api-key

# API Configuration (for frontend)
VITE_API_BASE_URL=http://localhost:3001/api
VITE_USE_MOCK_DATA=false
```

2. **Create the database**:

```bash
npm run db:create
```

This will:
- Create the `enps_ai` database
- Run the schema SQL to create all tables
- Set up indexes and triggers

If the database already exists and you want to recreate it:
```bash
npm run db:create -- --force
```

3. **Seed Initial Data** (Optional):

   Create default organization, departments, teams, and users:

   ```bash
   npm run db:seed
   ```

   This will create:
   - Default organization: "Acme Corporation"
   - Departments: Executive, HR, Engineering, Sales, Marketing
   - Teams: HR Operations, Frontend Team, Enterprise Sales
   - Test users (see login credentials below)

## Running the Backend

### Development Mode (Frontend + Backend)

```bash
npm run dev:full
```

This runs both:
- Frontend dev server (http://localhost:5173)
- Backend API server (http://localhost:3001)

### Backend Only

```bash
npm run dev:server
```

## Database Schema

The schema includes:

- **organizations** - Multi-tenant organization data
- **users** - User accounts with roles
- **departments** - Organization departments  
- **teams** - Teams within departments
- **locations** - Office locations
- **surveys** - eNPS surveys
- **custom_questions** - Custom survey questions
- **survey_responses** - Survey response data
- **survey_response_answers** - Answers to custom questions
- **sentiment_analysis** - AI-generated sentiment analysis
- **insights** - AI-generated insights

## Health Check

Test the server:
```bash
curl http://localhost:3001/health
```

## Default Test Users

After running `npm run db:seed`, you can use these credentials:

- **Admin**: `admin@company.com` / `admin123`
- **HR**: `hr@company.com` / `hr123`
- **Manager**: `manager@company.com` / `manager123`
- **Employee**: `employee@company.com` / `employee123`

## Notes

- Uses PostgreSQL connection pooling
- All tables use UUIDs for primary keys
- Multi-tenant support via `organization_id` on all tables
- Automatic `updated_at` triggers on relevant tables

