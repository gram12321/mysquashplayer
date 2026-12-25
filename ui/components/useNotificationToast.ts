import { useEffect, useRef, useState } from 'react';

import type { Career } from '../../game/core';

export function useNotificationToast(career: Career | null) {
  const [count, setCount] = useState(0);
  const seenNotificationIds = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!career) {
      seenNotificationIds.current = null;
      return;
    }
    const currentIds = new Set(career.notifications.map((notification) => notification.id));
    if (seenNotificationIds.current === null) {
      seenNotificationIds.current = currentIds;
      return;
    }
    const added = career.notifications.filter((notification) => !seenNotificationIds.current?.has(notification.id)).length;
    seenNotificationIds.current = currentIds;
    if (added > 0) setCount(added);
  }, [career]);

  return { count, dismiss: () => setCount(0) };
}
