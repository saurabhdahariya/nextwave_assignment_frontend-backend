import { TaskStatus } from '@prisma/client';
import { Response } from 'express';
import { randomUUID } from 'crypto';

type Client = {
  id: string;
  response: Response;
  keepAlive: NodeJS.Timeout;
};

type TaskStatusUpdatedEvent = {
  type: 'TASK_STATUS_UPDATED';
  taskId: string;
  status: TaskStatus;
};

export class EventsBroker {
  private readonly clientsByOrganization = new Map<string, Map<string, Client>>();

  constructor(private readonly keepAliveMs = 25000) {}

  subscribe(organizationId: string, response: Response): () => void {
    const clientId = randomUUID();
    const organizationClients = this.getOrganizationClients(organizationId);
    const cleanup = () => {
      const clients = this.clientsByOrganization.get(organizationId);
      const client = clients?.get(clientId);
      if (!client) return;
      clearInterval(client.keepAlive);
      clients?.delete(clientId);
      if (clients && clients.size === 0) {
        this.clientsByOrganization.delete(organizationId);
      }
    };

    const keepAlive = setInterval(() => {
      if (response.writableEnded) {
        cleanup();
        return;
      }
      response.write(': keep-alive\n\n');
    }, this.keepAliveMs);

    keepAlive.unref?.();

    organizationClients.set(clientId, {
      id: clientId,
      response,
      keepAlive,
    });

    return cleanup;
  }

  publishTaskStatusUpdated(organizationId: string, taskId: string, status: TaskStatus): void {
    const clients = this.clientsByOrganization.get(organizationId);
    if (!clients || clients.size === 0) {
      return;
    }

    const payload: TaskStatusUpdatedEvent = {
      type: 'TASK_STATUS_UPDATED',
      taskId,
      status,
    };

    for (const [clientId, client] of clients.entries()) {
      if (client.response.writableEnded) {
        clearInterval(client.keepAlive);
        clients.delete(clientId);
        continue;
      }

      try {
        client.response.write(`data: ${JSON.stringify(payload)}\n\n`);
      } catch {
        clearInterval(client.keepAlive);
        clients.delete(clientId);
      }
    }

    if (clients.size === 0) {
      this.clientsByOrganization.delete(organizationId);
    }
  }

  getSubscriberCount(organizationId?: string): number {
    if (organizationId) {
      return this.clientsByOrganization.get(organizationId)?.size ?? 0;
    }

    let total = 0;
    for (const clients of this.clientsByOrganization.values()) {
      total += clients.size;
    }
    return total;
  }

  private getOrganizationClients(organizationId: string): Map<string, Client> {
    const existing = this.clientsByOrganization.get(organizationId);
    if (existing) {
      return existing;
    }

    const created = new Map<string, Client>();
    this.clientsByOrganization.set(organizationId, created);
    return created;
  }
}

export const eventsBroker = new EventsBroker();
