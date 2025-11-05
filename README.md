# eNPS AI Platform

AI-driven Multi-Tenant Employee Net Promoter Score (eNPS) Platform for measuring, tracking, and improving employee engagement.

## Features

- **Multi-Tenant Architecture**: Isolated data per organization with role-based access control
- **eNPS Surveys**: Create, schedule, and distribute employee engagement surveys
- **AI-Driven Insights**: Sentiment analysis, predictive analytics, and actionable recommendations
- **Real-time Dashboards**: Visualize eNPS trends, department breakdowns, and engagement metrics
- **Role-Based Access**: Admin, HR, Manager, and Employee roles with appropriate permissions

## Tech Stack

- **Frontend**: React 18.3.1 + TypeScript 5.8.3
- **Build Tool**: Vite 5.4.19 with SWC
- **Styling**: Tailwind CSS 3.4.17
- **UI Components**: shadcn/ui (Radix UI primitives)
- **State Management**: TanStack Query (React Query) 5.83.0
- **Forms**: React Hook Form 7.61.1 + Zod 3.25.76
- **Routing**: React Router DOM 6.30.1
- **Charts**: Recharts 2.15.0
- **Notifications**: Sonner
- **Icons**: Lucide React

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file:
   ```bash
   cp .env.example .env
   ```

4. Update `.env` with your API base URL:
   ```
   VITE_API_BASE_URL=http://localhost:3001/api
   ```

### Development

Run the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

### Build

Build for production:

```bash
npm run build
```

### Preview

Preview the production build:

```bash
npm run preview
```

## Project Structure

```
src/
├── components/
│   ├── ui/          # shadcn/ui components
│   ├── layout/      # Layout components
│   └── charts/      # Chart components
├── pages/           # Page components
├── hooks/           # Custom React hooks
├── services/        # API services
├── types/           # TypeScript types
└── lib/             # Utility functions
```

## Features Overview

### Authentication
- Login/logout functionality
- JWT token-based authentication
- Protected routes

### Dashboard
- Real-time eNPS scores
- Trend visualizations
- Response rates
- Department breakdowns

### Surveys
- Create and manage surveys
- Schedule recurring surveys
- Custom questions
- Target audience selection

### Analytics
- eNPS trend charts
- Department-wise analytics
- Response rate tracking

### AI Insights
- Sentiment analysis
- Attrition risk predictions
- Engagement recommendations
- Culture scoring

## Backend Setup

The application includes a PostgreSQL backend. See [BACKEND_SETUP.md](./BACKEND_SETUP.md) for setup instructions.

Quick setup:
1. Create `.env` file with database credentials
2. Run `npm run db:create` to create database and tables
3. Run `npm run db:seed` to seed initial data
4. Run `npm run dev:full` to start both frontend and backend

## API Integration

The application uses a REST API. See [backend/API_ROUTES.md](./backend/API_ROUTES.md) for full documentation.

Main endpoints:
- `POST /api/auth/login` - User authentication
- `GET /api/auth/me` - Get current user
- `GET /api/organizations/current` - Get organization details
- `GET /api/organization/users` - Get users
- `GET /api/organization/departments` - Get departments
- `GET /api/organization/teams` - Get teams
- `GET /api/surveys` - List surveys
- `POST /api/surveys` - Create survey
- `GET /api/analytics/dashboard` - Get dashboard metrics
- `GET /api/insights` - Get AI insights

## License

MIT
