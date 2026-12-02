import app from './app';
import { pool } from './config/db';
import { env } from './config/env';
import { initDb } from './config/init-db';

const start = async (): Promise<void> => {
  await initDb(); // creates tables if they do not exist yet
  const server = app.listen(env.PORT, () => {
    console.log(`EventHive API listening on port ${env.PORT}`);
  });

  const shutdown = (): void => {
    server.close(() => {
      pool.end().finally(() => process.exit(0));
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
