# eNPS AI Backend

Backend server for the eNPS AI Platform using PostgreSQL and Express.

## Prerequisites

- PostgreSQL installed and running
- Node.js 18+

## Database Setup

1. **Configure Environment Variables**

   Create a `.env` file in the root directory:

   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=enps_ai
   DB_USER=postgres
   DB_PASSWORD=your_password
   PORT=3001
   JWT_SECRET=your-secret-key-change-in-production
   ```

2. **Create Database**

   Run the database creation script:

   ```bash
   npm run db:create
   ```

   This will:
   - Create the `enps_ai` database (if it doesn't exist)
   - Run the schema SQL to create all tables
   - Set up indexes and triggers

   If the database already exists, use the `--force` flag to drop and recreate:

   ```bash
   npm run db:create -- --force
   ```

## Running the Server

1. **Development Mode (Frontend + Backend)**

   ```bash
   npm run dev:full
   ```

   This runs both the Vite dev server and Express backend concurrently.

2. **Backend Only**

   ```bash
   npm run dev:server
   ```

3. **Frontend Only**

   ```bash
   npm run dev
   ```

## Database Schema

The database includes the following main tables:

- **organizations** - Multi-tenant organization data
- **users** - User accounts with roles (admin, hr, manager, employee)
- **departments** - Organization departments
- **teams** - Teams within departments
- **locations** - Office locations
- **surveys** - eNPS surveys
- **custom_questions** - Custom questions for surveys
- **survey_responses** - Survey response data
- **survey_response_answers** - Answers to custom questions
- **sentiment_analysis** - AI-generated sentiment analysis
- **insights** - AI-generated insights and recommendations

All tables include:
- Multi-tenant support via `organization_id`
- Timestamps (`created_at`, `updated_at`)
- Proper foreign key relationships
- Indexes for performance

## API Endpoints

The server is set up at `http://localhost:3001`. API routes will be added under `/api/*`.

### Health Check

```
GET /health
```

Returns server and database connection status.

## Development Notes

- Database connection uses connection pooling via `pg.Pool`
- All timestamps use `TIMESTAMP WITH TIME ZONE`
- UUIDs are used for all primary keys
- Database triggers automatically update `updated_at` columns

