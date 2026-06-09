import { query } from '../config/database';

export class RecommendationService {
  static CONFIDENCE_THRESHOLD = 10; // Minimum samples for recommendation

  static async getRecommendation(routeId: string, vehicleType: string) {
    // Get analytics for this route and vehicle type
    const analyticsResult = await query(
      `SELECT median_fare, mean_fare, std_dev, sample_size
       FROM fare_analytics
       WHERE route_id = $1 AND vehicle_type = $2`,
      [routeId, vehicleType]
    );

    // Get route info
    const routeResult = await query(
      `SELECT origin_name, destination_name, distance_km FROM routes WHERE id = $1`,
      [routeId]
    );

    if (routeResult.rows.length === 0) {
      throw { statusCode: 404, message: 'Route not found' };
    }

    const route = routeResult.rows[0];

    if (analyticsResult.rows.length === 0) {
      return {
        routeId,
        vehicleType,
        recommendation: null,
        warning: 'No fare data available for this route and vehicle type',
        distanceKm: parseFloat(route.distance_km),
      };
    }

    const analytics = analyticsResult.rows[0];
    const medianFare = parseFloat(analytics.median_fare);
    const stdDev = parseFloat(analytics.std_dev) || 0;
    const sampleSize = analytics.sample_size;

    // Calculate confidence: capped at 1.0 when we have 30+ samples
    const confidence = Math.min(sampleSize / 30, 1.0);

    // Fair range: median ± 1 std dev (covers ~68% of data)
    const fairRangeMin = Math.max(medianFare - stdDev, 0);
    const fairRangeMax = medianFare + stdDev;

    // Overcharge threshold: 30% above median
    const overchargeThreshold = medianFare * 1.3;

    let warning = null;
    if (sampleSize < this.CONFIDENCE_THRESHOLD) {
      warning = `Low data confidence (${sampleSize} samples). Recommendations may be inaccurate.`;
    }

    return {
      routeId,
      vehicleType,
      distanceKm: parseFloat(route.distance_km),
      recommendation: {
        expectedFare: medianFare,
        fairRange: {
          min: Math.round(fairRangeMin * 100) / 100,
          max: Math.round(fairRangeMax * 100) / 100,
        },
        overchargeThreshold: Math.round(overchargeThreshold * 100) / 100,
        confidence: Math.round(confidence * 100) / 100,
        basedOnSamples: sampleSize,
      },
      warning,
    };
  }

  static async getPersonalizedRecommendations(userId: string) {
    // Get routes the user has submitted fares for
    const routesResult = await query(
      `SELECT DISTINCT f.route_id, f.vehicle_type, r.origin_name, r.destination_name
       FROM fares f
       JOIN routes r ON f.route_id = r.id
       WHERE f.user_id = $1
       ORDER BY f.submitted_at DESC
       LIMIT 10`,
      [userId]
    );

    const recommendations = [];

    for (const route of routesResult.rows) {
      const rec = await this.getRecommendation(route.route_id, route.vehicle_type);
      recommendations.push({
        ...rec,
        originName: route.origin_name,
        destinationName: route.destination_name,
      });
    }

    return recommendations;
  }
}
