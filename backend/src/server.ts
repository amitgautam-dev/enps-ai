import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { testConnection } from './lib/database';

// Import routes
import authRoutes from './routes/auth';
import organizationRoutes from './routes/organization';
import surveyRoutes from './routes/surveys';
import analyticsRoutes from './routes/analytics';
import insightsRoutes from './routes/insights';
import siteAdminRoutes from './routes/site-admin';
import vortexoCoachRoutes from './routes/vortexo-coach';
import performanceReviewsRoutes from './routes/performance-reviews';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Serve uploaded files
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Health check endpoint
app.get('/health', async (req, res) => {
  const dbConnected = await testConnection();
  res.json({
    status: 'ok',
    database: dbConnected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/organization', organizationRoutes);
app.use('/api/organizations', organizationRoutes); // Alias for compatibility
app.use('/api/surveys', surveyRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/insights', insightsRoutes);
app.use('/api/performance-reviews', performanceReviewsRoutes);
app.use('/api/site-admin', siteAdminRoutes);
app.use('/api', vortexoCoachRoutes);

// Test database connection on startup
testConnection().then((connected) => {
  if (connected) {
    console.log('✅ Database connection established');
  } else {
    console.warn('⚠️  Database connection failed - API will still run but database operations will fail');
  }
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔐 API Base: http://localhost:${PORT}/api`);
  console.log(`🌐 Network access: http://0.0.0.0:${PORT} (accessible via network IP)`);
});

export default app;

