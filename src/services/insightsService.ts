import type { InsightsData, InsightsResponse } from '@/types';
import { apiClient } from './apiClient';

export const insightsService = {
  async getInsights(userId: number): Promise<InsightsData> {
    const { data } = await apiClient.get<InsightsResponse>('insights/get_insights.php', {
      params: { user_id: userId },
    });
    return data.data ?? {};
  },
};
