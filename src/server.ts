import { app } from './app';
import { env } from './config/env';
import { prisma } from './lib/prisma';
import { closeRedis, connectRedis } from './lib/redis';

const startServer = async (): Promise<void> => {
  await prisma.$connect();

  try {
    await connectRedis();
  } catch (error) {
    console.warn('Redis connection unavailable; continuing without cache', error);
  }

  const server = app.listen(env.PORT, () => {
    console.log(`Server listening on port ${env.PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await prisma.$disconnect();
      await closeRedis();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

startServer().catch(async (error) => {
  console.error('Failed to start server', error);
  await prisma.$disconnect();
  await closeRedis();
  process.exit(1);
});
