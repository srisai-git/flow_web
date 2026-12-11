import type { InsightsData, InsightsResponse } from '@/types';
import { getLocalClientDate } from '@/utils';
import { apiClient } from './apiClient';

export const insightsService = {
  async getInsights(userId: number): Promise<InsightsData> {
    const { data } = await apiClient.get<InsightsResponse>('insights/get_insights.php', {
      params: { user_id: userId, client_date: getLocalClientDate() },
    });
    return data.data ?? {};
  },
};
