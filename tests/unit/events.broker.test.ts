import { TaskStatus } from '@prisma/client';
import { EventsBroker } from '../../src/modules/events/events.broker';

describe('EventsBroker', () => {
  it('publishes task status updates only to subscribers in the same organization', () => {
    const broker = new EventsBroker(1000);
    const orgAResponse = { write: jest.fn(), writableEnded: false } as any;
    const orgBResponse = { write: jest.fn(), writableEnded: false } as any;

    const cleanupA = broker.subscribe('org-a', orgAResponse);
    const cleanupB = broker.subscribe('org-b', orgBResponse);

    broker.publishTaskStatusUpdated('org-a', 'task-1', TaskStatus.IN_REVIEW);

    expect(orgAResponse.write).toHaveBeenCalledWith(
      `data: ${JSON.stringify({ type: 'TASK_STATUS_UPDATED', taskId: 'task-1', status: 'IN_REVIEW' })}\n\n`,
    );
    expect(orgBResponse.write).not.toHaveBeenCalled();
    expect(broker.getSubscriberCount('org-a')).toBe(1);
    expect(broker.getSubscriberCount('org-b')).toBe(1);

    cleanupA();
    cleanupB();
    expect(broker.getSubscriberCount()).toBe(0);
  });
});
