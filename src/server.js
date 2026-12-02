import http from 'node:http';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { app } from './app.js';
import { logger } from './utils/logger.js';
import { flushAuditEvents } from './modules/audit/audit.middleware.js';

const server = http.createServer(app);
server.requestTimeout = 30000;
server.headersTimeout = 35000;

async function start() {
  await connectDatabase();
  server.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, 'College Management API started');
  });
}

async function shutdown(signal) {
  logger.info({ signal }, 'Shutdown initiated');
  server.close(async () => {
    await flushAuditEvents();
    await disconnectDatabase();
    process.exit(0);
  });

  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

start().catch((error) => {
  logger.fatal({ err: error }, 'Failed to start server');
  process.exit(1);
});
