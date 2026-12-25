import { useEffect, useRef, useState } from 'react';

import type { Career } from '../../game/core';
import { notificationToastTitle } from './notificationToastTitle';

export function useNotificationToast(career: Career | null) {
  const [toast, setToast] = useState({ count: 0, title: '' });
  const seenNotificationIds = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!career) {
      seenNotificationIds.current = null;
      setToast({ count: 0, title: '' });
      return;
    }
    const currentIds = new Set(career.notifications.map((notification) => notification.id));
    if (seenNotificationIds.current === null) {
      seenNotificationIds.current = currentIds;
      return;
    }
    const added = career.notifications.filter((notification) => !seenNotificationIds.current?.has(notification.id));
    seenNotificationIds.current = currentIds;
    if (added.length > 0) setToast({ count: added.length, title: notificationToastTitle(added[added.length - 1]) });
  }, [career]);

  return { ...toast, dismiss: () => setToast({ count: 0, title: '' }) };
}
