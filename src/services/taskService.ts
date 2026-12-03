import type {
  CreateTaskRequest,
  DeleteTaskRequest,
  TaskActionResponse,
  TaskBreakdownRequest,
  TaskBreakdownResponse,
  TaskItem,
  TasksResponse,
  ToggleTaskRequest,
  UpdateTaskRequest,
} from '@/types';
import { apiClient } from './apiClient';

function normalizeTask(raw: TaskItem): TaskItem {
  return {
    ...raw,
    id: Number(raw.id),
    user_id: Number(raw.user_id),
    deadline_timestamp: raw.deadline_timestamp != null ? Number(raw.deadline_timestamp) : null,
    is_completed: Boolean(
      typeof raw.is_completed === 'boolean'
        ? raw.is_completed
        : Number(raw.is_completed),
    ),
  };
}

export const taskService = {
  async getTasks(userId: number): Promise<TaskItem[]> {
    const { data } = await apiClient.get<TasksResponse>('tasks.php', {
      params: { user_id: userId },
    });
    const list = data.data ?? data.tasks ?? [];
    return list.map(normalizeTask);
  },

  async getTasksFiltered(userId: number): Promise<TaskItem[]> {
    const { data } = await apiClient.get<TasksResponse>('tasks/get_tasks.php', {
      params: { user_id: userId },
    });
    const list = data.data ?? data.tasks ?? [];
    return list.map(normalizeTask);
  },

  async createTask(payload: Omit<CreateTaskRequest, 'action'>): Promise<TaskActionResponse> {
    const { data } = await apiClient.post<TaskActionResponse>('tasks.php', {
      ...payload,
      action: 'create',
    });
    return data;
  },

  async updateTask(payload: Omit<UpdateTaskRequest, 'action'>): Promise<TaskActionResponse> {
    const { data } = await apiClient.post<TaskActionResponse>('tasks.php', {
      ...payload,
      id: payload.id ?? payload.task_id,
      task_id: payload.task_id,
      action: 'update',
    });
    return data;
  },

  async toggleTask(payload: Omit<ToggleTaskRequest, 'action'>): Promise<TaskActionResponse> {
    const { data } = await apiClient.post<TaskActionResponse>('tasks.php', {
      ...payload,
      id: payload.id ?? payload.task_id,
      task_id: payload.task_id,
      action: 'toggle',
    });
    return data;
  },

  async deleteTask(payload: Omit<DeleteTaskRequest, 'action'>): Promise<TaskActionResponse> {
    const { data } = await apiClient.post<TaskActionResponse>('tasks.php', {
      ...payload,
      id: payload.id ?? payload.task_id,
      task_id: payload.task_id,
      action: 'delete',
    });
    return data;
  },

  async breakdownTask(payload: TaskBreakdownRequest): Promise<TaskBreakdownResponse> {
    const { data } = await apiClient.post<TaskBreakdownResponse>('tasks/breakdown.php', {
      task_title: payload.task_title,
      title: payload.title ?? payload.task_title,
    });
    return {
      ...data,
      subtasks: Array.isArray(data.subtasks) ? data.subtasks : [],
    };
  },
};
