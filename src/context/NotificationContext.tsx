import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform, NativeModules } from 'react-native';
import messaging from '@react-native-firebase/messaging';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  date: string;
  read: boolean;
}

interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  addNotification: (title: string, message: string) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearAll: () => void;
  activeToast: AppNotification | null;
  clearToast: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

// Lazy-load expo-notifications to avoid Metro resolution issues at startup
let Notifications: any = null;
const getNotifications = () => {
  if (!Notifications) {
    try {
      Notifications = require('expo-notifications');
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });

      // Configure Android channel for high priority
      if (require('react-native').Platform.OS === 'android') {
        Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
      }
    } catch (e) {
      console.warn('expo-notifications not available:', e);
    }
  }
  return Notifications;
};

// Handle background messages - moved to _layout.tsx

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [activeToast, setActiveToast] = useState<AppNotification | null>(null);

  // Load from storage and request permissions
  useEffect(() => {
    // Initialize notifications lazily after mount
    const timer = setTimeout(async () => {
      try {
        const notif = getNotifications();
        if (notif) {
          const { status: existingStatus } = await notif.getPermissionsAsync();
          let finalStatus = existingStatus;
          if (existingStatus !== 'granted') {
            const { status } = await notif.requestPermissionsAsync();
            finalStatus = status;
          }
          if (finalStatus !== 'granted') {
            console.log('Push notification permissions not granted');
          }
        }
        
        // Setup Firebase Messaging
        const authStatus = await messaging().requestPermission();
        const enabled =
          authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
          authStatus === messaging.AuthorizationStatus.PROVISIONAL;

        if (enabled) {
          console.log('Firebase messaging authorization status:', authStatus);
          messaging().subscribeToTopic('driveSyncNotifications')
            .then(() => console.log('Subscribed to topic driveSyncNotifications!'))
            .catch((err) => console.log('Failed to subscribe:', err));
        }

      } catch (e) {
        console.warn('Error requesting notification permissions:', e);
      }
    }, 2000);

    const loadNotifs = async () => {
      try {
        const stored = await AsyncStorage.getItem('@app_notifications');
        if (stored) {
          setNotifications(JSON.parse(stored));
        }
      } catch (e) {
        console.error('Failed to load notifications', e);
      }
    };
    loadNotifs();

    // Foreground messages listener - when app is open, FCM suppresses the OS notification,
    // so we must show it manually
    let lastForegroundTime = 0;
    const unsubscribeFCM = messaging().onMessage(async remoteMessage => {
      console.log('A new FCM message arrived!', JSON.stringify(remoteMessage));
      const now = Date.now();
      if (now - lastForegroundTime > 60000) {
        lastForegroundTime = now;
        const title = remoteMessage.notification?.title || 'Actualizacion en Drive';
        const body = remoteMessage.notification?.body || 'Se detectaron cambios en archivos de Google Drive.';
        addNotification(title, body);
      }
    });

    return () => {
      clearTimeout(timer);
      unsubscribeFCM();
    };
  }, []);

  // Save to storage on change
  useEffect(() => {
    AsyncStorage.setItem('@app_notifications', JSON.stringify(notifications)).catch(e =>
      console.error('Failed to save notifs', e)
    );
  }, [notifications]);

  const addNotification = useCallback((title: string, message: string) => {
    const newNotif: AppNotification = {
      id: Date.now().toString() + Math.floor(Math.random() * 1000).toString(),
      title,
      message,
      date: new Date().toISOString(),
      read: false,
    };
    setNotifications(prev => [newNotif, ...prev]);

    // Show internal toast if app is active (foreground)
    if (AppState.currentState === 'active') {
      setActiveToast(newNotif);
    } else {
      // ONLY trigger native system notification if app is in background/closed
      try {
        const notif = getNotifications();
        if (notif) {
          notif.scheduleNotificationAsync({
            content: {
              title,
              body: message,
              sound: true,
            },
            trigger: null,
          });
        }
      } catch (e) {
        console.warn('Could not schedule native notification:', e);
      }
    }
  }, []);

  const markAsRead = useCallback((id: string) => {
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  const clearToast = useCallback(() => {
    setActiveToast(null);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        addNotification,
        markAsRead,
        markAllAsRead,
        clearAll,
        activeToast,
        clearToast,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
