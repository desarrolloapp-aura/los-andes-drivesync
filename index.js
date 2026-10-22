// Load Expo Router entry point FIRST to initialize Metro runtime properly
import 'expo-router/entry';

import messaging from '@react-native-firebase/messaging';

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

// Register Firebase background handler.
// This is the entry point Android runs when the app is killed.
messaging().setBackgroundMessageHandler(async (remoteMessage) => {
  console.log('[index.js] FCM background message:', remoteMessage.data);
  if (remoteMessage.data?.triggerSync) {
    // Debounce: solo 1 notificacion por minuto
    const now = Date.now();
    const lastStr = await AsyncStorage.getItem('@last_fcm_time');
    const lastTime = lastStr ? parseInt(lastStr, 10) : 0;
    
    if (now - lastTime > 60000) {
      await AsyncStorage.setItem('@last_fcm_time', now.toString());
      await Notifications.scheduleNotificationAsync({
        identifier: 'aura-sync-update',
        content: { title: 'Actualizacion en Drive', body: 'Se detectaron cambios en archivos de Google Drive.', sound: true },
        trigger: null,
      });
    }

    // Lazy-load to avoid NativeModule crashes at startup time
    const { runBackgroundSyncLogic } = require('./src/tasks/syncTask');
    await runBackgroundSyncLogic();
  }
});

