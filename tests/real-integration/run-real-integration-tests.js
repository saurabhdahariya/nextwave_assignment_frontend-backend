const { spawnSync } = require('node:child_process');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '..', '..');
const testDatabaseName = 'task_tracker_real_integration';
const npxCommand = process.platform === 'win32' ? 'npx.cmd' : 'npx';

const baseEnv = {
  ...process.env,
  NODE_ENV: 'test',
  PORT: '3002',
  DATABASE_URL: `postgresql://postgres:postgres@127.0.0.1:5432/${testDatabaseName}?schema=public`,
  JWT_ACCESS_SECRET: 'real-integration-access-secret-12345678901234567890',
  JWT_REFRESH_SECRET: 'real-integration-refresh-secret-1234567890123456789',
  JWT_ISSUER: 'team-task-tracker-api',
  JWT_AUDIENCE: 'team-task-tracker-clients',
  ACCESS_TOKEN_TTL_MINUTES: '15',
  REFRESH_TOKEN_TTL_DAYS: '7',
  REDIS_URL: 'redis://127.0.0.1:6379/1',
  REDIS_CACHE_TTL_SECONDS: '90',
  SWAGGER_BASE_URL: 'http://localhost:3000',
  CORS_ORIGIN: 'http://localhost:3001,http://localhost:3000',
  REQUEST_BODY_LIMIT: '100kb',
};

const run = (command, args, options = {}) => {
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    stdio: 'inherit',
    shell: false,
    ...options,
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
};

const isReady = (command, args) => spawnSync(command, args, { cwd: repoRoot, stdio: 'ignore', shell: false }).status === 0;

const waitForService = (label, command, args, timeoutMs = 60_000) => {
  const startedAt = Date.now();
  while (!isReady(command, args)) {
    if (Date.now() - startedAt > timeoutMs) {
      console.error(`${label} did not become ready in time`);
      process.exit(1);
    }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
  }
};

run('docker', ['compose', 'up', '-d', 'postgres', 'redis']);
waitForService('Postgres', 'docker', ['compose', 'exec', '-T', 'postgres', 'pg_isready', '-U', 'postgres', '-d', 'postgres']);
waitForService('Redis', 'docker', ['compose', 'exec', '-T', 'redis', 'redis-cli', 'ping']);

run('docker', ['compose', 'exec', '-T', 'postgres', 'psql', '-U', 'postgres', '-d', 'postgres', '-c', `DROP DATABASE IF EXISTS "${testDatabaseName}";`]);
run('docker', ['compose', 'exec', '-T', 'postgres', 'psql', '-U', 'postgres', '-d', 'postgres', '-c', `CREATE DATABASE "${testDatabaseName}";`]);
run('docker', ['compose', 'exec', '-T', 'redis', 'redis-cli', '-n', '1', 'FLUSHDB']);
run(npxCommand, ['prisma', 'migrate', 'deploy'], { env: baseEnv });
run(npxCommand, ['jest', '--runInBand', '--config', 'jest.real-integration.config.ts'], { env: baseEnv });
