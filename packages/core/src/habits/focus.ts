/** Habit units that focus time can fill, as units per minute. */
const UNITS_PER_MINUTE: Record<string, number> = {
  min: 1,
  mins: 1,
  minute: 1,
  minutes: 1,
  h: 1 / 60,
  hr: 1 / 60,
  hrs: 1 / 60,
  hour: 1 / 60,
  hours: 1 / 60
}

/** How much of a habit one minute of focus fills, or null when it isn't measured in time. */
export function habitUnitsPerMinute(unit: string | null): number | null {
  return UNITS_PER_MINUTE[unit?.trim().toLowerCase() ?? ''] ?? null
}
