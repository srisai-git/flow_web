export type SmartBreakCategory =
  | 'hydration'
  | 'meal'
  | 'walk_stretch'
  | 'stretch'
  | 'walk'
  | 'mini_meditation';

export interface SmartBreakPrompt {
  category: SmartBreakCategory;
  title: string;
  message: string;
  reason: string;
  durationSeconds: number;
  durationMinutes: number;
}

export const SMART_BREAK_MIN_MINUTES = 30;
export const SMART_BREAK_FIRST_MARK_SECONDS = 25 * 60;
export const SMART_BREAK_SECOND_MARK_SECONDS = 50 * 60;
export const SMART_BREAK_INTERVAL_SECONDS = 30 * 60;
export const SMART_MICRO_BREAK_SECONDS = 120;

export function isEligibleSmartBreakSession(totalFocusMinutes: number): boolean {
  return totalFocusMinutes >= SMART_BREAK_MIN_MINUTES;
}

export function isMealWindow(now: Date = new Date()): boolean {
  const totalMinutes = now.getHours() * 60 + now.getMinutes();
  const lunchStart = 12 * 60 + 30;
  const lunchEnd = 14 * 60;
  const dinnerStart = 20 * 60;
  const dinnerEnd = 21 * 60 + 30;
  return (
    (totalMinutes >= lunchStart && totalMinutes <= lunchEnd) ||
    (totalMinutes >= dinnerStart && totalMinutes <= dinnerEnd)
  );
}

export function nextSmartBreakMarkSeconds(
  totalFocusMinutes: number,
  elapsedFocusSeconds: number,
  lastTriggeredMarkSeconds: number,
  remainingFocusSeconds: number,
): number | null {
  if (!isEligibleSmartBreakSession(totalFocusMinutes)) return null;
  if (remainingFocusSeconds < 120) return null;

  if (
    elapsedFocusSeconds >= SMART_BREAK_FIRST_MARK_SECONDS &&
    lastTriggeredMarkSeconds < SMART_BREAK_FIRST_MARK_SECONDS
  ) {
    return SMART_BREAK_FIRST_MARK_SECONDS;
  }

  if (
    elapsedFocusSeconds >= SMART_BREAK_SECOND_MARK_SECONDS &&
    lastTriggeredMarkSeconds < SMART_BREAK_SECOND_MARK_SECONDS
  ) {
    return SMART_BREAK_SECOND_MARK_SECONDS;
  }

  if (elapsedFocusSeconds >= SMART_BREAK_SECOND_MARK_SECONDS + SMART_BREAK_INTERVAL_SECONDS) {
    const stepsBeyondFifty = Math.floor(
      (elapsedFocusSeconds - SMART_BREAK_SECOND_MARK_SECONDS) / SMART_BREAK_INTERVAL_SECONDS,
    );
    const mark = SMART_BREAK_SECOND_MARK_SECONDS + stepsBeyondFifty * SMART_BREAK_INTERVAL_SECONDS;
    if (mark > lastTriggeredMarkSeconds) {
      return mark;
    }
  }

  return null;
}

export function buildSmartBreakPrompt(
  markSeconds: number,
  cycleIndex = 0,
  now: Date = new Date(),
): SmartBreakPrompt {
  if (markSeconds <= SMART_BREAK_FIRST_MARK_SECONDS) {
    return {
      category: 'hydration',
      title: 'Hydration Break',
      message: 'Hydration Check: Drink water & rest your eyes for 20s',
      reason: 'Attention naturally dips after 25–50 mins of continuous focus.',
      durationSeconds: SMART_MICRO_BREAK_SECONDS,
      durationMinutes: 2,
    };
  }

  if (markSeconds === SMART_BREAK_SECOND_MARK_SECONDS) {
    if (isMealWindow(now)) {
      return {
        category: 'meal',
        title: 'Meal / Fuel Break',
        message: 'Meal Window: Refuel with food to avoid cognitive burnout',
        reason: 'You hit 50 minutes of deep focus during a peak meal window.',
        durationSeconds: SMART_MICRO_BREAK_SECONDS,
        durationMinutes: 2,
      };
    }

    if (cycleIndex % 2 === 0) {
      return {
        category: 'walk_stretch',
        title: 'Walk & Stretch Break',
        message: 'Saturation Alert: Stand up, stretch your shoulders, and walk for 2 minutes',
        reason: '50 minutes of sustained focus increases physical tension and mental fatigue.',
        durationSeconds: SMART_MICRO_BREAK_SECONDS,
        durationMinutes: 2,
      };
    }

    return {
      category: 'mini_meditation',
      title: '2-Min Mini Meditation',
      message: 'Mental Reset: Close your eyes and take 5 slow deep breaths',
      reason: 'Brief mindful breathing clears working-memory fatigue after 50 minutes.',
      durationSeconds: SMART_MICRO_BREAK_SECONDS,
      durationMinutes: 2,
    };
  }

  const cycleSteps = Math.max(
    0,
    Math.floor((markSeconds - SMART_BREAK_SECOND_MARK_SECONDS) / SMART_BREAK_INTERVAL_SECONDS) - 1,
  );

  switch (cycleSteps % 4) {
    case 0:
      return {
        category: 'hydration',
        title: 'Hydration Break',
        message: 'Hydration Check: Drink water & rest your eyes for 20s',
        reason: 'Ultra-long sprints require steady hydration to preserve vigilance.',
        durationSeconds: SMART_MICRO_BREAK_SECONDS,
        durationMinutes: 2,
      };
    case 1:
      return {
        category: 'stretch',
        title: 'Stretch Break',
        message: 'Posture Reset: Roll your shoulders, stretch your neck, and loosen your wrists',
        reason: 'Prolonged sitting reduces blood flow and focus endurance.',
        durationSeconds: SMART_MICRO_BREAK_SECONDS,
        durationMinutes: 2,
      };
    case 2:
      return {
        category: 'walk',
        title: 'Walk Break',
        message: 'Movement Break: Step away and take a crisp 2-minute walk',
        reason: 'Light movement restores prefrontal alertness for the next block.',
        durationSeconds: SMART_MICRO_BREAK_SECONDS,
        durationMinutes: 2,
      };
    default:
      return {
        category: 'mini_meditation',
        title: '2-Min Mini Meditation',
        message: 'Mindful Reset: Step back, close your eyes, and take 5 slow deep breaths',
        reason: 'A 2-minute mental reset prevents cognitive overload on marathon sessions.',
        durationSeconds: SMART_MICRO_BREAK_SECONDS,
        durationMinutes: 2,
      };
  }
}
