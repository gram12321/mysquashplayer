import { Portal, Snackbar } from 'react-native-paper';
import { notificationSnackbarStyles as styles } from '../theme/styles';

interface NotificationSnackbarProps {
  count: number;
  title: string;
  onDismiss: () => void;
  onView: () => void;
}

export function NotificationSnackbar({ count, title, onDismiss, onView }: NotificationSnackbarProps) {
  return (
    <Portal>
      <Snackbar
        visible={count > 0}
        onDismiss={onDismiss}
        duration={5000}
        wrapperStyle={styles.wrapper}
        action={{ label: 'View', onPress: onView }}
      >
        {count === 1 ? title : `${title} (+${count - 1} more)`}
      </Snackbar>
    </Portal>
  );
}

