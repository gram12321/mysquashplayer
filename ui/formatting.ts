/** Presentation formatting for values shown by the game. */
export function formatNumber(value: number, maximumFractionDigits = 0): string {
  return value.toLocaleString('de-DE', { maximumFractionDigits });
}

export function formatEuro(value: number, fractionDigits = 0): string {
  return value.toLocaleString('de-DE', {
    style: 'currency', currency: 'EUR', minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits,
  });
}

/** The game uses seasons, weeks and days, not real-world calendar dates. */
export function formatGameDate(date: { season: number; week: number; dayOfWeek: number }): string {
  return `SEASON ${date.season}  ·  WEEK ${date.week}  ·  DAY ${date.dayOfWeek}`;
}
