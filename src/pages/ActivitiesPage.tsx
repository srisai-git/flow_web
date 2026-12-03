import { useLocation, useNavigate } from 'react-router-dom';
import { SegmentedControl } from '@/components';
import { ROUTES } from '@/routes/paths';
import { HabitsSection } from './activities/HabitsSection';
import { TasksSection } from './activities/TasksSection';

type ActivityTab = 'tasks' | 'habits';

export function ActivitiesPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const activeTab: ActivityTab = pathname.startsWith(ROUTES.HABITS) ? 'habits' : 'tasks';

  const handleTabChange = (next: ActivityTab) => {
    navigate(next === 'habits' ? ROUTES.HABITS : ROUTES.TASKS);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted">
            Organize deep work tasks with AI breakdown and track daily habit streaks.
          </p>
        </div>

        <SegmentedControl
          value={activeTab}
          onChange={handleTabChange}
          options={[
            { value: 'tasks', label: 'Tasks Manager' },
            { value: 'habits', label: 'Habits Tracker' },
          ]}
        />
      </div>

      {activeTab === 'habits' ? <HabitsSection /> : <TasksSection />}
    </div>
  );
}
