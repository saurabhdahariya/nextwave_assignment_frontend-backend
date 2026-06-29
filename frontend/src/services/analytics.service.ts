import { apiClient } from '@/lib/api-client';
import type { AnalyticsRow } from '@/types/api';

export const analyticsService = {
  getTaskAnalytics: async () => {
    const { data } = await apiClient.get<AnalyticsRow[]>('/analytics/tasks');
    return data;
  },
};
