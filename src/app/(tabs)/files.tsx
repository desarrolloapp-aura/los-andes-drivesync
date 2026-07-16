import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Alert, Image, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSync, LocalFile } from '@/context/SyncContext';
import { CustomIcon } from '@/components/CustomIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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

  const handleFilePress = (item: LocalFile) => {
    router.push({
      pathname: '/file-detail',
      params: { 
        name: item.name, 
        path: item.path,
        fullPath: item.fullPath,
        type: item.type,
        size: item.size.toString(),
        syncedAt: item.syncedAt || ''
      }
    });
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
        {currentPath !== '' && (
          <TouchableOpacity style={styles.backBtn} onPress={handleBackPress}>
            <CustomIcon name="arrow_back" size={20} color={colors.primary} />
            <Text style={[styles.backBtnText, { color: colors.primary }]}>Volver: {currentPath}</Text>
          </TouchableOpacity>
        )}

        {/* Header Section */}
        <View style={styles.headerSection}>
          <View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Mis Archivos</Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              {visibleItems.length} elementos locales
            </Text>
          </View>
          <TouchableOpacity 
            style={[styles.newFolderBtn, { backgroundColor: colors.primary + '15' }]}
            onPress={() => router.push('/folder-picker')}
          >
            <CustomIcon name="create_new_folder" size={20} color={colors.primary} />
            <Text style={[styles.newFolderText, { color: colors.primary }]}>Nueva carpeta</Text>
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
                <Text style={[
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
                  <Text style={[styles.folderName, { color: colors.text }]} numberOfLines={1}>{folder.name}</Text>
                  <Text style={[styles.folderMeta, { color: colors.textSecondary }]}>Carpeta local</Text>
                </View>
                <TouchableOpacity style={styles.folderMore} onPress={() => router.push({ pathname: '/folder-config', params: { name: folder.name } })}>
                  <CustomIcon name="more_vert" size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Recent Files Section */}
        <View style={styles.recentSection}>
          <View style={styles.recentHeader}>
            <Text style={[styles.recentTitle, { color: colors.text }]}>Archivos Recientes</Text>
            <TouchableOpacity>
              <Text style={[styles.seeAllText, { color: colors.primary }]}>Ver todos</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.fileList}>
            {filteredFiles.length === 0 ? (
              <Text style={{ color: colors.textSecondary, marginTop: 20, textAlign: 'center' }}>No hay archivos aquí.</Text>
            ) : (
              filteredFiles.map(file => (
                <View key={file.path} style={[styles.fileRow, { backgroundColor: colors.card, borderColor: 'transparent' }]}>
                  <TouchableOpacity style={styles.fileRowMain} onPress={() => handleFilePress(file)}>
                    <View style={[styles.fileIconWrapper, { backgroundColor: colors.backgroundElement }]}>
                      {file.type === 'image' ? (
                        <Image source={{ uri: `file://${file.fullPath}` }} style={styles.fileImagePreview} />
                      ) : (
                        <CustomIcon name="description" size={24} color={colors.primary} />
                      )}
                    </View>
                    <View style={styles.fileInfo}>
                      <Text style={[styles.fileName, { color: colors.text }]} numberOfLines={1}>{file.name}</Text>
                      <Text style={[styles.fileMeta, { color: colors.textSecondary }]}>{file.syncedAt} • {formatSize(file.size)}</Text>
                    </View>
                  </TouchableOpacity>
                  
                  <TouchableOpacity style={styles.fileAction} onPress={() => handleDeletePress(file)}>
                    <CustomIcon name="delete" size={20} color={colors.error + 'aa'} />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        </View>

      </ScrollView>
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
    alignItems: 'flex-end',
    paddingHorizontal: GRID_SPACING,
    marginTop: 16,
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
  },
  chipText: {
    fontSize: 14,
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
    top: 12,
    right: 12,
    padding: 4,
    opacity: 0.6,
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
