import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware';
import { RecommendationService } from '../services/recommendation.service';
import { param, query, validationResult } from 'express-validator';

export const recommendationValidation = {
  getRecommendation: [
    param('routeId').isUUID().withMessage('Invalid route ID'),
    query('vehicleType').isIn(['auto', 'e-rickshaw', 'tempo']).withMessage('Invalid vehicle type'),
  ],
};

export async function getRecommendation(req: AuthenticatedRequest, res: Response) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array() });
  }

  try {
    const recommendation = await RecommendationService.getRecommendation(
      req.params.routeId,
      req.query.vehicleType as string
    );

    res.status(200).json(recommendation);
  } catch (error: any) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

export async function getPersonalizedRecommendations(req: AuthenticatedRequest, res: Response) {
  try {
    const recommendations = await RecommendationService.getPersonalizedRecommendations(
      req.user!.id
    );

    res.status(200).json({ recommendations });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}
