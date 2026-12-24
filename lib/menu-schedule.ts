export type MenuScheduleWindow = { weekday: number; startMinute: number; endMinute: number; active: boolean };

/** No active windows means always available. Weekday uses Sunday=0, matching MenuItemSchedule. */
export function isMenuItemAvailableAt(
  windows: MenuScheduleWindow[],
  at: Date,
  timeZone: string,
): boolean {
  const active = windows.filter((w) => w.active);
  if (active.length === 0) return true;
  let parts: Record<string, string>;
  try {
    parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(at).map((p) => [p.type, p.value]));
  } catch {
    throw new Error("Restaurant timezone is invalid");
  }
  const weekdays: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const weekday = weekdays[parts.weekday];
  const minute = Number(parts.hour) * 60 + Number(parts.minute);
  return active.some((w) => w.weekday === weekday && minute >= w.startMinute && minute < w.endMinute);
}
