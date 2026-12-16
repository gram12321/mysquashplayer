/** Presentation formatting for values shown by the game. */
export function formatNumber(value: number, maximumFractionDigits = 0): string {
  return value.toLocaleString('de-DE', { maximumFractionDigits });
}

export function formatEuro(value: number, fractionDigits = 0): string {
  return value.toLocaleString('de-DE', {
    style: 'currency', currency: 'EUR', minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits,
  });
}

import { GAME_START_DATE } from '../game/core/career/CareerConstants';

/** Convert the game's 1-based day counter to a real Gregorian date. */
export function formatGameDate(day: number, week?: number, yearLabel = true): string {
  const [year, month, date] = GAME_START_DATE.split('-').map(Number);
  const calendarDate = new Date(Date.UTC(year, month - 1, date + day - 1));
  const label = calendarDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(yearLabel ? { year: 'numeric' } : {}) });
  return `${label}${week === undefined ? '' : ` · Week ${week}`}`;
}
