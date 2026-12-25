import type { CareerNotification } from '../../game/core/career/CareerTypes';

const titles: Record<CareerNotification['type'], string> = {
  draw: 'Draw ready',
  heroMatch: 'Match result',
  missedEntry: 'Tournament entry missed',
  tournamentComplete: 'Tournament completed',
  admitted: 'Application accepted',
  waitlisted: 'Placed on waitlist',
  rejected: 'Application unsuccessful',
  fee: 'Entry fee charged',
  prize: 'Prize money awarded',
  cancelled: 'Tournament cancelled',
};

export function notificationToastTitle(notification: CareerNotification): string {
  return titles[notification.type];
}
