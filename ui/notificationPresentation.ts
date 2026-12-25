import type { CareerNotification } from '../game/core/career/CareerTypes';

export function filterNotifications(notifications: readonly CareerNotification[], archived: boolean): CareerNotification[] {
  return notifications.filter((notification) => notification.read === archived).reverse();
}
