import { Router } from 'express';
import { authMiddleware } from '../middleware';
import * as fareController from '../controllers/fare.controller';

export const fareRouter = Router();

fareRouter.use(authMiddleware);

fareRouter.post('/submit', fareController.fareValidation.submit, fareController.submitFare);

fareRouter.get('/route/:routeId', fareController.fareValidation.getAnalytics, fareController.getRouteAnalytics);

fareRouter.get('/my-submissions', fareController.getUserSubmissions);
