import express from 'express';
import authRoutes from './auth';
import tenantsRoutes from './tenants';
import ticketsRoutes from './tickets';
import statsRoutes from './stats';
import aiUsageRoutes from './ai-usage';
import surveyTemplatesRoutes from './survey-templates';

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/tenants', tenantsRoutes);
router.use('/tickets', ticketsRoutes);
router.use('/stats', statsRoutes);
router.use('/ai-usage', aiUsageRoutes);
router.use('/survey-templates', surveyTemplatesRoutes);

export default router;

