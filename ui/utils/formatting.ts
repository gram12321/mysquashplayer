/** Presentation formatting for values shown by the game. */
export function formatNumber(value: number, maximumFractionDigits = 0): string {
  return value.toLocaleString('de-DE', { maximumFractionDigits });
}

export function formatMoney(value: number, fractionDigits = 0): string {
  return value.toLocaleString('en-US', {
    style: 'currency', currency: 'USD', minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits,
  });
}

import { GAME_START_DATE } from '../../game/core/career/CareerConstants';

/** Convert the game's 1-based day counter to a real Gregorian date. */
export function formatGameDate(day: number): string {
  const [year, month, date] = GAME_START_DATE.split('-').map(Number);
  const calendarDate = new Date(Date.UTC(year, month - 1, date + day - 1));
  return calendarDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}
