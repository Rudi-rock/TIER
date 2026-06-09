import dotenv from 'dotenv';

dotenv.config();

export const config = {
  // Server
  PORT: parseInt(process.env.PORT || '3000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',

  // Database
  DATABASE_URL: process.env.DATABASE_URL || '',
  DATABASE_HOST: process.env.DATABASE_HOST || 'localhost',
  DATABASE_PORT: parseInt(process.env.DATABASE_PORT || '5432', 10),
  DATABASE_NAME: process.env.DATABASE_NAME || 'tier_db',
  DATABASE_USER: process.env.DATABASE_USER || 'tier_user',
  DATABASE_PASSWORD: process.env.DATABASE_PASSWORD || '',

  // JWT
  JWT_SECRET: process.env.JWT_SECRET || 'change_me_in_production',
  JWT_EXPIRY: process.env.JWT_EXPIRY || '7d',
  JWT_REFRESH_EXPIRY: process.env.JWT_REFRESH_EXPIRY || '30d',

  // CORS
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',

  // Logging
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
};

// Validation on startup
if (!config.DATABASE_URL && (!config.DATABASE_HOST || !config.DATABASE_USER || !config.DATABASE_PASSWORD)) {
  throw new Error('Database configuration is missing. Set DATABASE_URL or provide DATABASE_HOST, DATABASE_USER, DATABASE_PASSWORD');
}

if (!config.JWT_SECRET || config.JWT_SECRET === 'change_me_in_production') {
  console.warn('⚠️  JWT_SECRET is not configured. This is insecure for production.');
}
