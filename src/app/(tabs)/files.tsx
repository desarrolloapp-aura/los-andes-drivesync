import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Alert, Image, Dimensions, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useSync, LocalFile } from '@/context/SyncContext';
import { CustomIcon } from '@/components/CustomIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import * as Sharing from 'expo-sharing';
import * as IntentLauncher from 'expo-intent-launcher';
import * as FileSystem from 'expo-file-system/legacy';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTour } from '@/context/TourContext';
import { TourOverlay } from '@/components/TourOverlay';

const { width } = Dimensions.get('window');
const GRID_SPACING = 16;
const COLUMN_COUNT = 2;
const ITEM_WIDTH = (width - (GRID_SPACING * (COLUMN_COUNT + 1))) / COLUMN_COUNT;

export default function FilesScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];

  const { localFiles, refreshLocalFiles, deleteLocalFile, isSyncing } = useSync();
  const { currentStep, nextStep, skipTour } = useTour();
  const [currentPath, setCurrentPath] = useState<string>(''); // Empty means root
  const [activeTab, setActiveTab] = useState('Todo');

  useEffect(() => {
    refreshLocalFiles();
  }, [refreshLocalFiles]);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getVisibleFiles = () => {
    return localFiles.filter(file => {
      if (currentPath === '') {
        return !file.path.includes('/');
      } else {
        const parentPath = file.path.substring(0, file.path.lastIndexOf('/'));
        return parentPath === currentPath;
      }
    });
  };

  const handleFolderPress = (item: LocalFile) => {
    setCurrentPath(item.path);
  };

  const getMimeType = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'pdf': return 'application/pdf';
      case 'doc': return 'application/msword';
      case 'docx': return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      case 'xls': return 'application/vnd.ms-excel';
      case 'xlsx': return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      case 'ppt': return 'application/vnd.ms-powerpoint';
      case 'pptx': return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
      case 'jpg': case 'jpeg': return 'image/jpeg';
      case 'png': return 'image/png';
      case 'txt': return 'text/plain';
      case 'mp4': return 'video/mp4';
      default: return '*/*';
    }
  };

  const getFileIconProps = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'pdf': return { name: 'file-pdf-box', color: '#D32F2F', bg: '#FFEBEE', isImage: false }; // Red
      case 'xls': case 'xlsx': return { isImage: true, uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB76qdjOvaZhgKKS-nJ9vDUfvX9FuFz_SKCSZ2Ro096isgmbmo2YkcRGpKTuQzMnHknkzYJ_fKf2QxyJVyp0Fd99Ln5urAPfBvDdhLEv19Dasobd3zngjuUiWlptvzp-hyFF4Z-59snjyaSDVE2pQQFENv59PSViKw_hbyA314Y04sr4sBnVInQOaiE7s81bEv4U-7RNJsjJUquNOcrwVhwEOopmiZmKt-DX97QbRJC6UGeSZcanObM6Ky3eT7on545prA' };
      case 'doc': case 'docx': return { isImage: true, uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAbxWK_OILNy3pgOVz5h7Itqq6crQZ0AQTI2KvJCw91_hjnvlcIhMH-FL5dlmmIIoO2AkrgS13MJLRMf0y51KKTotOLn4A_8C1WVSHqojOAQTD2UoSlYU1jS76lBifWju6lOmJLXAVTlwe9tRgb4AsskFCzRr_ogDc324X6QNoxlGQsYdEhT05qwZpwoQDwDJ9rBNLjicHzyszJBAEGLNIt1yGj7lFbkIPRG-N2WntiX3gy3AsS8VW4tfpfNBaNSi7It9k' };
      case 'ppt': case 'pptx': return { isImage: true, uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDbuu4VqNtqWHEU0wtLcgkm2DJaNXatSXjR3He24sN_XKKn94snpP9TRZ5Yzt0vd71icQovm_wsk_vYHmSwmqz1N0ECrtIHByM06rM3USSQBEBKA6y37tl5D1euw0vugqNrK3VNDeap_MixfKGBvONBRgK1ZGQVq762xwDjLSTU8htVSdDDp-9niRy0guq-ftgfKMxXhu_CreWFhY6NGlZ6adMZR57SA3P592e_kGltXjPtUcG30lJWDJilUvXUH83mL70' };
      case 'txt': return { name: 'file-document-outline', color: '#616161', bg: '#F5F5F5', isImage: false }; // Grey
      default: return { name: 'file-document-outline', color: colors.primary, bg: colors.backgroundElement, isImage: false };
    }
  };

  const handleFilePress = async (item: LocalFile) => {
    try {
      if (Platform.OS === 'android') {
        const contentUri = await FileSystem.getContentUriAsync(item.fullPath);
        const mimeType = getMimeType(item.name);
        await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
          data: contentUri,
          type: mimeType,
          flags: 1,
        });
      } else {
        await Sharing.shareAsync(item.fullPath);
      }
    } catch (e) {
      console.log('Error opening file:', e);
      try {
        await Sharing.shareAsync(item.fullPath);
      } catch (e2) {
        Alert.alert('Error', 'No se pudo abrir el archivo.');
      }
    }
  };

  const handleBackPress = () => {
    if (currentPath.includes('/')) {
      const parent = currentPath.substring(0, currentPath.lastIndexOf('/'));
      setCurrentPath(parent);
    } else {
      setCurrentPath('');
    }
  };

  const handleDeletePress = (item: LocalFile) => {
    Alert.alert(
      'Eliminar archivo',
      `¿Borrar "${item.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            await deleteLocalFile(item.path);
          }
        }
      ]
    );
  };

  const visibleItems = getVisibleFiles();
  const folders = visibleItems.filter(f => f.isDirectory);
  const files = visibleItems.filter(f => !f.isDirectory);

  // Filter files by active tab (dummy logic for visual demo)
  const filteredFiles = files.filter(f => {
    if (activeTab === 'Todo') return true;
    if (activeTab === 'Recientes') return true;
    if (activeTab === 'Imágenes') return f.type === 'image';
    if (activeTab === 'Documentos') return f.type === 'doc' || f.name.endsWith('.pdf') || f.name.endsWith('.txt');
    return true;
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>

      {/* Sync FAB */}
      <View style={styles.fabContainer}>
        <TouchableOpacity style={[styles.fab, { backgroundColor: colors.primary }]} onPress={() => router.push('/(tabs)/home')}>
          <CustomIcon name="sync" size={28} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Navigation Breadcrumb */}
        {currentPath !== '' ? (
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 12 }} onPress={handleBackPress} hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}>
            <CustomIcon name="arrow_back" size={30} color={colors.primary} />
            <Text maxFontSizeMultiplier={1.4} style={{ color: colors.primary, marginLeft: 12, fontSize: 24, fontWeight: 'bold' }} numberOfLines={1}>
              Volver
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={{ height: 4 }} />
        )}

        {/* Header Section */}
        <View style={styles.headerSection}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.headerTitle, { color: colors.text }]}>Mis Archivos</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              {visibleItems.length} elementos locales
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.newFolderBtn, { backgroundColor: colors.primary + '15' }]}
            onPress={() => router.push('/folder-picker')}
          >
            <CustomIcon name="add" size={20} color={colors.primary} />
            <Text maxFontSizeMultiplier={1.0} style={[styles.newFolderText, { color: colors.primary }]}>Nueva carpeta</Text>
          </TouchableOpacity>
        </View>

        {/* Category Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsContainer}>
          {['Todo', 'Recientes', 'Imágenes', 'Documentos', 'Vídeos'].map(tab => {
            const isActive = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[
                  styles.chip,
                  isActive ? { backgroundColor: colors.secondary + '20', borderColor: 'transparent' } : { borderColor: colors.outline + '40', backgroundColor: 'transparent' }
                ]}
              >
                <Text maxFontSizeMultiplier={1.4} style={[
                  styles.chipText,
                  isActive ? { color: colors.secondary, fontWeight: 'bold' } : { color: colors.textSecondary }
                ]}>{tab}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Folder Grid */}
        {folders.length > 0 && (
          <View style={styles.gridContainer}>
            {folders.map(folder => (
              <TouchableOpacity
                key={folder.path}
                style={[styles.folderCard, { backgroundColor: colors.card, borderColor: colors.outline + '20' }]}
                onPress={() => handleFolderPress(folder)}
              >
                <View style={styles.folderHeader}>
                  <CustomIcon name="folder" size={36} color={colors.primary} />
                  <CustomIcon name="check_circle" size={18} color={colors.secondary} />
                </View>
                <View style={styles.folderInfo}>
                  <Text maxFontSizeMultiplier={1.4} style={[styles.folderName, { color: colors.text }]} numberOfLines={1}>{folder.name}</Text>
                  <Text maxFontSizeMultiplier={1.4} style={[styles.folderMeta, { color: colors.textSecondary }]}>Carpeta local</Text>
                </View>
                <TouchableOpacity style={styles.folderMore} onPress={() => router.push({ pathname: '/folder-config', params: { name: folder.name, path: folder.path } })}>
                  <CustomIcon name="more_vert" size={32} color={colors.text} />
                </TouchableOpacity>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Recent Files Section */}
        <View style={styles.recentSection}>
          <View style={styles.recentHeader}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.recentTitle, { color: colors.text }]}>Archivos Recientes</Text>
            <TouchableOpacity>
              <Text maxFontSizeMultiplier={1.4} style={[styles.seeAllText, { color: colors.primary }]}>Ver todos</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.fileList}>
            {filteredFiles.length === 0 ? (
              <Text maxFontSizeMultiplier={1.4} style={{ color: colors.textSecondary, marginTop: 20, textAlign: 'center' }}>No hay archivos aquí.</Text>
            ) : (
              filteredFiles.map(file => {
                const iconProps = getFileIconProps(file.name);
                return (
                  <View key={file.path} style={[styles.fileRow, { backgroundColor: colors.card, borderColor: 'transparent' }]}>
                    <TouchableOpacity style={[styles.fileRowMain, { width: '100%' }]} onPress={() => handleFilePress(file)}>
                      <View style={[styles.fileIconWrapper, { backgroundColor: file.type === 'image' || iconProps.isImage ? 'transparent' : iconProps.bg, overflow: 'hidden' }]}>
                        {file.type === 'image' ? (
                          <Image source={{ uri: `file://${file.fullPath}` }} style={styles.fileImagePreview} />
                        ) : iconProps.isImage ? (
                          <Image source={{ uri: iconProps.uri }} style={{ width: '100%', height: '100%', resizeMode: 'cover' }} />
                        ) : (
                          <MaterialCommunityIcons name={iconProps.name as any} size={28} color={iconProps.color} />
                        )}
                      </View>
                      <View style={styles.fileInfo}>
                        <Text maxFontSizeMultiplier={1.4} style={[styles.fileName, { color: colors.text }]} numberOfLines={1}>{file.name}</Text>
                        <Text maxFontSizeMultiplier={1.4} style={[styles.fileMeta, { color: colors.textSecondary }]}>{file.syncedAt} • {formatSize(file.size)}</Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                );
              })
            )}
          </View>
        </View>

      </ScrollView>

      {currentStep === 3 && (
        <TourOverlay
          step={3}
          totalSteps={6}
          title="Agrega tus carpetas"
          description="Crea nuevas carpetas para mantener tus proyectos ordenados y sincronizados."
          iconName="folder_managed"
          onNext={nextStep}
          onSkip={skipTour}
          bottomOffset={Dimensions.get('window').height - 250}
          pointerDirection="up"
          holeRect={{
            top: 15,
            left: Dimensions.get('window').width - 180,
            width: 155,
            height: 48,
            borderRadius: 24
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: GRID_SPACING,
    paddingTop: 12,
  },
  backBtnText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: 'bold',
  },
  headerSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: GRID_SPACING,
    marginTop: 4,
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '400',
    fontFamily: 'sans-serif',
  },
  headerSubtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  newFolderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    gap: 6,
  },
  newFolderText: {
    fontWeight: '600',
    fontSize: 14,
  },
  chipsContainer: {
    paddingHorizontal: GRID_SPACING,
    gap: 8,
    marginBottom: 24,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    marginRight: 8,
    flexShrink: 0,
  },
  chipText: {
    fontSize: 14,
    flexShrink: 0,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: GRID_SPACING,
    gap: GRID_SPACING,
  },
  folderCard: {
    width: ITEM_WIDTH,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    position: 'relative',
    marginBottom: GRID_SPACING,
  },
  folderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  folderInfo: {
    gap: 4,
  },
  folderName: {
    fontSize: 14,
    fontWeight: '600',
  },
  folderMeta: {
    fontSize: 12,
  },
  folderMore: {
    position: 'absolute',
    top: 40,
    right: 8,
    padding: 8,
  },
  recentSection: {
    marginTop: 24,
    paddingHorizontal: GRID_SPACING,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  recentTitle: {
    fontSize: 20,
    fontWeight: '500',
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '600',
  },
  fileList: {
    gap: 12,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  fileRowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingRight: 8,
  },
  fileIconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  fileImagePreview: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  fileInfo: {
    flex: 1,
    gap: 4,
  },
  fileName: {
    fontSize: 15,
    fontWeight: '600',
  },
  fileMeta: {
    fontSize: 12,
  },
  fileAction: {
    padding: 8,
  },
  fabContainer: {
    position: 'absolute',
    bottom: 24,
    right: 16,
    zIndex: 40,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  }
});
