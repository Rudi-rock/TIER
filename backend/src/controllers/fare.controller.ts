import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware';
import { FareService, FareSubmission } from '../services/fare.service';
import { body, param, validationResult } from 'express-validator';

export const fareValidation = {
  submit: [
    body('routeId').isUUID().withMessage('Invalid route ID'),
    body('vehicleType').isIn(['auto', 'e-rickshaw', 'tempo']).withMessage('Invalid vehicle type'),
    body('amountInr')
      .isFloat({ min: 1, max: 500 })
      .withMessage('Fare must be between ₹1 and ₹500'),
    body('notes').optional().isString().trim(),
  ],
  getAnalytics: [
    param('routeId').isUUID().withMessage('Invalid route ID'),
  ],
};

export async function submitFare(req: AuthenticatedRequest, res: Response) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array() });
  }

  try {
    const fareData: FareSubmission = {
      routeId: req.body.routeId,
      vehicleType: req.body.vehicleType,
      amountInr: parseFloat(req.body.amountInr),
      notes: req.body.notes,
    };

    const result = await FareService.submitFare(req.user!.id, fareData);

    res.status(201).json({
      message: 'Fare submitted successfully',
      fare: result,
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

export async function getRouteAnalytics(req: AuthenticatedRequest, res: Response) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array() });
  }

  try {
    const analytics = await FareService.getRouteAnalytics(req.params.routeId);
    res.status(200).json(analytics);
  } catch (error: any) {
    res.status(error.statusCode || 500).json({ error: error.message });
  }
}

export async function getUserSubmissions(req: AuthenticatedRequest, res: Response) {
  try {
    const submissions = await FareService.getUserSubmissions(req.user!.id);
    res.status(200).json({ submissions });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
}
