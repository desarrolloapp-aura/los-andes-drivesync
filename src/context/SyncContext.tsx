import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Platform, AppState, AppStateStatus } from 'react-native';
import * as Battery from 'expo-battery';
import * as Network from 'expo-network';
import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import messaging from '@react-native-firebase/messaging';
import { useNotifications } from './NotificationContext';
import { registerBackgroundFetchAsync, unregisterBackgroundFetchAsync } from '../tasks/syncTask';

// Define the file structure type
export interface LocalFile {
  name: string;
  path: string; // Relative to DriveSync root
  fullPath: string; // FileSystem uri
  size: number;
  isDirectory: boolean;
  type: 'pdf' | 'image' | 'doc' | 'video' | 'txt' | 'folder' | 'unknown';
  syncedAt?: string;
}

export interface SyncFolder {
  id: string;
  name: string;
  source: string;
  meta?: string;
  selected?: boolean;
  mimeType?: string;
  relativePath?: string;
}

export interface SyncQueueItem {
  id: string;
  name: string;
  mimeType: string;
  size: string;
  targetPath: string;
  modifiedTime?: string;
  isGoogleNative?: boolean;
  googleExportMime?: string;
}

export interface SyncResult {
  newFiles: string[];
  updatedFiles: string[];
  deletedFiles: string[];
  skippedFiles: number;
}

interface SyncContextType {
  isConnected: boolean;
  batteryLevel: number; // 0 to 1
  isCharging: boolean;
  isSyncing: boolean;
  isDeleting: boolean;
  isPaused: boolean;
  syncProgress: number; // 0 to 100
  currentSyncFile: string;
  localFiles: LocalFile[];
  selectedDriveFolders: SyncFolder[];
  syncQueue: SyncQueueItem[]; // Exposed queue for progress screen
  setSyncFolders: (folders: SyncFolder[]) => Promise<void>;
  syncError: string | null;
  startSync: (overrideFolders?: SyncFolder[], isResuming?: boolean) => Promise<void>;
  togglePause: () => void;
  deleteLocalFile: (relativeFilePath: string) => Promise<void>;
  removeFolder: (folderId: string) => Promise<void>;
  clearSync: () => Promise<void>;
  refreshLocalFiles: () => Promise<void>;
  simulateLowBattery: (enable: boolean) => void;
  simulateNoInternet: (enable: boolean) => void;
  backgroundSync: boolean;
  setBackgroundSync: (value: boolean) => void;
  onlyWifi: boolean;
  setOnlyWifi: (value: boolean) => void;
  getDriveSyncRoot: () => string;
  lastSyncResult: SyncResult | null;
  lastSyncTime: number | null;
  clearSyncResult: () => void;
  ignoredPaths: string[];
  ignorePath: (path: string) => Promise<void>;
  unignorePath: (path: string) => Promise<void>;
}

const SyncContext = createContext<SyncContextType | undefined>(undefined);

export const SyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isConnected, setIsConnected] = useState<boolean>(true);
  const [batteryLevel, setBatteryLevel] = useState<number>(1.0);
  const [isCharging, setIsCharging] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [syncProgress, setSyncProgress] = useState<number>(0);
  const [currentSyncFile, setCurrentSyncFile] = useState<string>('');
  const [localFiles, setLocalFiles] = useState<LocalFile[]>([]);
  const [selectedDriveFolders, setSelectedDriveFolders] = useState<SyncFolder[]>([]);
  const [syncQueue, setSyncQueue] = useState<SyncQueueItem[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [backgroundSync, setBackgroundSyncState] = useState<boolean>(true);
  const [onlyWifi, setOnlyWifiState] = useState<boolean>(true);
  const [ignoredPaths, setIgnoredPaths] = useState<string[]>([]);
  const ignoredPathsRef = useRef<string[]>([]);
  const onlyWifiStateRef = useRef<boolean>(true);
  const [isWifi, setIsWifi] = useState<boolean>(true);
  const isWifiRef = useRef<boolean>(true);
  const [lastSyncResult, setLastSyncResult] = useState<SyncResult | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<number | null>(null);

  // Keep track of the last notified remote count to prevent spam
  const lastNotifiedRemoteCount = useRef<number | null>(null);

  const { addNotification } = useNotifications();
  const { accessToken, getFreshToken } = require('./AuthContext').useAuth();

  const abortSyncRef = React.useRef<boolean>(false);
  const isPausedRef = React.useRef<boolean>(false);

  const appState = useRef(AppState.currentState);
  const syncStateRef = useRef({ isSyncing, syncProgress, currentSyncFile });

  useEffect(() => {
    syncStateRef.current = { isSyncing, syncProgress, currentSyncFile };
  }, [isSyncing, syncProgress, currentSyncFile]);

  useEffect(() => {
    if (accessToken && syncError?.includes('token')) {
      setSyncError(null);
    }
  }, [accessToken]);

  const forcePause = useCallback(() => {
    if (syncStateRef.current.isSyncing && !isPausedRef.current) {
      isPausedRef.current = true;
      setIsPaused(true);
      AsyncStorage.setItem('@sync_pause_state', JSON.stringify({
        syncProgress: syncStateRef.current.syncProgress,
        currentSyncFile: syncStateRef.current.currentSyncFile
      }));
    }
  }, []);

  // Load saved state on mount
  useEffect(() => {
    const loadState = async () => {
      try {
        const savedFolders = await AsyncStorage.getItem('@sync_folders');
        if (savedFolders) {
          setSelectedDriveFolders(JSON.parse(savedFolders));
        }
        const savedBg = await AsyncStorage.getItem('@setting_bg_sync');
        if (savedBg !== null) setBackgroundSyncState(savedBg === 'true');
        const savedWifi = await AsyncStorage.getItem('@setting_only_wifi');
        if (savedWifi !== null) {
          const val = savedWifi === 'true';
          setOnlyWifiState(val);
          onlyWifiStateRef.current = val;
        }
        
        const pausedStateStr = await AsyncStorage.getItem('@sync_pause_state');
        if (pausedStateStr) {
           const pState = JSON.parse(pausedStateStr);
           setIsPaused(true);
           isPausedRef.current = true;
           setSyncProgress(pState.syncProgress || 0);
           setCurrentSyncFile(pState.currentSyncFile || '');
        }
        
        const storedTime = await AsyncStorage.getItem('@last_sync_time');
        if (storedTime) setLastSyncTime(parseInt(storedTime, 10));

        const storedIgnored = await AsyncStorage.getItem('@ignored_paths');
        if (storedIgnored) {
          const parsed = JSON.parse(storedIgnored);
          setIgnoredPaths(parsed);
          ignoredPathsRef.current = parsed;
        }

        const root = getDriveSyncRoot();
      } catch (e) {
        console.error('Error loading sync state', e);
      }
    };
    loadState();
    refreshLocalFiles();
  }, []);

  const setBackgroundSync = async (value: boolean) => {
    setBackgroundSyncState(value);
    await AsyncStorage.setItem('@setting_bg_sync', value ? 'true' : 'false');
  };

  useEffect(() => {
    if (backgroundSync && selectedDriveFolders.length > 0) {
      registerBackgroundFetchAsync();
    } else {
      unregisterBackgroundFetchAsync();
    }
  }, [backgroundSync, selectedDriveFolders]);

  const setOnlyWifi = useCallback(async (value: boolean) => {
    setOnlyWifiState(value);
    onlyWifiStateRef.current = value;
    setSyncError(null); // Clear any pending constraint errors
    await AsyncStorage.setItem('@setting_only_wifi', value ? 'true' : 'false');
    
    // Auto-pause if toggled on while syncing on mobile data
    if (value && syncStateRef.current.isSyncing && !isPausedRef.current && !isWifiRef.current) {
      forcePause();
      addNotification('Sincronización pausada', 'Activaste "Solo Wi-Fi" y estás usando datos móviles.');
    }
  }, [forcePause, addNotification]);

  // Keep latest startSync function to avoid stale closures in event listeners
  const startSyncRef = useRef<Function | null>(null);

  // Define startSync below, but we can assign it to ref later. Wait, we can assign it in a useEffect.
  // Actually, let's just do: startSyncRef.current = startSync; right before the AppState useEffect.

  // Auto-sync AppState listener
  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        // App has come to the foreground! Auto-sync if setting is enabled
        if (backgroundSync) {
          if (startSyncRef.current && !isPausedRef.current && !syncStateRef.current.isSyncing) {
            startSyncRef.current();
          }
        }
      } else if (
        appState.current === 'active' &&
        nextAppState.match(/inactive|background/)
      ) {
        // App is going to background. Auto-pause if actively syncing.
        if (syncStateRef.current.isSyncing && !isPausedRef.current) {
          forcePause();
        }
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
    };
  }, [backgroundSync]); // Only depend on backgroundSync, startSyncRef handles the rest

  // Polling for updates (every 1 minute for testing)
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (selectedDriveFolders.length > 0) {
      interval = setInterval(async () => {
        // Light check to see if remote file count is different
        try {
          // Read fresh access token from Google (Fix Point 1)
          const token = await getFreshToken();
          if (!token) return;

          const getLatestRemoteStats = async (folderId: string, isShared: boolean, currentToken: string): Promise<{time: number, count: number}> => {
            let latestTime = 0;
            let fileCount = 0;
            const query = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
            let url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,mimeType,modifiedTime)&_t=${Date.now()}`;
            if (isShared) {
              url += `&includeItemsFromAllDrives=true&supportsAllDrives=true`;
            }
            try {
              const res = await fetch(url, { headers: { Authorization: `Bearer ${currentToken}` } });
              if (res.ok) {
                const data = await res.json();
                const items = data.files || [];
                for (const item of items) {
                  if (item.mimeType === 'application/vnd.google-apps.folder') {
                    const subStats = await getLatestRemoteStats(item.id, isShared, currentToken);
                    latestTime = Math.max(latestTime, subStats.time);
                    fileCount += subStats.count;
                  } else {
                    fileCount++;
                    if (item.modifiedTime) {
                      const timeMs = new Date(item.modifiedTime).getTime();
                      latestTime = Math.max(latestTime, timeMs);
                    }
                  }
                }
              }
            } catch (e) {
              // ignore
            }
            return { time: latestTime, count: fileCount };
          };

          let maxRemoteTime = 0;
          let totalRemoteCount = 0;
          for (const folder of selectedDriveFolders) {
            const stats = await getLatestRemoteStats(folder.id, folder.source === 'shared_drive', token);
            maxRemoteTime = Math.max(maxRemoteTime, stats.time);
            totalRemoteCount += stats.count;
          }
          
          const currentLocalFiles = await scanDirectoryRecursively(getDriveSyncRoot());
          const localFileCount = currentLocalFiles.filter(f => !f.isDirectory).length;
          
          // To be perfectly accurate without depending on local time formatting, we can just save the last sync finish time!
          const lastSyncFinishedStr = await AsyncStorage.getItem('@last_sync_time');
          let lastSyncFinished = 0;
          if (lastSyncFinishedStr) {
             lastSyncFinished = parseInt(lastSyncFinishedStr, 10);
          }

          const hasNewOrUpdated = maxRemoteTime > 0 && maxRemoteTime > lastSyncFinished;
          const hasDeletions = totalRemoteCount < localFileCount;

          if (hasNewOrUpdated || hasDeletions) {
            // Something on remote was modified OR deleted!
            if (lastNotifiedRemoteCount.current !== maxRemoteTime || hasDeletions) {
              addNotification('¡Modificaciones detectadas!', 'Hay cambios o eliminaciones en Google Drive. Sincroniza para actualizar tus archivos.');
              lastNotifiedRemoteCount.current = maxRemoteTime;
            }
          } else {
            // Reset if no new changes
            lastNotifiedRemoteCount.current = null;
          }
        } catch (e) {
          // ignore background errors
        }
      }, 1 * 60 * 1000); // 1 minute for testing
    }
    return () => clearInterval(interval);
  }, [selectedDriveFolders, addNotification]);

  // Simulation toggles for developer testing
  const [isBatterySimulated, setIsBatterySimulated] = useState<boolean>(false);
  const [isNetworkSimulated, setIsNetworkSimulated] = useState<boolean>(false);

  const setSyncFolders = async (folders: SyncFolder[]) => {
    setSelectedDriveFolders(folders);
    try {
      await AsyncStorage.setItem('@sync_folders', JSON.stringify(folders));
      // Reset background state so the watcher recalibrates with new folders
      await AsyncStorage.removeItem('@last_remote_state');
    } catch (e) {
      console.log('Error saving folders:', e);
    }
  };

  const getDriveSyncRoot = () => {
    return FileSystem.documentDirectory + 'DriveSync/';
  };

  const ignorePath = async (path: string) => {
    try {
      const newIgnored = [...ignoredPaths, path];
      setIgnoredPaths(newIgnored);
      ignoredPathsRef.current = newIgnored;
      await AsyncStorage.setItem('@ignored_paths', JSON.stringify(newIgnored));
    } catch (e) {
      console.error('Error saving ignored paths:', e);
    }
  };

  const unignorePath = async (path: string) => {
    try {
      const newIgnored = ignoredPaths.filter(p => p !== path && !p.startsWith(path + '/'));
      setIgnoredPaths(newIgnored);
      ignoredPathsRef.current = newIgnored;
      await AsyncStorage.setItem('@ignored_paths', JSON.stringify(newIgnored));
    } catch (e) {
      console.error('Error removing ignored path:', e);
    }
  };

  // Helper to recursively scan folders on device storage
  const scanDirectoryRecursively = async (dirUri: string, relativePath: string = ''): Promise<LocalFile[]> => {
    try {
      const items = await FileSystem.readDirectoryAsync(dirUri);
      let results: LocalFile[] = [];

      for (const item of items) {
        const itemUri = dirUri + item;
        const info = await FileSystem.getInfoAsync(itemUri);
        const itemRelativePath = relativePath ? `${relativePath}/${item}` : item;

        if (info.exists) {
          if (info.isDirectory) {
            results.push({
              name: item,
              path: itemRelativePath,
              fullPath: itemUri,
              size: 0,
              isDirectory: true,
              type: 'folder'
            });
            const subFolderItems = await scanDirectoryRecursively(itemUri + '/', itemRelativePath);
            results = results.concat(subFolderItems);
          } else {
            let type: LocalFile['type'] = 'unknown';
            if (item.endsWith('.pdf')) type = 'pdf';
            else if (item.endsWith('.jpg') || item.endsWith('.png') || item.endsWith('.jpeg')) type = 'image';
            else if (item.endsWith('.txt')) type = 'txt';
            else if (item.endsWith('.docx') || item.endsWith('.doc')) type = 'doc';
            else if (item.endsWith('.mp4')) type = 'video';

            results.push({
              name: item,
              path: itemRelativePath,
              fullPath: itemUri,
              size: info.size || 0,
              isDirectory: false,
              type,
              syncedAt: new Date(info.modificationTime * 1000).toLocaleString()
            });
          }
        }
      }
      return results;
    } catch (e) {
      console.log('Error scanning directory:', e);
      return [];
    }
  };

  // Scan and refresh file listing from device
  const refreshLocalFiles = useCallback(async () => {
    if (Platform.OS === 'web') return; // FileSystem not available on web
    const root = getDriveSyncRoot();
    const rootInfo = await FileSystem.getInfoAsync(root);
    if (!rootInfo.exists) {
      setLocalFiles([]);
      return;
    }
    const files = await scanDirectoryRecursively(root);
    setLocalFiles(files);
  }, []);

  // Check hardware states
  const updateHardwareStates = useCallback(async () => {
    if (Platform.OS === 'web') return; // Native modules not available on web
    let currentBattery = batteryLevel;
    let currentCharging = isCharging;

    if (!isBatterySimulated) {
      const level = await Battery.getBatteryLevelAsync();
      const state = await Battery.getBatteryStateAsync();
      currentBattery = level === -1 ? 1.0 : level;
      currentCharging = (state === Battery.BatteryState.CHARGING || state === Battery.BatteryState.FULL);
      setBatteryLevel(currentBattery);
      setIsCharging(currentCharging);
    }
    
    if (!isNetworkSimulated) {
      const state = await Network.getNetworkStateAsync();
      const connected = !!state.isConnected && !!state.isInternetReachable;
      const wifi = state.type === Network.NetworkStateType.WIFI;
      setIsConnected(connected);
      setIsWifi(wifi);
      isWifiRef.current = wifi;

      // Auto-pause constraint checks during active sync
      if (syncStateRef.current.isSyncing && !isPausedRef.current) {
        if (!connected) {
          forcePause();
          addNotification('Sincronización pausada', 'Se ha perdido la conexión a internet.');
        } else if (onlyWifiStateRef.current && !wifi) {
          forcePause();
          addNotification('Sincronización pausada', 'Se requiere Wi-Fi para continuar.');
        } else if (currentBattery < 0.15 && !currentCharging) {
          forcePause();
          addNotification('Sincronización pausada', 'La batería está por debajo del 15%.');
        }
      }
    }
  }, [isBatterySimulated, isNetworkSimulated, batteryLevel, isCharging, forcePause, addNotification]);

  // Subscribe to changes
  useEffect(() => {
    updateHardwareStates();

    // Battery listeners - wrapped in try/catch for native module compatibility
    let batLevelSub: { remove: () => void } | null = null;
    let batStateSub: { remove: () => void } | null = null;

    try {
      batLevelSub = Battery.addBatteryLevelListener(({ batteryLevel }) => {
        if (!isBatterySimulated) {
          setBatteryLevel(batteryLevel);
        }
      });

      batStateSub = Battery.addBatteryStateListener(({ batteryState }) => {
        if (!isBatterySimulated) {
          setIsCharging(batteryState === Battery.BatteryState.CHARGING || batteryState === Battery.BatteryState.FULL);
        }
      });
    } catch (e) {
      console.warn('Battery listeners not available:', e);
    }

    // Network polling (simplified)
    const netInterval = setInterval(() => {
      updateHardwareStates();
    }, 5000);

    // Initial files scan
    refreshLocalFiles();

    return () => {
      batLevelSub?.remove();
      batStateSub?.remove();
      clearInterval(netInterval);
    };
  }, [updateHardwareStates, isBatterySimulated, isNetworkSimulated, refreshLocalFiles]);


  // Helper to check constraints (returns true if passed)
  const checkConstraints = async (): Promise<boolean> => {
    const netState = await Network.getNetworkStateAsync();
    const connected = !!netState.isConnected && !!netState.isInternetReachable;
    const wifi = netState.type === Network.NetworkStateType.WIFI;

    let currentBattery = batteryLevel;
    let currentCharging = isCharging;
    if (!isBatterySimulated && Platform.OS !== 'web') {
      const level = await Battery.getBatteryLevelAsync();
      const state = await Battery.getBatteryStateAsync();
      currentBattery = level === -1 ? 1.0 : level;
      currentCharging = (state === Battery.BatteryState.CHARGING || state === Battery.BatteryState.FULL);
    }

    if (!connected) {
      const title = 'Sincronización Pausada';
      const msg = 'No hay conexión a internet. La sincronización requiere estar conectado.';
      addNotification(title, msg);
      import('react-native').then(({ Alert }) => Alert.alert(title, msg));
      setSyncError('Sin conexión a internet');
      return false;
    }

    if (onlyWifiStateRef.current && !wifi) {
      const title = 'Sincronización Pausada';
      const msg = 'Tienes activada la sincronización "Solo Wi-Fi" y estás usando datos móviles. Conéctate a una red Wi-Fi o desactiva la opción en Ajustes.';
      addNotification(title, msg);
      import('react-native').then(({ Alert }) => Alert.alert(title, msg));
      setSyncError('Esperando conexión Wi-Fi');
      return false;
    }

    if (currentBattery < 0.15 && !currentCharging) {
      const title = 'Sincronización Pausada';
      const msg = `Batería baja (${Math.floor(currentBattery * 100)}%). Conecta el dispositivo o cárgalo para poder sincronizar.`;
      addNotification(title, msg);
      import('react-native').then(({ Alert }) => Alert.alert(title, msg));
      setSyncError('Batería baja, sincronización pausada');
      return false;
    }

    return true;
  };

  // Start Sync (Drive -> App Unidirectional)
  const startSync = async (overrideFolders?: SyncFolder[], isResuming: boolean = false) => {
    abortSyncRef.current = false;
    const foldersToSync = Array.isArray(overrideFolders) ? overrideFolders : selectedDriveFolders;

    if (foldersToSync.length === 0) {
      setSyncError('No hay carpetas seleccionadas para sincronizar.');
      return;
    }

    // 1. Check constraints
    const constraintsPassed = await checkConstraints();
    if (!constraintsPassed) {
      isPausedRef.current = true;
      setIsPaused(true);
      setSyncProgress(isResuming ? syncProgress : 0);
      AsyncStorage.setItem('@sync_pause_state', JSON.stringify({ syncProgress: isResuming ? syncProgress : 0, currentSyncFile: currentSyncFile }));
      return;
    }

    // Constraints passed, force unpause
    isPausedRef.current = false;
    setIsPaused(false);
    AsyncStorage.removeItem('@sync_pause_state');

    setIsSyncing(true);
    if (!isResuming) {
      setSyncProgress(0);
      setLastSyncResult(null);
    }
    setSyncError(null);

    const root = getDriveSyncRoot();

    try {
      // Create root folder if missing
      const rootInfo = await FileSystem.getInfoAsync(root);
      if (!rootInfo.exists) {
        await FileSystem.makeDirectoryAsync(root);
      }

      // Read fresh access token from Google
      const token = await getFreshToken();
      if (!token) {
        throw new Error('No se encontró el token de acceso a Google. Inicia sesión nuevamente.');
      }

      // Step 1.5: Create the folders locally immediately so they appear in the UI
      for (const folder of foldersToSync) {
        const basePath = folder.relativePath || folder.name;
        const folderDir = root + basePath;
        const dirInfo = await FileSystem.getInfoAsync(folderDir);
        if (!dirInfo.exists) {
          await FileSystem.makeDirectoryAsync(folderDir, { intermediates: true });
        }
      }
      // Update UI so empty folders are visible right away
      await refreshLocalFiles();

      // Step 2: Fetch files recursively for all selected folders
      let totalFilesToSync: any[] = [];
      let deletedFiles: string[] = [];

      const fetchRecursively = async (currentFolderId: string, currentPath: string, isShared: boolean, rootFolderId: string) => {
        if (abortSyncRef.current) return;
        while (isPausedRef.current) {
          if (abortSyncRef.current) return;
          await new Promise(r => setTimeout(r, 500));
        }

        const query = encodeURIComponent(`'${currentFolderId}' in parents and trashed=false`);
        let url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,mimeType,size,modifiedTime)&orderBy=folder,name&_t=${Date.now()}`;
        if (isShared) {
          url += `&includeItemsFromAllDrives=true&supportsAllDrives=true`;
        }

        try {
          let fetchSuccess = false;
          let response: any;
          while (!fetchSuccess) {
            if (abortSyncRef.current) throw new Error('ABORTED');
            while (isPausedRef.current) {
              if (abortSyncRef.current) throw new Error('ABORTED');
              await new Promise(r => setTimeout(r, 500));
            }
            try {
              response = await fetch(url, {
                headers: {
                  Authorization: `Bearer ${token}`,
                  'Cache-Control': 'no-cache, no-store, must-revalidate',
                  Pragma: 'no-cache',
                  Expires: '0'
                }
              });
              if (response.status === 401) {
                throw new Error('AUTH_EXPIRED');
              }
              fetchSuccess = true;
            } catch (netErr: any) {
              if (netErr.message === 'AUTH_EXPIRED' || netErr.message === 'ABORTED') throw netErr;
              if (netErr.message?.includes('unable to resolve host') || netErr.message?.includes('Network request failed') || netErr.message?.includes('Failed to fetch') || netErr.message?.includes('Socket timeout')) {
                forcePause();
                addNotification('Sincronización pausada', 'Pérdida de conexión a internet buscando archivos.');
              } else {
                throw netErr;
              }
            }
          }
          if (response.ok) {
            const data = await response.json();
            const items = data.files || [];

            const seenNames = new Map<string, number>();

            for (const item of items) {
              let processedName = item.name;
              let isGoogleNative = false;
              let googleExportMime = '';

              if (item.mimeType === 'application/vnd.google-apps.document') {
                processedName += '.docx';
                isGoogleNative = true;
                googleExportMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
              } else if (item.mimeType === 'application/vnd.google-apps.spreadsheet') {
                processedName += '.xlsx';
                isGoogleNative = true;
                googleExportMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
              } else if (item.mimeType === 'application/vnd.google-apps.presentation') {
                processedName += '.pptx';
                isGoogleNative = true;
                googleExportMime = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
              }

              let finalName = processedName;
              if (seenNames.has(processedName)) {
                const count = seenNames.get(processedName)! + 1;
                seenNames.set(processedName, count);
                const dotIndex = processedName.lastIndexOf('.');
                if (dotIndex > 0) {
                  finalName = `${processedName.substring(0, dotIndex)} (${count})${processedName.substring(dotIndex)}`;
                } else {
                  finalName = `${processedName} (${count})`;
                }
              } else {
                seenNames.set(processedName, 0);
              }

              const itemPath = `${currentPath}/${finalName}`;

              if (ignoredPathsRef.current.some(ignored => itemPath === ignored || itemPath.startsWith(ignored + '/'))) {
                continue; // Skip blacklisted folder or file entirely
              }

              if (item.mimeType === 'application/vnd.google-apps.folder') {
                // Create local subfolder immediately
                const subFolderDir = root + itemPath;
                const dirInfo = await FileSystem.getInfoAsync(subFolderDir);
                if (!dirInfo.exists) {
                  await FileSystem.makeDirectoryAsync(subFolderDir, { intermediates: true });
                }
                // Recurse into subfolder
                await fetchRecursively(item.id, itemPath, isShared, rootFolderId);
              } else {
                // It's a file
                totalFilesToSync.push({
                  ...item,
                  name: finalName, // Use the deduplicated name for UI
                  targetPath: itemPath,
                  isGoogleNative,
                  googleExportMime,
                  modifiedTime: item.modifiedTime
                });
              }
            }
          }
        } catch (e: any) {
          if (e.message === 'AUTH_EXPIRED' || e.message === 'ABORTED') {
            throw e; // Bubble it up to the main loop
          }
          console.log('Error in fetchRecursively:', e);
        }
      };

      for (const folder of foldersToSync) {
        if (abortSyncRef.current) break;
        const isShared = folder.source === 'shared_drive';
        try {
          const basePath = folder.relativePath || folder.name;
          await fetchRecursively(folder.id, basePath, isShared, folder.id);
        } catch (e: any) {
          if (e.message === 'AUTH_EXPIRED' || e.message === 'ABORTED') {
            throw e; // Bubble up to main try-catch
          }
        }
      }

      // Sync Deletions: Remove local files that were removed from Drive
      if (!abortSyncRef.current) {
        setIsDeleting(true);
        setSyncProgress(0);
        const validRemotePaths = new Set(totalFilesToSync.map(f => f.targetPath));

        let currentLocalFiles: any[] = [];
        
        if (!isResuming) {
          currentLocalFiles = await scanDirectoryRecursively(root);
        } else {
          const cached = await AsyncStorage.getItem('@local_file_scan');
          currentLocalFiles = cached ? JSON.parse(cached) : await scanDirectoryRecursively(root);
        }
        
        let fileIndex = 0;
        for (const localFile of currentLocalFiles) {
          if (abortSyncRef.current) break;
          while (isPausedRef.current) {
            if (abortSyncRef.current) break;
            await new Promise(r => setTimeout(r, 500));
          }
          if (localFile.isDirectory) continue;
          
          const belongsToSyncFolder = foldersToSync.some(f => {
            const basePath = f.relativePath || f.name;
            return localFile.path === basePath || localFile.path.startsWith(basePath + '/');
          });
          
          if (belongsToSyncFolder && !validRemotePaths.has(localFile.path)) {
            setCurrentSyncFile(localFile.name);
            try {
              await FileSystem.deleteAsync(localFile.fullPath, { idempotent: true });
              deletedFiles.push(localFile.name);
            } catch (e) {
              console.log('Failed to delete local orphaned file', localFile.path);
            }
          }
          fileIndex++;
          setSyncProgress(Math.round((fileIndex / currentLocalFiles.length) * 100));
        }
        setIsDeleting(false);
      }

      // Update UI so empty subfolders and deleted files are visible right away
      await refreshLocalFiles();

      if (totalFilesToSync.length === 0 || abortSyncRef.current) {
        setSyncProgress(100);
        setIsSyncing(false);
        if (totalFilesToSync.length === 0) {
          setLastSyncResult({ newFiles: [], updatedFiles: [], deletedFiles, skippedFiles: 0 });
          const now = Date.now();
          setLastSyncTime(now);
          await AsyncStorage.setItem('@last_sync_time', now.toString());
        }
        return; // Nothing to sync or aborted
      }

      // Filter out ignored paths (Blacklist)
      const finalFilesToSync = totalFilesToSync.filter(f => 
        !ignoredPathsRef.current.some(ignored => f.targetPath === ignored || f.targetPath.startsWith(ignored + '/'))
      );

      setSyncQueue(finalFilesToSync.map(f => ({
        ...f
      })));

      let newFiles: string[] = [];
      let updatedFiles: string[] = [];
      let skippedFiles = 0;

      // Step 3: Download files sequentially
      for (let i = 0; i < finalFilesToSync.length; i++) {
        if (abortSyncRef.current) break;
        while (isPausedRef.current) {
          if (abortSyncRef.current) break;
          await new Promise(r => setTimeout(r, 500));
        }
        if (abortSyncRef.current) break;

        const driveFile = finalFilesToSync[i];
        setCurrentSyncFile(driveFile.name);

        // Construct destination paths
        const destUri = root + driveFile.targetPath;
        const destDir = pathDir(destUri);

        // Ensure subfolder exists
        const dirInfo = await FileSystem.getInfoAsync(destDir);
        if (!dirInfo.exists) {
          await FileSystem.makeDirectoryAsync(destDir, { intermediates: true });
        }

        // Smart Resume: Skip if local file exists and was downloaded AFTER the Drive file was last modified
        const localInfo = await FileSystem.getInfoAsync(destUri);
        if (localInfo.exists && localInfo.modificationTime && driveFile.modifiedTime) {
          const remoteTime = Math.floor(new Date(driveFile.modifiedTime).getTime() / 1000);
          // Permite una tolerancia de 2 segundos para compensar desfases de descarga
          if (localInfo.modificationTime >= remoteTime - 2) {
            const progressPercent = Math.round(((i + 1) / finalFilesToSync.length) * 100);
            setSyncProgress(progressPercent);
            skippedFiles++;
            continue; // Skip download!
          }
        } else if (localInfo.exists && !driveFile.modifiedTime) {
          // Fallback al chequeo de tamaño si por alguna razón no hay modifiedTime (poco probable)
          if (driveFile.isGoogleNative || (driveFile.size && localInfo.size.toString() === driveFile.size.toString())) {
            const progressPercent = Math.round(((i + 1) / finalFilesToSync.length) * 100);
            setSyncProgress(progressPercent);
            skippedFiles++;
            continue; // Skip download!
          }
        }

        // Real File Download from Google Drive
        let downloadSuccess = false;
        while (!downloadSuccess) {
          if (abortSyncRef.current) break;
          while (isPausedRef.current) {
            if (abortSyncRef.current) break;
            await new Promise(r => setTimeout(r, 500));
          }
          if (abortSyncRef.current) break;
          
          try {
            const currentToken = await getFreshToken();
            
            let downloadUrl = `https://www.googleapis.com/drive/v3/files/${driveFile.id}?alt=media`;
            if (driveFile.isGoogleNative) {
              downloadUrl = `https://www.googleapis.com/drive/v3/files/${driveFile.id}/export?mimeType=${driveFile.googleExportMime}`;
            }
            
            await FileSystem.downloadAsync(downloadUrl, destUri, {
              headers: {
                Authorization: `Bearer ${currentToken}`
              }
            });
            downloadSuccess = true;
          } catch (netErr: any) {
            if (netErr.message?.includes('unable to resolve host') || netErr.message?.includes('Network request failed') || netErr.message?.includes('Failed to fetch') || netErr.message?.includes('Socket timeout') || netErr.message?.includes('timeout')) {
              forcePause();
              addNotification('Sincronización pausada', 'Pérdida de conexión a internet durante la descarga.');
            } else {
              throw netErr;
            }
          }
        }
        
        if (abortSyncRef.current) break;

        if (localInfo.exists) {
          updatedFiles.push(driveFile.name);
        } else {
          newFiles.push(driveFile.name);
        }

        const progressPercent = Math.round(((i + 1) / finalFilesToSync.length) * 100);
        setSyncProgress(progressPercent);
      }

      // Step 4: Complete
      await refreshLocalFiles();
      setSyncProgress(100);
      setCurrentSyncFile('');
      setLastSyncResult({ newFiles, updatedFiles, deletedFiles, skippedFiles });
      // Save last sync time
      const now = Date.now();
      setLastSyncTime(now);
      await AsyncStorage.setItem('@last_sync_time', now.toString());

      // Update the baseline state so the background task knows exactly what the drive looks like now,
      // and reset the notification lock so the next change triggers a notification.
      const { updateBaselineState } = require('../tasks/syncTask');
      await updateBaselineState();
      
      addNotification('Sincronización Completada', 'Tus archivos están actualizados y listos para verse offline.');
    } catch (error: any) {
      if (error.message === 'AUTH_EXPIRED' || error.code === 'SIGN_IN_REQUIRED') {
        setSyncError('Sesión expirada. Por favor, ve a Ajustes y cierra sesión para volver a entrar.');
      } else if (error.code === 'NETWORK_ERROR' || error.message?.includes('Network')) {
        setSyncError('Error de red al validar la cuenta. Revisa tu conexión a internet.');
      } else {
        setSyncError(error.message || 'Error desconocido durante la sincronización');
      }
    } finally {
      setIsSyncing(false);
      setIsPaused(false);
      isPausedRef.current = false;
      AsyncStorage.removeItem('@sync_pause_state');
    }
  };

  // Keep the ref updated with the latest version of startSync
  startSyncRef.current = startSync;

  const togglePause = async () => {
    // If we are un-pausing (resuming), check constraints first
    if (isPausedRef.current) {
      const constraintsPassed = await checkConstraints();
      if (!constraintsPassed) {
        return; // Reject the un-pause
      }
    }

    if (!isSyncing && isPausedRef.current) {
      // Resuming from cold boot
      setIsPaused(false);
      isPausedRef.current = false;
      AsyncStorage.removeItem('@sync_pause_state');
      startSync(undefined, true);
      return;
    }

    const nextState = !isPausedRef.current;
    isPausedRef.current = nextState;
    setIsPaused(nextState);

    if (nextState) {
      AsyncStorage.setItem('@sync_pause_state', JSON.stringify({
        syncProgress,
        currentSyncFile
      }));
    } else {
      AsyncStorage.removeItem('@sync_pause_state');
    }
  };

  const pathDir = (filePath: string) => {
    return filePath.substring(0, filePath.lastIndexOf('/') + 1);
  };

  // Delete a single file
  const deleteLocalFile = async (relativeFilePath: string) => {
    const root = getDriveSyncRoot();
    const uri = root + relativeFilePath;
    try {
      const info = await FileSystem.getInfoAsync(uri);
      if (info.exists) {
        await FileSystem.deleteAsync(uri);
        await refreshLocalFiles();
      }
    } catch (e) {
      console.error('Error deleting file:', e);
    }
  };

  // Remove an entire configured folder and its local files
  const removeFolder = async (folderId: string) => {
    const folder = selectedDriveFolders.find(f => f.id === folderId);
    if (!folder) return;

    // Remove from UI state and storage
    const newFolders = selectedDriveFolders.filter(f => f.id !== folderId);
    await setSyncFolders(newFolders);

    // Delete physical files
    const root = getDriveSyncRoot();
    const folderPath = root + (folder.relativePath || folder.name);
    try {
      const info = await FileSystem.getInfoAsync(folderPath);
      if (info.exists) {
        await FileSystem.deleteAsync(folderPath, { idempotent: true });
        await refreshLocalFiles();
      }
    } catch (e) {
      console.error('Error deleting folder physical files:', e);
    }
  };

  const clearSyncResult = useCallback(() => {
    setLastSyncResult(null);
  }, []);

  // Delete everything (Clear Sync)
  const clearSync = async () => {
    setIsDeleting(true);
    setSyncProgress(0);
    const root = getDriveSyncRoot();
    try {
      const total = localFiles.length;
      if (total > 0) {
        for (let i = 0; i < total; i++) {
          if (abortSyncRef.current) break;
          while (isPausedRef.current) {
            if (abortSyncRef.current) break;
            await new Promise(r => setTimeout(r, 500));
          }
          if (abortSyncRef.current) break;

          const item = localFiles[i];
          setCurrentSyncFile(item.name);
          try {
            await FileSystem.deleteAsync(item.fullPath, { idempotent: true });
          } catch(e) {}
          setSyncProgress(Math.round(((i + 1) / total) * 100));
          await new Promise(resolve => setTimeout(resolve, 30)); // slight pause for visual effect
        }
      }

      const info = await FileSystem.getInfoAsync(root);
      if (info.exists) {
        await FileSystem.deleteAsync(root, { idempotent: true });
        await FileSystem.makeDirectoryAsync(root);
      }
      await setSyncFolders([]);
      await refreshLocalFiles();
      await AsyncStorage.removeItem('@last_remote_state');
      await AsyncStorage.removeItem('@last_sync_time');
      
      try {
        await messaging().unsubscribeFromTopic('driveSyncNotifications');
        console.log('Unsubscribed from Firebase topic successfully.');
      } catch (err) {
        console.log('Error unsubscribing from topic:', err);
      }
    } catch (e) {
      console.error('Error clearing sync directory:', e);
    } finally {
      setIsDeleting(false);
      setIsPaused(false);
      isPausedRef.current = false;
      setSyncProgress(0);
      setCurrentSyncFile('');
      AsyncStorage.removeItem('@sync_pause_state');
    }
  };

  // Developer Simulation Helpers
  const simulateLowBattery = (enable: boolean) => {
    setIsBatterySimulated(enable);
    if (enable) {
      setBatteryLevel(0.10); // Set to 10% (lower than 15%)
      setIsCharging(false);
    } else {
      updateHardwareStates();
    }
  };

  const simulateNoInternet = (enable: boolean) => {
    setIsNetworkSimulated(enable);
    if (enable) {
      setIsConnected(false);
    } else {
      updateHardwareStates();
    }
  };

  return (
    <SyncContext.Provider
      value={{
        isConnected,
        batteryLevel,
        isCharging,
        isSyncing,
        isDeleting,
        isPaused,
        syncProgress,
        currentSyncFile,
        localFiles,
        syncError,
        startSync,
        togglePause,
        deleteLocalFile,
        clearSync,
        refreshLocalFiles,
        selectedDriveFolders,
        syncQueue,
        setSyncFolders,
        simulateLowBattery: setIsBatterySimulated,
        simulateNoInternet: setIsNetworkSimulated,
        backgroundSync,
        setBackgroundSync,
        onlyWifi,
        setOnlyWifi,
        getDriveSyncRoot,
        lastSyncResult,
        lastSyncTime,
        clearSyncResult,
        ignoredPaths,
        ignorePath,
        unignorePath,
        removeFolder
      }}>
      {children}
    </SyncContext.Provider>
  );
};

export const useSync = () => {
  const context = useContext(SyncContext);
  if (context === undefined) {
    throw new Error('useSync must be used within a SyncProvider');
  }
  return context;
};
