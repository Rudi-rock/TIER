import express from 'express';
import cors from 'cors';
import { config } from './config/env';
import { checkConnection } from './config/database';
import { corsMiddleware, errorHandler, validationErrorHandler } from './middleware';
import { authRouter } from './routes/auth.routes';
import { fareRouter } from './routes/fare.routes';
import { recommendationRouter } from './routes/recommendation.routes';

const app = express();

// Middleware
app.use(express.json());
app.use(corsMiddleware);

// Health check endpoint
app.get('/health', async (req, res) => {
  const isConnected = await checkConnection();
  res.status(isConnected ? 200 : 503).json({
    status: isConnected ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/fares', fareRouter);
app.use('/api/recommendations', recommendationRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handling
app.use(validationErrorHandler);
app.use(errorHandler);

// Start server
const PORT = config.PORT;

async function startServer() {
  try {
    const isConnected = await checkConnection();
    if (!isConnected) {
      console.error('❌ Failed to connect to database. Exiting.');
      process.exit(1);
    }

    app.listen(PORT, () => {
      console.log(`✅ TIER Backend running on http://localhost:${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

export default app;

// Start if this is the main module
if (require.main === module) {
  startServer();
}
