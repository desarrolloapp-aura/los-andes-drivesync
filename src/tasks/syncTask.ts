import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

if (require('react-native').Platform.OS === 'android') {
  Notifications.setNotificationChannelAsync('default', {
    name: 'default',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#FF231F7C',
  });
}

export const BACKGROUND_SYNC_TASK = 'BACKGROUND_SYNC_TASK';

const getStateString = async (folderId: string, isShared: boolean, token: string, ignoredPaths: string[], currentPath: string): Promise<string> => {
  const query = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
  let url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,mimeType,modifiedTime)&_t=${Date.now()}`;
  if (isShared) url += '&includeItemsFromAllDrives=true&supportsAllDrives=true';
  try {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, 'Cache-Control': 'no-cache' } });
    if (!res.ok) return 'API_ERROR';
    const data = await res.json();
    let stateString = '';
    for (const item of (data.files || [])) {
      const itemPath = currentPath ? `${currentPath}/${item.name}` : item.name;
      if (ignoredPaths.some((ign: string) => itemPath === ign || itemPath.startsWith(ign + '/'))) continue;
      if (item.mimeType === 'application/vnd.google-apps.folder') {
        const sub = await getStateString(item.id, isShared, token, ignoredPaths, itemPath);
        if (sub === 'API_ERROR') return 'API_ERROR';
        stateString += sub;
      } else {
        stateString += `${item.id}:${item.modifiedTime}|`;
      }
    }
    return stateString;
  } catch (e) {
    return 'API_ERROR';
  }
};

// Removed local showNotification since index.js now handles instant FCM notifications.

export const updateBaselineState = async () => {
  try {
    let token: string | null = null;
    const stored = await AsyncStorage.getItem('@auth_token');
    if (stored) { try { const p = JSON.parse(stored); token = p.accessToken || stored; } catch { token = stored; } }
    if (!token) return;

    const foldersStr = await AsyncStorage.getItem('@sync_folders');
    if (!foldersStr) return;
    const folders = JSON.parse(foldersStr);

    const storedIgnored = await AsyncStorage.getItem('@ignored_paths');
    const ignoredPaths = storedIgnored ? JSON.parse(storedIgnored) : [];

    let currentState = '';
    for (const folder of folders) {
      const s = await getStateString(folder.id, folder.source === 'shared_drive', token, ignoredPaths, folder.relativePath || folder.name);
      if (s === 'API_ERROR') return;
      currentState += s;
    }

    await AsyncStorage.setItem('@last_remote_state', currentState);
    console.log('[BG] Baseline updated manually.');
  } catch (e) {
    console.log('[BG] Error updating baseline:', e);
  }
};

export const runBackgroundSyncLogic = async () => {
  try {
    console.log('[BG] Background sync triggered.');
    let token: string | null = null;
    try {
      // Must configure GoogleSignin before using it in headless/background context
      GoogleSignin.configure({
        webClientId: '1018432977109-2alvtrvllbtr8j708caq5il4fln50ccf.apps.googleusercontent.com',
        scopes: ['profile', 'email', 'https://www.googleapis.com/auth/drive.readonly'],
      });
      const tokens = await GoogleSignin.getTokens();
      token = tokens?.accessToken || null;
    } catch {
      try {
        const silent = await GoogleSignin.signInSilently();
        if ((silent as any).type === 'success') {
          const tokens = await GoogleSignin.getTokens();
          token = tokens?.accessToken || null;
        }
      } catch { }
    }
    if (!token) {
      const stored = await AsyncStorage.getItem('@auth_token');
      if (stored) { try { const p = JSON.parse(stored); token = p.accessToken || stored; } catch { token = stored; } }
    }
    if (!token) { console.log('[BG] No token.'); return BackgroundFetch.BackgroundFetchResult.NoData; }

    const foldersStr = await AsyncStorage.getItem('@sync_folders');
    if (!foldersStr) return BackgroundFetch.BackgroundFetchResult.NoData;
    const folders = JSON.parse(foldersStr);
    if (!folders.length) return BackgroundFetch.BackgroundFetchResult.NoData;

    const storedIgnored = await AsyncStorage.getItem('@ignored_paths');
    const ignoredPaths = storedIgnored ? JSON.parse(storedIgnored) : [];

    let currentState = '';
    for (const folder of folders) {
      const s = await getStateString(folder.id, folder.source === 'shared_drive', token, ignoredPaths, folder.relativePath || folder.name);
      if (s === 'API_ERROR') { return BackgroundFetch.BackgroundFetchResult.NewData; }
      currentState += s;
    }

    const lastState = await AsyncStorage.getItem('@last_remote_state') || '';
    console.log('[BG] current length:', currentState.length, 'last length:', lastState.length);

    const notifiedLock = await AsyncStorage.getItem('@notificacion_enviada');

    if (!lastState) {
      await AsyncStorage.setItem('@last_remote_state', currentState);
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }

    if (currentState !== lastState) {
      console.log('[BG] Changes detected in background loop.');
      await AsyncStorage.setItem('@last_remote_state', currentState);
      return BackgroundFetch.BackgroundFetchResult.NewData;
    }

    return BackgroundFetch.BackgroundFetchResult.NoData;
  } catch (e) {
    console.error('[BG] Error:', e);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
};

TaskManager.defineTask(BACKGROUND_SYNC_TASK, runBackgroundSyncLogic);

export async function registerBackgroundFetchAsync() {
  try {
    return await BackgroundFetch.registerTaskAsync(BACKGROUND_SYNC_TASK, {
      minimumInterval: 15 * 60, stopOnTerminate: false, startOnBoot: true,
    });
  } catch (err) { console.log('Task Register failed:', err); }
}

export async function unregisterBackgroundFetchAsync() {
  try {
    return await BackgroundFetch.unregisterTaskAsync(BACKGROUND_SYNC_TASK);
  } catch (err) { console.log('Task Unregister failed:', err); }
}