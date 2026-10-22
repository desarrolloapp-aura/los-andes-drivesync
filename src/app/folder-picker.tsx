import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { useSync } from '@/context/SyncContext';
import * as FileSystem from 'expo-file-system/legacy';
import { fetchDriveFolders, fetchDriveSubfolders, DriveFile, registerWebhook } from '@/services/googleDrive';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { CustomIcon } from '@/components/CustomIcon';

export default function FolderPickerScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];
  const { accessToken } = useAuth();
  const insets = useSafeAreaInsets();

  const [folders, setFolders] = useState<DriveFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pathStack, setPathStack] = useState<DriveFile[]>([]);

  useEffect(() => {
    if (accessToken) {
      loadFolders();
    } else {
      setError('No autenticado. Por favor, inicia sesión.');
      setLoading(false);
    }
  }, [accessToken, pathStack]);

  const loadFolders = async () => {
    setLoading(true);
    setError('');
    try {
      let data;
      if (pathStack.length === 0) {
        data = await fetchDriveFolders(accessToken!);
      } else {
        const currentFolder = pathStack[pathStack.length - 1];
        data = await fetchDriveSubfolders(accessToken!, currentFolder.id, currentFolder.source === 'shared_drive');
      }
      if (data) {
        data.sort((a, b) => {
          const aFolder = a.mimeType === 'application/vnd.google-apps.folder';
          const bFolder = b.mimeType === 'application/vnd.google-apps.folder';
          if (aFolder && !bFolder) return -1;
          if (!aFolder && bFolder) return 1;
          return a.name.localeCompare(b.name);
        });
      }
      setFolders(data || []);
    } catch (e) {
      setError('Error al cargar carpetas. Revisa tu conexión y credenciales.');
    } finally {
      setLoading(false);
    }
  };

  const navigateToFolder = (folder: DriveFile) => {
    setPathStack([...pathStack, folder]);
  };

  const navigateBack = () => {
    const newStack = [...pathStack];
    newStack.pop();
    setPathStack(newStack);
  };

  const { selectedDriveFolders, setSyncFolders, startSync, refreshLocalFiles, getDriveSyncRoot, isPaused, togglePause, unignorePath } = useSync();

  const handleSelectFolder = (folder: DriveFile) => {
    Alert.alert(
      'Añadir Carpeta',
      `¿Deseas agregar y sincronizar la carpeta "${folder.name}" a tu dispositivo?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Aceptar',
          onPress: async () => {
            const relPath = pathStack.length > 0 ? pathStack.map(p => p.name).join('/') + '/' + folder.name : folder.name;
            const newFolder = {
              id: folder.id,
              name: folder.name,
              source: folder.source || 'shared_drive',
              meta: 'Añadida manualmente',
              selected: true,
              relativePath: relPath
            };

            const exists = selectedDriveFolders.find(f => f.id === folder.id);
            let newList = selectedDriveFolders;

            if (!exists) {
              newList = [...selectedDriveFolders, newFolder];
              await setSyncFolders(newList);
              await unignorePath(relPath);
              
              try {
                const root = getDriveSyncRoot();
                const folderDir = root + relPath;
                const dirInfo = await FileSystem.getInfoAsync(folderDir);
                if (!dirInfo.exists) {
                  await FileSystem.makeDirectoryAsync(folderDir, { intermediates: true });
                }
                await refreshLocalFiles();
              } catch (e) {
                console.log('Error creating initial folder:', e);
              }

              // Trigger sync
              startSync(newList);
              
              // Register webhook (requires the root driveId for Shared Drives)
              if (accessToken) {
                const driveId = pathStack.length > 0 ? pathStack[0].id : folder.id;
                await registerWebhook(accessToken, driveId);
              }
            }
            router.replace('/(tabs)/home');
          }
        }
      ]
    );
  };

  const getFileIcon = (fileName: string, mimeType?: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    const isDoc = ext === 'doc' || ext === 'docx' || mimeType === 'application/vnd.google-apps.document';
    const isXls = ext === 'xls' || ext === 'xlsx' || mimeType === 'application/vnd.google-apps.spreadsheet';
    const isPpt = ext === 'ppt' || ext === 'pptx' || mimeType === 'application/vnd.google-apps.presentation';
    const isPdf = ext === 'pdf' || mimeType === 'application/pdf';
    
    if (isXls) return { type: 'image', uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB76qdjOvaZhgKKS-nJ9vDUfvX9FuFz_SKCSZ2Ro096isgmbmo2YkcRGpKTuQzMnHknkzYJ_fKf2QxyJVyp0Fd99Ln5urAPfBvDdhLEv19Dasobd3zngjuUiWlptvzp-hyFF4Z-59snjyaSDVE2pQQFENv59PSViKw_hbyA314Y04sr4sBnVInQOaiE7s81bEv4U-7RNJsjJUquNOcrwVhwEOopmiZmKt-DX97QbRJC6UGeSZcanObM6Ky3eT7on545prA' };
    if (isDoc) return { type: 'image', uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAbxWK_OILNy3pgOVz5h7Itqq6crQZ0AQTI2KvJCw91_hjnvlcIhMH-FL5dlmmIIoO2AkrgS13MJLRMf0y51KKTotOLn4A_8C1WVSHqojOAQTD2UoSlYU1jS76lBifWju6lOmJLXAVTlwe9tRgb4AsskFCzRr_ogDc324X6QNoxlGQsYdEhT05qwZpwoQDwDJ9rBNLjicHzyszJBAEGLNIt1yGj7lFbkIPRG-N2WntiX3gy3AsS8VW4tfpfNBaNSi7It9k' };
    if (isPpt) return { type: 'image', uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDbuu4VqNtqWHEU0wtLcgkm2DJaNXatSXjR3He24sN_XKKn94snpP9TRZ5Yzt0vd71icQovm_wsk_vYHmSwmqz1N0ECrtIHByM06rM3USSQBEBKA6y37tl5D1euw0vugqNrK3VNDeap_MixfKGBvONBRgK1ZGQVq762xwDjLSTU8htVSdDDp-9niRy0guq-ftgfKMxXhu_CreWFhY6NGlZ6adMZR57SA3P592e_kGltXjPtUcG30lJWDJilUvXUH83mL70' };
    if (isPdf) return { type: 'icon', name: 'picture-as-pdf', color: '#D32F2F' };
    return { type: 'icon', name: 'insert_drive_file', color: colors.textSecondary };
  };

  const renderFolder = ({ item }: { item: DriveFile }) => {
    const isSelected = !!selectedDriveFolders.find(f => f.id === item.id);
    const isFolder = item.mimeType === 'application/vnd.google-apps.folder';
    const fileIcon = !isFolder ? getFileIcon(item.name, item.mimeType) : null;
    
    return (
      <View style={[styles.folderItem, { borderBottomColor: colors.outline + '20' }]}>
        <TouchableOpacity 
          style={styles.folderMainArea} 
          onPress={isFolder ? () => navigateToFolder(item) : undefined}
          activeOpacity={isFolder ? 0.7 : 1}
        >
          <View style={[styles.iconWrapper, { backgroundColor: isFolder ? colors.primary + '15' : 'transparent', overflow: 'hidden' }]}>
            {isFolder ? (
              <CustomIcon name="folder" size={28} color={colors.primary} />
            ) : fileIcon?.type === 'image' ? (
              <Image source={{ uri: fileIcon.uri }} style={{ width: 28, height: 28, resizeMode: 'contain' }} />
            ) : (
              <CustomIcon name={fileIcon?.name || 'insert_drive_file'} size={28} color={fileIcon?.color} />
            )}
          </View>
          <Text maxFontSizeMultiplier={1.4} style={[styles.folderName, { color: colors.text }]} numberOfLines={1}>{item.name}</Text>
          {isFolder && <CustomIcon name="chevron_right" size={24} color={colors.textSecondary} style={{ marginRight: 8 }} />}
        </TouchableOpacity>
        
        {isFolder ? (
          <TouchableOpacity
            style={[styles.selectButton, { backgroundColor: isSelected ? colors.primary : colors.backgroundElement }]}
            onPress={() => handleSelectFolder(item)}
            disabled={isSelected}
          >
            <CustomIcon name={isSelected ? "check" : "add"} size={20} color={isSelected ? '#ffffff' : colors.text} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.outline + '20', paddingTop: insets.top + 16 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingBottom: pathStack.length === 0 ? 12 : 0 }}>
          <TouchableOpacity style={styles.backButton} onPress={pathStack.length > 0 ? navigateBack : () => router.back()} hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}>
            <CustomIcon name="arrow_back" size={30} color={colors.text} />
            {pathStack.length > 0 && (
              <Text maxFontSizeMultiplier={1.4} style={[styles.title, { color: colors.text, marginLeft: 12, fontSize: 24, fontWeight: 'bold' }]} numberOfLines={1}>
                Volver
              </Text>
            )}
          </TouchableOpacity>
        </View>
        {pathStack.length === 0 && (
          <View>
            <Text maxFontSizeMultiplier={1.4} style={[styles.title, { color: colors.text, fontSize: 24 }]}>Carpetas de Google Drive</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.subtitle, { color: colors.textSecondary }]}>Entra o selecciona una para sincronizar</Text>
          </View>
        )}
      </View>
      
      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      ) : error ? (
        <View style={styles.centerContainer}>
          <CustomIcon name="error_outline" size={48} color={colors.error} />
          <Text maxFontSizeMultiplier={1.4} style={[styles.errorText, { color: colors.error }]}>{error}</Text>
        </View>
      ) : folders.length === 0 ? (
        <View style={styles.centerContainer}>
          <CustomIcon name="cloud_off" size={48} color={colors.textSecondary} />
          <Text maxFontSizeMultiplier={1.4} style={[styles.emptyText, { color: colors.textSecondary }]}>No se encontraron carpetas en tu Drive.</Text>
        </View>
      ) : (
        <FlatList
          data={folders}
          keyExtractor={item => item.id}
          renderItem={renderFolder}
          contentContainerStyle={{ paddingBottom: 40 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  loader: {
    marginTop: 40,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    marginTop: 16,
    textAlign: 'center',
    fontSize: 16,
  },
  emptyText: {
    marginTop: 16,
    textAlign: 'center',
    fontSize: 16,
  },
  folderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  folderMainArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  iconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  folderName: {
    flex: 1,
    marginLeft: 16,
    marginRight: 8,
    fontSize: 16,
    fontWeight: '500',
  },
  selectButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  }
});
