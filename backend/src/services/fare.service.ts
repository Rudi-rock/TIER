import { query, transaction, getClient } from '../config/database';
import { PoolClient } from 'pg';

export interface FareSubmission {
  routeId: string;
  vehicleType: 'auto' | 'e-rickshaw' | 'tempo';
  amountInr: number;
  notes?: string;
}

export class FareService {
  static async submitFare(userId: string, fareData: FareSubmission) {
    // Validate route exists
    const routeCheck = await query('SELECT id FROM routes WHERE id = $1', [fareData.routeId]);
    if (routeCheck.rows.length === 0) {
      throw { statusCode: 404, message: 'Route not found' };
    }

    // Validate fare amount (realistic ranges)
    if (fareData.amountInr <= 0 || fareData.amountInr > 500) {
      throw { statusCode: 400, message: 'Fare must be between ₹1 and ₹500' };
    }

    // Validate vehicle type
    const validVehicles = ['auto', 'e-rickshaw', 'tempo'];
    if (!validVehicles.includes(fareData.vehicleType)) {
      throw { statusCode: 400, message: 'Invalid vehicle type' };
    }

    // Check for duplicate submissions (same user, same route, same day)
    const today = new Date().toISOString().split('T')[0];
    const duplicateCheck = await query(
      `SELECT id FROM fares 
       WHERE user_id = $1 AND route_id = $2 AND vehicle_type = $3 AND DATE(submitted_at) = $4`,
      [userId, fareData.routeId, fareData.vehicleType, today]
    );

    if (duplicateCheck.rows.length > 0) {
      throw { statusCode: 400, message: 'You already submitted a fare for this route today' };
    }

    // Get median fare for overcharge detection
    const medianResult = await query(
      `SELECT median_fare FROM fare_analytics 
       WHERE route_id = $1 AND vehicle_type = $2`,
      [fareData.routeId, fareData.vehicleType]
    );

    let isFlagged = false;
    let flagReason = null;

    if (medianResult.rows.length > 0) {
      const medianFare = medianResult.rows[0].median_fare;
      const percentageAboveMedian = ((fareData.amountInr - medianFare) / medianFare) * 100;

      // Flag if 30% above median
      if (percentageAboveMedian > 30) {
        isFlagged = true;
        flagReason = `${percentageAboveMedian.toFixed(1)}% above median (₹${medianFare})`;
      }
    }

    // Insert fare submission
    const result = await query(
      `INSERT INTO fares (user_id, route_id, vehicle_type, amount_inr, is_flagged, flag_reason, user_notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, created_at, is_flagged, flag_reason`,
      [userId, fareData.routeId, fareData.vehicleType, fareData.amountInr, isFlagged, flagReason, fareData.notes]
    );

    // Log action for audit
    await query(
      `INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, 'FARE_SUBMITTED', 'fare', result.rows[0].id, JSON.stringify(fareData)]
    );

    return {
      id: result.rows[0].id,
      submittedAt: result.rows[0].created_at,
      isFlagged: result.rows[0].is_flagged,
      flagReason: result.rows[0].flag_reason,
    };
  }

  static async getRouteAnalytics(routeId: string) {
    // Get route details
    const routeResult = await query('SELECT * FROM routes WHERE id = $1', [routeId]);
    if (routeResult.rows.length === 0) {
      throw { statusCode: 404, message: 'Route not found' };
    }

    const route = routeResult.rows[0];

    // Get analytics for each vehicle type
    const analyticsResult = await query(
      `SELECT vehicle_type, median_fare, mean_fare, std_dev, min_fare, max_fare, sample_size
       FROM fare_analytics
       WHERE route_id = $1`,
      [routeId]
    );

    const vehicleBreakdown: any = {};

    analyticsResult.rows.forEach((row) => {
      vehicleBreakdown[row.vehicle_type] = {
        medianFare: parseFloat(row.median_fare),
        meanFare: parseFloat(row.mean_fare),
        stdDev: parseFloat(row.std_dev),
        minFare: parseFloat(row.min_fare),
        maxFare: parseFloat(row.max_fare),
        sampleSize: row.sample_size,
        confidence: Math.min(row.sample_size / 30, 1.0), // 30 samples = 100% confidence
      };
    });

    return {
      routeId,
      originName: route.origin_name,
      destinationName: route.destination_name,
      distanceKm: parseFloat(route.distance_km),
      vehicleBreakdown,
    };
  }

  static async getUserSubmissions(userId: string) {
    const result = await query(
      `SELECT f.id, f.route_id, r.origin_name, r.destination_name, 
              f.vehicle_type, f.amount_inr, f.submitted_at, f.is_flagged, f.flag_reason
       FROM fares f
       JOIN routes r ON f.route_id = r.id
       WHERE f.user_id = $1
       ORDER BY f.submitted_at DESC
       LIMIT 100`,
      [userId]
    );

    return result.rows.map((row) => ({
      id: row.id,
      routeId: row.route_id,
      originName: row.origin_name,
      destinationName: row.destination_name,
      vehicleType: row.vehicle_type,
      amountInr: parseFloat(row.amount_inr),
      submittedAt: row.submitted_at,
      isFlagged: row.is_flagged,
      flagReason: row.flag_reason,
    }));
  }

  static async recalculateAnalytics() {
    return transaction(async (client: PoolClient) => {
      // Get all routes
      const routesResult = await client.query('SELECT id FROM routes');

      for (const route of routesResult.rows) {
        const routeId = route.id;

        // Calculate analytics for each vehicle type
        const vehicleTypes = ['auto', 'e-rickshaw', 'tempo'];

        for (const vehicleType of vehicleTypes) {
          const faresResult = await client.query(
            `SELECT amount_inr FROM fares 
             WHERE route_id = $1 AND vehicle_type = $2 AND is_flagged = false`,
            [routeId, vehicleType]
          );

          if (faresResult.rows.length === 0) continue;

          const fares = faresResult.rows.map((r) => parseFloat(r.amount_inr));
          fares.sort((a, b) => a - b);

          // Calculate statistics
          const median = fares.length % 2 === 0
            ? (fares[fares.length / 2 - 1] + fares[fares.length / 2]) / 2
            : fares[Math.floor(fares.length / 2)];

          const mean = fares.reduce((a, b) => a + b, 0) / fares.length;
          const variance = fares.reduce((sum, fare) => sum + Math.pow(fare - mean, 2), 0) / fares.length;
          const stdDev = Math.sqrt(variance);
          const minFare = Math.min(...fares);
          const maxFare = Math.max(...fares);

          // Upsert analytics
          await client.query(
            `INSERT INTO fare_analytics (route_id, vehicle_type, median_fare, mean_fare, std_dev, min_fare, max_fare, sample_size)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             ON CONFLICT (route_id, vehicle_type) DO UPDATE SET
               median_fare = EXCLUDED.median_fare,
               mean_fare = EXCLUDED.mean_fare,
               std_dev = EXCLUDED.std_dev,
               min_fare = EXCLUDED.min_fare,
               max_fare = EXCLUDED.max_fare,
               sample_size = EXCLUDED.sample_size,
               calculated_at = CURRENT_TIMESTAMP`,
            [routeId, vehicleType, median, mean, stdDev, minFare, maxFare, fares.length]
          );
        }
      }

      return { success: true };
    });
  }
}
