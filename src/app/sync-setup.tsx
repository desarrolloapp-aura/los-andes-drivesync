import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, Animated, Alert, Dimensions, Image
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { CustomIcon } from '@/components/CustomIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { useSync, SyncFolder } from '@/context/SyncContext';

import { useAuth } from '@/context/AuthContext';
import { fetchDriveFolders, fetchDriveSubfolders, DriveFile, registerWebhook } from '@/services/googleDrive';
import { useTour } from '@/context/TourContext';
import { TourOverlay } from '@/components/TourOverlay';

export default function SyncSetupScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];
  const insets = useSafeAreaInsets();

  const { accessToken } = useAuth();
  const { setSyncFolders, localFiles, startSync, unignorePath } = useSync();
  const { currentStep, nextStep, skipTour } = useTour();
  const [folders, setFolders] = useState<SyncFolder[]>([]);
  const [selectedFolders, setSelectedFolders] = useState<SyncFolder[]>([]);
  const [pathStack, setPathStack] = useState<DriveFile[]>([]);
  const [isLoadingFolders, setIsLoadingFolders] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    async function loadFolders() {
      if (!accessToken) {
        setIsLoadingFolders(false);
        return;
      }
      setIsLoadingFolders(true);
      
      try {
        let driveFiles: DriveFile[];
        if (pathStack.length === 0) {
          driveFiles = await fetchDriveFolders(accessToken);
        } else {
          const current = pathStack[pathStack.length - 1];
          driveFiles = await fetchDriveSubfolders(accessToken, current.id, current.source === 'shared_drive');
        }

        const uiFolders = driveFiles.map(f => {
          const relPath = pathStack.length > 0 ? pathStack.map(p => p.name).join('/') + '/' + f.name : f.name;
          return {
            id: f.id,
            name: f.name,
            mimeType: f.mimeType,
            meta: f.size ? `${(parseInt(f.size)/1024/1024).toFixed(1)} MB` : (f.source === 'shared_drive' ? 'Unidad Compartida' : 'Carpeta de Drive'),
            source: (f.source || (pathStack.length > 0 ? pathStack[pathStack.length - 1].source : 'shared_drive')) as string,
            selected: false,
            relativePath: relPath
          };
        }).sort((a, b) => {
          const aFolder = a.mimeType === 'application/vnd.google-apps.folder';
          const bFolder = b.mimeType === 'application/vnd.google-apps.folder';
          if (aFolder && !bFolder) return -1;
          if (!aFolder && bFolder) return 1;
          return a.name.localeCompare(b.name);
        });
        setFolders(uiFolders);
      } catch (e) {
        console.error('Error fetching folders:', e);
      } finally {
        setIsLoadingFolders(false);
      }
    }
    loadFolders();
  }, [accessToken, pathStack]);
  
  const storageUsedBytes = localFiles.reduce((acc, f) => acc + f.size, 0);
  const storageUsedMB = (storageUsedBytes / (1024 * 1024)).toFixed(1);

  const toggleFolder = (folder: SyncFolder) => {
    setSelectedFolders(prev => {
      const exists = prev.find(f => f.id === folder.id);
      if (exists) {
        return prev.filter(f => f.id !== folder.id);
      } else {
        return [...prev, folder];
      }
    });
  };

  const toggleSelectAll = (listToToggle: SyncFolder[], isSelecting: boolean) => {
    setSelectedFolders(prev => {
      let newSelected = [...prev];
      listToToggle.forEach(folder => {
        const exists = newSelected.find(f => f.id === folder.id);
        if (isSelecting && !exists) {
          newSelected.push(folder);
        } else if (!isSelecting && exists) {
          newSelected = newSelected.filter(f => f.id !== folder.id);
        }
      });
      return newSelected;
    });
  };

  const selectedCount = selectedFolders.length;

  const navigateToFolder = (folder: SyncFolder) => {
    setPathStack([...pathStack, { id: folder.id, name: folder.name, mimeType: 'application/vnd.google-apps.folder', source: folder.source as 'my_drive'|'shared_drive' }]);
  };

  const navigateBack = () => {
    const newStack = [...pathStack];
    newStack.pop();
    setPathStack(newStack);
  };

  const handleNext = async () => {
    if (selectedFolders.length === 0) {
      Alert.alert('Selección', 'Por favor selecciona al menos una carpeta.');
      return;
    }
    
    setIsSaving(true);
    await setSyncFolders(selectedFolders);
    
    // Register webhook for each selected folder and un-blacklist them
    if (accessToken) {
      for (const folder of selectedFolders) {
        if (unignorePath) {
          await unignorePath(folder.relativePath || folder.name);
        }
        await registerWebhook(accessToken, folder.id);
      }
    }
    
    setIsSaving(false);
    router.replace('/(tabs)/home');
    
    // Iniciar sincronización automáticamente
    startSync(selectedFolders);
  };

  const handleCancel = () => {
    router.replace('/(tabs)/home');
  };

  const sharedDriveFolders = folders.filter(f => f.source === 'shared_drive');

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

  const renderFolderList = (list: SyncFolder[], title: string) => {
    if (list.length === 0) return null;
    const allSelected = list.every(f => (f.mimeType !== 'application/vnd.google-apps.folder') || selectedFolders.some(s => s.id === f.id));

    return (
      <View style={{ marginBottom: 24 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, marginTop: 8, paddingHorizontal: 4 }}>
          <Text maxFontSizeMultiplier={1.4} style={[styles.sectionTitle, { color: colors.textSecondary, marginBottom: 0, marginTop: 0, paddingHorizontal: 0 }]}>{title}</Text>
          <TouchableOpacity onPress={() => toggleSelectAll(list.filter(f => f.mimeType === 'application/vnd.google-apps.folder'), !allSelected)}>
            <Text maxFontSizeMultiplier={1.4} style={{ color: colors.primary, fontWeight: '600', fontSize: 14 }}>
              {allSelected ? 'Deseleccionar carpetas' : 'Seleccionar carpetas'}
            </Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.folderList, { borderColor: colors.outline + '30', backgroundColor: colors.card }]}>
          {list.map((folder, index) => {
            const isSelected = selectedFolders.some(s => s.id === folder.id);
            const isFolder = folder.mimeType === 'application/vnd.google-apps.folder';
            const fileIcon = !isFolder ? getFileIcon(folder.name, folder.mimeType) : null;
            return (
              <View key={folder.id}>
                <View style={[styles.folderRow, isSelected && { backgroundColor: colors.primary + '06' }]}>
                  
                  {isFolder ? (
                    <TouchableOpacity
                      style={[
                        styles.checkbox,
                        { borderColor: isSelected ? colors.primary : colors.outline },
                        isSelected && { backgroundColor: colors.primary }
                      ]}
                      onPress={() => toggleFolder(folder)}
                      activeOpacity={0.7}
                    >
                      {isSelected && <CustomIcon name="check" size={14} color="#ffffff" />}
                    </TouchableOpacity>
                  ) : (
                    <View style={{ width: 24, height: 24 }} />
                  )}

                  <TouchableOpacity 
                    style={styles.folderInfoRow} 
                    onPress={isFolder ? () => navigateToFolder(folder) : undefined} 
                    activeOpacity={isFolder ? 0.7 : 1}
                  >
                    <View style={{ width: 26, height: 26, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' }}>
                      {isFolder ? (
                        <CustomIcon name="folder" size={26} color={isSelected ? colors.primary : colors.textSecondary} />
                      ) : fileIcon?.type === 'image' ? (
                        <Image source={{ uri: fileIcon.uri }} style={{ width: '100%', height: '100%', resizeMode: 'contain' }} />
                      ) : (
                        <CustomIcon name={fileIcon?.name || 'insert_drive_file'} size={26} color={fileIcon?.color} />
                      )}
                    </View>
                    <View style={styles.folderInfo}>
                      <Text maxFontSizeMultiplier={1.4} style={[styles.folderName, { color: colors.text }]} numberOfLines={1}>{folder.name}</Text>
                      <Text maxFontSizeMultiplier={1.4} style={[styles.folderMeta, { color: colors.textSecondary }]}>{folder.meta}</Text>
                    </View>
                    {isFolder && <CustomIcon name="chevron_right" size={22} color={colors.outline} />}
                  </TouchableOpacity>
                  
                </View>

                {index < list.length - 1 && (
                  <View style={[styles.divider, { backgroundColor: colors.outline + '25', marginLeft: 64 }]} />
                )}
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={[styles.topBar, { backgroundColor: 'transparent', borderBottomWidth: 0, elevation: 0 }]}>
        <View style={styles.topBarLeft}>
          <Image 
            source={require('../../assets/images/aura-logo.png')} 
            style={{ width: 240, height: 50, resizeMode: 'contain', marginLeft: -60 }}
          />
        </View>
        <View style={[styles.avatar, { backgroundColor: colors.backgroundElement }]}>
          <CustomIcon name="person" size={20} color={colors.primary} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Title Section */}
        <View style={styles.titleSection}>
          <Text maxFontSizeMultiplier={1.4} style={[styles.headline, { color: colors.text }]}>¿Qué quieres sincronizar?</Text>
          <Text maxFontSizeMultiplier={1.4} style={[styles.subheadline, { color: colors.textSecondary }]}>
            Selecciona las carpetas de Google Drive que deseas mantener actualizadas en este equipo.
          </Text>
        </View>

        {/* Storage Summary Card */}
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.outline + '30' }]}>
          <View style={[styles.summaryIcon, { backgroundColor: colors.primary + '15' }]}>
            <CustomIcon name="storage" size={28} color={colors.primary} />
          </View>
          <View>
            <Text maxFontSizeMultiplier={1.4} style={[styles.summaryTitle, { color: colors.primary }]}>Almacenamiento Local</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.summaryMeta, { color: colors.textSecondary }]}>{storageUsedMB} MB usados localmente</Text>
          </View>
        </View>

        {/* Folder Lists */}
        {pathStack.length > 0 && (
          <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16, marginTop: 16, paddingHorizontal: 16 }} onPress={pathStack.length > 0 ? navigateBack : () => router.back()} hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}>
            <CustomIcon name="arrow_back" size={30} color={colors.text} />
            {pathStack.length > 0 && (
              <Text maxFontSizeMultiplier={1.4} style={{ color: colors.text, marginLeft: 12, fontSize: 24, fontWeight: 'bold' }} numberOfLines={1}>
                Volver
              </Text>
            )}
          </TouchableOpacity>
        )}

        {isLoadingFolders ? (
          <View style={{ padding: 32, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text maxFontSizeMultiplier={1.4} style={{ marginTop: 12, color: colors.textSecondary }}>Cargando carpetas...</Text>
          </View>
        ) : folders.length === 0 ? (
          <View style={{ padding: 32, alignItems: 'center' }}>
            <Text maxFontSizeMultiplier={1.4} style={{ color: colors.textSecondary }}>No hay carpetas aquí.</Text>
          </View>
        ) : (
          <>
            {pathStack.length === 0 ? (
              renderFolderList(sharedDriveFolders, 'Unidades Compartidas')
            ) : (
              renderFolderList(folders, 'Contenido')
            )}
          </>
        )}
      </ScrollView>

      {/* Bottom Action Bar */}
      <View style={[styles.bottomBar, { backgroundColor: colors.card, borderTopColor: colors.outline + '30', paddingBottom: Math.max(32, 16 + insets.bottom) }]}>
        <Text maxFontSizeMultiplier={1.4} style={[styles.selectionCount, { color: colors.textSecondary }]}>
          {selectedCount} carpeta{selectedCount !== 1 ? 's' : ''} seleccionada{selectedCount !== 1 ? 's' : ''}
        </Text>
        <View style={styles.bottomButtons}>
          <TouchableOpacity
            style={[styles.cancelBtn, { borderColor: colors.outline }]}
            onPress={handleCancel}
            disabled={isSaving}
          >
            <Text maxFontSizeMultiplier={1.4} style={[styles.cancelBtnText, { color: colors.primary }]}>Cancelar</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.nextBtn, { backgroundColor: colors.primary, opacity: isSaving ? 0.8 : 1 }]}
            onPress={handleNext}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text maxFontSizeMultiplier={1.4} style={styles.nextBtnText}>Siguiente</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {currentStep === 1 && (
        <TourOverlay
          step={1}
          totalSteps={6}
          title="¡Bienvenido a Aura DriveSync!"
          description="Tus archivos de Google Drive ahora están siempre contigo. Para empezar, selecciona las carpetas que deseas mantener actualizadas en este equipo."
          iconName="rocket_launch"
          onNext={nextStep}
          onSkip={skipTour}
          topOffset={180}
          pointerDirection="down"
          holeRect={{ top: 340, left: 16, width: Dimensions.get('window').width - 32, height: 290 }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topBarTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    marginTop: 8,
    paddingHorizontal: 4,
  },
  titleSection: {
    paddingVertical: 32,
  },
  headline: {
    fontSize: 28,
    fontWeight: '400',
    marginBottom: 8,
  },
  subheadline: {
    fontSize: 16,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
    gap: 16,
  },
  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  summaryMeta: {
    fontSize: 13,
  },
  folderList: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  folderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 16,
    minHeight: 72,
  },
  folderInfoRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  folderInfo: {
    flex: 1,
  },
  folderName: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  folderMeta: {
    fontSize: 12,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  moreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    marginTop: 8,
  },
  moreBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    paddingBottom: 32,
    gap: 8,
  },
  selectionCount: {
    fontSize: 12,
    marginBottom: 4,
  },
  bottomButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  nextBtn: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 12,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  nextBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});
