require('dotenv/config');
const express = require('express');
const { initDatabase, checkDatabaseHealth, pool } = require('./config/database');
const registrationRoutes = require('./routes/registrationRoutes');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const HOST = '0.0.0.0';

app.use(express.json({ limit: '1mb' }));

// Health check endpoint
app.get('/api/health', async (_req, res) => {
  try {
    await checkDatabaseHealth();
    return res.status(200).json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(503).json({
      status: 'error',
      database: 'disconnected',
      error: 'Database health check failed.',
    });
  }
});

// Registration REST API routes
app.use('/api/registrations', registrationRoutes);

// 404 handler for unknown routes
app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

// Centralized error handler
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON payload.' });
  }
  console.error('Unhandled server error:', err);
  return res.status(500).json({ error: 'Internal server error.' });
});

async function startServer() {
  try {
    await initDatabase();
    const server = app.listen(PORT, HOST, () => {
      console.log(`Registration API listening on http://${HOST}:${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        try {
          await pool.end();
        } catch (closeErr) {
          console.error('Error closing MySQL pool:', closeErr);
        }
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
