# TIER Backend - Production-Ready Fare Intelligence API

## Architecture Overview

This is a production-grade Node.js/Express backend built with TypeScript for the TIER fare intelligence platform.

### Key Features

✅ **Real data persistence** - PostgreSQL database with proper schema
✅ **Authentication** - JWT-based auth with bcrypt password hashing
✅ **Fare submissions** - Full validation and duplicate detection
✅ **Real analytics** - Statistical calculations (median, std dev) on actual data
✅ **Overcharge detection** - Automatic flagging of fares >30% above median
✅ **Recommendation engine** - Confidence-based recommendations from collected data
✅ **Audit logging** - Complete action trail for compliance
✅ **Error handling** - Comprehensive error handling and logging
✅ **Input validation** - Express-validator for all inputs
✅ **Rate limiting ready** - Architecture supports easy addition of rate limiting

## Setup

### Prerequisites

- Node.js 18+
- PostgreSQL 13+
- npm or yarn

### Installation

1. **Install dependencies**
   ```bash
   cd backend
   npm install
   ```

2. **Create `.env` file**
   ```bash
   cp .env.example .env
   ```
   
   Update with your database credentials:
   ```
   DATABASE_URL=postgresql://tier_user:tier_password@localhost:5432/tier_db
   JWT_SECRET=your_super_secret_key_here
   ```

3. **Setup database**
   ```bash
   npm run migrate
   ```

### Running Locally

**Development mode** (with hot reload):
```bash
npm run dev
```

**Production build & start**:
```bash
npm run build
npm start
```

**Type checking**:
```bash
npm run typecheck
```

## Docker Setup

Start both PostgreSQL and backend with Docker Compose:

```bash
docker-compose up
```

This will:
- Start PostgreSQL on port 5432
- Run migrations automatically
- Start backend on port 3000

## API Endpoints

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | ❌ | Create new user |
| POST | `/api/auth/login` | ❌ | Login user |
| GET | `/api/auth/me` | ✅ | Get current user |

**Register Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "fullName": "John Doe"
}
```

**Login Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "user": {
    "id": "uuid",
    "email": "user@example.com"
  },
  "accessToken": "jwt_token_here",
  "refreshToken": "refresh_token_here"
}
```

### Fares

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/fares/submit` | ✅ | Submit a new fare |
| GET | `/api/fares/route/:routeId` | ✅ | Get analytics for route |
| GET | `/api/fares/my-submissions` | ✅ | Get user's submissions |

**Submit Fare Request:**
```json
{
  "routeId": "uuid-here",
  "vehicleType": "auto",
  "amountInr": 45.50,
  "notes": "Driver was nice"
}
```

**Response:**
```json
{
  "message": "Fare submitted successfully",
  "fare": {
    "id": "uuid",
    "submittedAt": "2024-01-15T10:30:00Z",
    "isFlagged": false,
    "flagReason": null
  }
}
```

### Analytics

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/analytics/route/:routeId` | ✅ | Get route statistics |

**Response:**
```json
{
  "routeId": "uuid",
  "originName": "Varanasi Cantt",
  "destinationName": "Lanka",
  "distanceKm": 7.2,
  "vehicleBreakdown": {
    "auto": {
      "medianFare": 45.00,
      "meanFare": 47.50,
      "stdDev": 12.30,
      "minFare": 25.00,
      "maxFare": 75.00,
      "sampleSize": 42,
      "confidence": 1.0
    }
  }
}
```

### Recommendations

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/recommendations/route/:routeId?vehicleType=auto` | ✅ | Get recommendation |
| GET | `/api/recommendations/personalized` | ✅ | Get user's recs |

**Response:**
```json
{
  "routeId": "uuid",
  "vehicleType": "auto",
  "recommendation": {
    "expectedFare": 45.00,
    "fairRange": {
      "min": 32.70,
      "max": 57.30
    },
    "overchargeThreshold": 58.50,
    "confidence": 0.92,
    "basedOnSamples": 42
  },
  "warning": null
}
```

## Database Schema

### Users Table
```sql
id (UUID) - Primary key
email (VARCHAR) - Unique user identifier
password_hash (VARCHAR) - Bcrypt hash
full_name (VARCHAR) - User's name
created_at, updated_at (TIMESTAMP) - Metadata
```

### Routes Table
```sql
id (UUID) - Primary key
origin_name, destination_name (VARCHAR) - Route names
origin_lat/lon, destination_lat/lon (DECIMAL) - GPS coordinates
distance_km (DECIMAL) - Calculated distance
created_at (TIMESTAMP)
```

### Fares Table
```sql
id (UUID) - Primary key
user_id (FK) - Submitter
route_id (FK) - Route
vehicle_type (VARCHAR) - auto|e-rickshaw|tempo
amount_inr (DECIMAL) - Fare amount
is_flagged (BOOLEAN) - Overcharge flag
flag_reason (VARCHAR) - Why it was flagged
user_notes (TEXT) - User's context
submitted_at, created_at (TIMESTAMP)
```

### Fare Analytics Table
```sql
id (UUID) - Primary key
route_id (FK), vehicle_type - Unique composite key
median_fare, mean_fare, std_dev (DECIMAL) - Statistics
min_fare, max_fare (DECIMAL) - Range
sample_size (INTEGER) - Data points used
calculated_at (TIMESTAMP) - Last update
```

### Audit Logs Table
```sql
id (UUID) - Primary key
user_id (FK) - Who did it
action (VARCHAR) - What action
resource_type, resource_id - What changed
details (JSONB) - Additional context
timestamp (TIMESTAMP) - When
```

## Fare Submission Validation

1. **Route validation** - Must exist in database
2. **Vehicle type** - Must be one of: auto, e-rickshaw, tempo
3. **Fare amount** - Between ₹1 and ₹500
4. **Duplicate detection** - No duplicates same user/route/day
5. **Overcharge detection** - >30% above median flagged automatically

## Overcharge Detection Algorithm

```
IF median_fare exists for route/vehicle_type:
  overage_percentage = ((submitted_fare - median_fare) / median_fare) * 100
  
  IF overage_percentage > 30:
    is_flagged = TRUE
    flag_reason = "X% above median (₹Y)"
ELSE:
  is_flagged = FALSE (no baseline data yet)
```

## Recommendation Algorithm

```
Sample Size → Confidence Score (capped at 1.0)
- 10 samples = 0.33 confidence
- 30 samples = 1.0 confidence (100%)

Fair Range = [median - stdDev, median + stdDev]
Covers ~68% of historical data (normal distribution)

Overcharge Threshold = median * 1.3 (30% above)
Warning shown if < 10 samples
```

## Performance Optimizations

✅ **Database indices** on frequently queried columns
✅ **Connection pooling** with max 20 connections
✅ **Query timeout** warnings for slow queries (>1s)
✅ **Transaction support** for multi-step operations
✅ **Prepared statements** via pg library (SQL injection protection)

## Security Features

✅ **JWT authentication** - Token-based auth
✅ **Password hashing** - Bcrypt with salt rounds
✅ **SQL injection prevention** - Parameterized queries
✅ **CORS configuration** - Restricted to frontend origin
✅ **Input validation** - All inputs validated
✅ **Audit logging** - All actions tracked
✅ **Error messages** - Safe, non-revealing errors
✅ **Environment variables** - Secrets not in code

## Error Handling

All errors return proper HTTP status codes:

```
400 - Bad Request (validation errors)
401 - Unauthorized (missing/invalid token)
404 - Not Found (resource doesn't exist)
409 - Conflict (email already registered)
500 - Internal Server Error
```

Error response format:
```json
{
  "error": "Human readable error message",
  "details": [
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

## Monitoring

Check API health:
```bash
curl http://localhost:3000/health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

## Deployment

### Environment Variables for Production

```
DATABASE_URL=your_production_db_url
JWT_SECRET=very_long_random_string_here
NODE_ENV=production
PORT=3000
FRONTEND_URL=https://yourdomain.com
LOG_LEVEL=warn
```

### Docker Deployment

Build and push to registry:
```bash
docker build -f backend/Dockerfile -t tier-backend:latest .
docker push your-registry/tier-backend:latest
```

### Scaling Considerations

- **Database**: Add read replicas for analytics queries
- **Caching**: Redis cache for frequently accessed analytics
- **Analytics**: Move calculations to background job (Temporal, Bull queue)
- **Load balancing**: Use nginx/HAProxy for multiple backend instances
- **Monitoring**: Add Sentry, DataDog, or New Relic

## Development Workflow

1. Make changes to `src/` files
2. TypeScript auto-compiles in dev mode
3. Tests automatically reload
4. Check type safety: `npm run typecheck`
5. Commit and push to GitHub

## Next Steps

1. ✅ Backend complete
2. ⏳ Build React frontend
3. ⏳ Connect frontend to API
4. ⏳ Add more routes/cities
5. ⏳ Set up CI/CD pipeline
6. ⏳ Deploy to production

## Support

For issues, check:
- Docker logs: `docker-compose logs backend`
- Database connection: `/health` endpoint
- Type errors: `npm run typecheck`
