import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as Battery from 'expo-battery';
import * as Network from 'expo-network';
import * as FileSystem from 'expo-file-system/legacy';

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

interface SyncContextType {
  isConnected: boolean;
  batteryLevel: number; // 0 to 1
  isCharging: boolean;
  isSyncing: boolean;
  syncProgress: number; // 0 to 100
  currentSyncFile: string;
  localFiles: LocalFile[];
  syncError: string | null;
  startSync: () => Promise<void>;
  deleteLocalFile: (relativeFilePath: string) => Promise<void>;
  clearSync: () => Promise<void>;
  refreshLocalFiles: () => Promise<void>;
  simulateLowBattery: (enable: boolean) => void;
  simulateNoInternet: (enable: boolean) => void;
}

const SyncContext = createContext<SyncContextType | undefined>(undefined);

// Public placeholder URLs for mock download
const FILE_MOCKS = [
  { name: 'Presentacion Proyectos 2024 Q1.pdf', size: 120000, type: 'pdf', path: 'Trabajo/Presentacion Proyectos 2024 Q1.pdf', url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
  { name: 'Plano_Maestro_Proyectos_2024.jpg', size: 450000, type: 'image', path: 'Arquitectura/Revisiones/Plano_Maestro_Proyectos_2024.jpg', url: 'https://picsum.photos/400/300' },
  { name: 'Notas_Reunion_Proyectos.txt', size: 15000, type: 'txt', path: 'Documentos/Notas_Reunion_Proyectos.txt', url: 'https://www.w3.org/TR/PNG/iso_8859-1.txt' },
  { name: 'Video_Demostracion_Sync.mp4', size: 8500000, type: 'video', path: 'Videos/Video_Demostracion_Sync.mp4', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4' },
  { name: 'Configuracion_Inicial.txt', size: 5000, type: 'txt', path: 'Configuracion_Inicial.txt', url: 'https://www.w3.org/TR/PNG/iso_8859-1.txt' }
];

export const SyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isConnected, setIsConnected] = useState<boolean>(true);
  const [batteryLevel, setBatteryLevel] = useState<number>(1.0);
  const [isCharging, setIsCharging] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncProgress, setSyncProgress] = useState<number>(0);
  const [currentSyncFile, setCurrentSyncFile] = useState<string>('');
  const [localFiles, setLocalFiles] = useState<LocalFile[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Simulation toggles for developer testing
  const [isBatterySimulated, setIsBatterySimulated] = useState<boolean>(false);
  const [isNetworkSimulated, setIsNetworkSimulated] = useState<boolean>(false);

  const getDriveSyncRoot = () => {
    return FileSystem.documentDirectory + 'DriveSync/';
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
    if (!isBatterySimulated) {
      const level = await Battery.getBatteryLevelAsync();
      const state = await Battery.getBatteryStateAsync();
      setBatteryLevel(level === -1 ? 1.0 : level); // Simulator returns -1 sometimes
      setIsCharging(state === Battery.BatteryState.CHARGING || state === Battery.BatteryState.FULL);
    }
    if (!isNetworkSimulated) {
      const state = await Network.getNetworkStateAsync();
      setIsConnected(!!state.isConnected && !!state.isInternetReachable);
    }
  }, [isBatterySimulated, isNetworkSimulated]);

  // Subscribe to changes
  useEffect(() => {
    updateHardwareStates();

    // Battery listeners
    const batLevelSub = Battery.addBatteryLevelListener(({ batteryLevel }) => {
      if (!isBatterySimulated) {
        setBatteryLevel(batteryLevel);
      }
    });

    const batStateSub = Battery.addBatteryStateListener(({ batteryState }) => {
      if (!isBatterySimulated) {
        setIsCharging(batteryState === Battery.BatteryState.CHARGING || batteryState === Battery.BatteryState.FULL);
      }
    });

    // Network polling (simplified)
    const netInterval = setInterval(() => {
      updateHardwareStates();
    }, 5000);

    // Initial files scan
    refreshLocalFiles();

    return () => {
      batLevelSub.remove();
      batStateSub.remove();
      clearInterval(netInterval);
    };
  }, [updateHardwareStates, isBatterySimulated, isNetworkSimulated, refreshLocalFiles]);

  // Start Sync (Drive -> App Unidirectional)
  const startSync = async () => {
    // 1. Check constraints
    if (!isConnected) {
      setSyncError('No hay conexión a internet. La sincronización requiere estar conectado.');
      return;
    }

    if (batteryLevel < 0.20 && !isCharging) {
      setSyncError('Batería baja (< 20%). Conecta el dispositivo o cárgalo para poder sincronizar.');
      return;
    }

    setIsSyncing(true);
    setSyncProgress(0);
    setSyncError(null);

    const root = getDriveSyncRoot();

    try {
      // Create root folder if missing
      const rootInfo = await FileSystem.getInfoAsync(root);
      if (!rootInfo.exists) {
        await FileSystem.makeDirectoryAsync(root);
      }

      // Download files sequentially
      for (let i = 0; i < FILE_MOCKS.length; i++) {
        const fileMock = FILE_MOCKS[i];
        setCurrentSyncFile(fileMock.name);
        
        // Construct destination paths
        const destUri = root + fileMock.path;
        const destDir = pathDir(destUri);

        // Ensure subfolder exists
        const dirInfo = await FileSystem.getInfoAsync(destDir);
        if (!dirInfo.exists) {
          await FileSystem.makeDirectoryAsync(destDir, { intermediates: true });
        }

        // Simulate network speed / delay for premium feeling
        await new Promise(r => setTimeout(r, 1000));

        // Real File Download (caches locally on device disk)
        console.log(`Downloading ${fileMock.name} to ${destUri}...`);
        await FileSystem.downloadAsync(fileMock.url, destUri);

        const progressPercent = Math.round(((i + 1) / FILE_MOCKS.length) * 100);
        setSyncProgress(progressPercent);
      }

      // Finalize sync
      await refreshLocalFiles();
      setSyncProgress(100);
      setCurrentSyncFile('');
    } catch (e: any) {
      setSyncError(`Error durante la sincronización: ${e.message}`);
    } finally {
      setIsSyncing(false);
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

  // Delete everything (Clear Sync)
  const clearSync = async () => {
    const root = getDriveSyncRoot();
    try {
      const info = await FileSystem.getInfoAsync(root);
      if (info.exists) {
        await FileSystem.deleteAsync(root);
        await FileSystem.makeDirectoryAsync(root);
      }
      await refreshLocalFiles();
    } catch (e) {
      console.error('Error clearing sync directory:', e);
    }
  };

  // Developer Simulation Helpers
  const simulateLowBattery = (enable: boolean) => {
    setIsBatterySimulated(enable);
    if (enable) {
      setBatteryLevel(0.15); // Set to 15% (lower than 20%)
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
        syncProgress,
        currentSyncFile,
        localFiles,
        syncError,
        startSync,
        deleteLocalFile,
        clearSync,
        refreshLocalFiles,
        simulateLowBattery,
        simulateNoInternet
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
