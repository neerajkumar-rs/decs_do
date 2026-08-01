export interface FocusStats {
  streak: number;
  lastActiveDate: string;
  dailyMinutes: Record<string, number>;
}

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function calculateDuolingoStreak(dailyMinutes: Record<string, number> = {}): {
  streak: number;
  todayMinutes: number;
  lastActiveDate: string;
} {
  const today = new Date();
  const todayStr = formatLocalDate(today);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = formatLocalDate(yesterday);

  const todayMinutes = dailyMinutes[todayStr] || 0;

  // Check starting point: if today has no activity yet, check yesterday
  let checkDate = new Date(today);
  if ((dailyMinutes[todayStr] || 0) === 0) {
    if ((dailyMinutes[yesterdayStr] || 0) === 0) {
      // Streak broken: missed both today and yesterday
      return { streak: 0, todayMinutes: 0, lastActiveDate: "" };
    } else {
      // Yesterday was active, start counting backward from yesterday
      checkDate = yesterday;
    }
  }

  let streak = 0;
  let lastActiveDate = "";

  while (true) {
    const dateStr = formatLocalDate(checkDate);
    const mins = dailyMinutes[dateStr] || 0;
    if (mins > 0) {
      streak += 1;
      if (!lastActiveDate) lastActiveDate = dateStr;
      // Move to previous day
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  return { streak, todayMinutes, lastActiveDate };
}
