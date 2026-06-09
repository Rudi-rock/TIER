import { query, getClient } from '../config/database';
import { PoolClient } from 'pg';

const MIGRATIONS = [
  // Create users table
  `
  CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email (email)
  )
  `,

  // Create routes table
  `
  CREATE TABLE IF NOT EXISTS routes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    origin_name VARCHAR(255) NOT NULL,
    origin_lat DECIMAL(10, 8) NOT NULL,
    origin_lon DECIMAL(11, 8) NOT NULL,
    destination_name VARCHAR(255) NOT NULL,
    destination_lat DECIMAL(10, 8) NOT NULL,
    destination_lon DECIMAL(11, 8) NOT NULL,
    distance_km DECIMAL(10, 2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
  `,

  // Create fares table
  `
  CREATE TABLE IF NOT EXISTS fares (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    route_id UUID REFERENCES routes(id) ON DELETE CASCADE,
    vehicle_type VARCHAR(50) NOT NULL CHECK (vehicle_type IN ('auto', 'e-rickshaw', 'tempo')),
    amount_inr DECIMAL(10, 2) NOT NULL CHECK (amount_inr > 0),
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_flagged BOOLEAN DEFAULT FALSE,
    flag_reason VARCHAR(255),
    user_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
  `,

  // Create fare_analytics table
  `
  CREATE TABLE IF NOT EXISTS fare_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    route_id UUID REFERENCES routes(id) ON DELETE CASCADE,
    vehicle_type VARCHAR(50),
    median_fare DECIMAL(10, 2),
    mean_fare DECIMAL(10, 2),
    std_dev DECIMAL(10, 2),
    min_fare DECIMAL(10, 2),
    max_fare DECIMAL(10, 2),
    sample_size INTEGER DEFAULT 0,
    calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(route_id, vehicle_type)
  )
  `,

  // Create audit_logs table
  `
  CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(50) NOT NULL,
    resource_type VARCHAR(50),
    resource_id UUID,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    details JSONB
  )
  `,

  // Create indices for performance
  `
  CREATE INDEX IF NOT EXISTS idx_fares_route_submitted 
  ON fares(route_id, submitted_at)
  `,

  `
  CREATE INDEX IF NOT EXISTS idx_fares_user_submitted 
  ON fares(user_id, submitted_at)
  `,

  `
  CREATE INDEX IF NOT EXISTS idx_fares_is_flagged 
  ON fares(is_flagged)
  `,

  `
  CREATE INDEX IF NOT EXISTS idx_audit_logs_user_timestamp 
  ON audit_logs(user_id, timestamp)
  `,

  `
  CREATE INDEX IF NOT EXISTS idx_audit_logs_action_timestamp 
  ON audit_logs(action, timestamp)
  `,
];

export async function runMigrations() {
  const client = await getClient();

  try {
    console.log('🔄 Running database migrations...');

    for (let i = 0; i < MIGRATIONS.length; i++) {
      const migration = MIGRATIONS[i];
      try {
        await client.query(migration);
        console.log(`✅ Migration ${i + 1}/${MIGRATIONS.length} completed`);
      } catch (error: any) {
        if (error.code === '42P07') { // Already exists error
          console.log(`⏭️  Migration ${i + 1}/${MIGRATIONS.length} skipped (already exists)`);
        } else {
          throw error;
        }
      }
    }

    console.log('✅ All migrations completed successfully');
    return true;
  } catch (error) {
    console.error('❌ Migration failed:', error);
    return false;
  } finally {
    client.release();
  }
}

// Seed data for testing
export async function seedData() {
  const client = await getClient();

  try {
    console.log('🌱 Seeding database with test data...');

    // Check if routes already exist
    const routeCheck = await client.query('SELECT COUNT(*) FROM routes');
    if (routeCheck.rows[0].count > 0) {
      console.log('⏭️  Routes already seeded, skipping...');
      return;
    }

    // Insert test routes (Varanasi area)
    const routesData = [
      {
        originName: 'Varanasi Cantt Station',
        originLat: 25.3284,
        originLon: 82.974,
        destinationName: 'Lanka (BHU)',
        destinationLat: 25.2677,
        destinationLon: 82.9995,
        distanceKm: 7.2,
      },
      {
        originName: 'Varanasi Cantt Station',
        originLat: 25.3284,
        originLon: 82.974,
        destinationName: 'Godaulia Chauraha',
        destinationLat: 25.3106,
        destinationLon: 83.0062,
        distanceKm: 3.2,
      },
      {
        originName: 'Varanasi Cantt Station',
        originLat: 25.3284,
        originLon: 82.974,
        destinationName: 'Assi Ghat Terminal',
        destinationLat: 25.2889,
        destinationLon: 83.0083,
        distanceKm: 5.8,
      },
      {
        originName: 'Varanasi Cantt Station',
        originLat: 25.3284,
        originLon: 82.974,
        destinationName: 'Sigra Area Hub',
        destinationLat: 25.3223,
        destinationLon: 82.9881,
        distanceKm: 2.1,
      },
    ];

    for (const route of routesData) {
      await client.query(
        `INSERT INTO routes 
        (origin_name, origin_lat, origin_lon, destination_name, destination_lat, destination_lon, distance_km)
        VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          route.originName,
          route.originLat,
          route.originLon,
          route.destinationName,
          route.destinationLat,
          route.destinationLon,
          route.distanceKm,
        ]
      );
    }

    console.log(`✅ Seeded ${routesData.length} routes`);
  } catch (error) {
    console.error('❌ Seed failed:', error);
  } finally {
    client.release();
  }
}

async function main() {
  const migrationsOk = await runMigrations();
  if (migrationsOk) {
    await seedData();
    console.log('✅ Database setup complete');
    process.exit(0);
  } else {
    console.error('❌ Database setup failed');
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
