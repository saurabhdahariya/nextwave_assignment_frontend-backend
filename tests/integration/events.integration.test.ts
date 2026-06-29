import http from 'http';
import request from 'supertest';
import { AddressInfo } from 'net';
import { Role, TaskStatus } from '@prisma/client';
import { app, resetMockState, seedTask, seedUser, signAccessToken } from './helpers/test-app';

const parseEvents = (buffer: string) => buffer
  .split('\n\n')
  .map((chunk) => chunk.split('\n').find((line) => line.startsWith('data: ')))
  .filter(Boolean)
  .map((line) => JSON.parse((line as string).slice(6)));

const waitFor = async (predicate: () => boolean, timeoutMs = 1000): Promise<void> => {
  const startedAt = Date.now();
  while (!predicate()) {
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error('Timed out waiting for SSE event');
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

const openStream = async (port: number, token: string) => {
  const chunks: string[] = [];
  const req = http.request({
    hostname: '127.0.0.1',
    port,
    path: '/events',
    method: 'GET',
    headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
  });

  const response = await new Promise<http.IncomingMessage>((resolve, reject) => {
    req.on('response', resolve);
    req.on('error', reject);
    req.end();
  });

  response.setEncoding('utf8');
  response.on('data', (chunk) => chunks.push(chunk));

  return {
    response,
    close: () => {
      response.destroy();
      req.destroy();
    },
    getEvents: () => parseEvents(chunks.join('')),
  };
};

describe('events integration', () => {
  beforeEach(() => {
    resetMockState();
  });

  it('requires authentication for the SSE stream', async () => {
    const response = await request(app).get('/events');
    expect(response.status).toBe(401);
  });

  it('emits task status updates only within the subscriber organization', async () => {
    const managerA = seedUser({ id: 'manager-a', organizationId: 'org-a', role: Role.MANAGER });
    const managerB = seedUser({ id: 'manager-b', organizationId: 'org-b', role: Role.MANAGER });
    seedUser({ id: 'member-a', organizationId: 'org-a', role: Role.MEMBER });
    seedTask({ id: 'task-1', organizationId: 'org-a', assigneeId: 'member-a', status: TaskStatus.IN_PROGRESS });

    const server = app.listen(0);
    await new Promise<void>((resolve) => {
      if (server.listening) {
        resolve();
        return;
      }
      server.on('listening', () => resolve());
    });
    const port = (server.address() as AddressInfo).port;
    const streamA = await openStream(port, signAccessToken({ userId: managerA.id, organizationId: managerA.organizationId, role: managerA.role }));
    const streamB = await openStream(port, signAccessToken({ userId: managerB.id, organizationId: managerB.organizationId, role: managerB.role }));

    try {
      const response = await request(server)
        .patch('/tasks/task-1/status')
        .set('Authorization', `Bearer ${signAccessToken({ userId: managerA.id, organizationId: managerA.organizationId, role: managerA.role })}`)
        .send({ status: 'IN_REVIEW' });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('IN_REVIEW');

      await waitFor(() => streamA.getEvents().some((event) => event.taskId === 'task-1' && event.status === 'IN_REVIEW'));
      expect(streamB.getEvents()).toEqual([]);
    } finally {
      streamA.close();
      streamB.close();
      await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    }
  });
});
