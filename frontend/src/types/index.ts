export interface User {
  id: string;
  email: string;
}

export interface Route {
  id: string;
  originName: string;
  originLat: number;
  originLon: number;
  destinationName: string;
  destinationLat: number;
  destinationLon: number;
  distanceKm: number;
}

export interface FareSubmission {
  id: string;
  routeId: string;
  originName: string;
  destinationName: string;
  vehicleType: 'auto' | 'e-rickshaw' | 'tempo';
  amountInr: number;
  submittedAt: string;
  isFlagged: boolean;
  flagReason: string | null;
}

export interface VehicleAnalytics {
  medianFare: number;
  meanFare: number;
  stdDev: number;
  minFare: number;
  maxFare: number;
  sampleSize: number;
  confidence: number;
}

export interface RouteAnalytics {
  routeId: string;
  originName: string;
  destinationName: string;
  distanceKm: number;
  vehicleBreakdown: {
    [key: string]: VehicleAnalytics;
  };
}

export interface FairRange {
  min: number;
  max: number;
}

export interface Recommendation {
  routeId: string;
  vehicleType: string;
  distanceKm: number;
  originName?: string;
  destinationName?: string;
  recommendation: {
    expectedFare: number;
    fairRange: FairRange;
    overchargeThreshold: number;
    confidence: number;
    basedOnSamples: number;
  } | null;
  warning: string | null;
}

export interface AuthResponse {
  message: string;
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface FareResponse {
  message: string;
  fare: {
    id: string;
    submittedAt: string;
    isFlagged: boolean;
    flagReason: string | null;
  };
}
