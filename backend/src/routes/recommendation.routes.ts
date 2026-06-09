import { Router } from 'express';
import { authMiddleware } from '../middleware';
import * as recommendationController from '../controllers/recommendation.controller';

export const recommendationRouter = Router();

recommendationRouter.use(authMiddleware);

recommendationRouter.get(
  '/route/:routeId',
  recommendationController.recommendationValidation.getRecommendation,
  recommendationController.getRecommendation
);

recommendationRouter.get('/personalized', recommendationController.getPersonalizedRecommendations);
