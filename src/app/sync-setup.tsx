import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, Animated
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { CustomIcon } from '@/components/CustomIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { useSync } from '@/context/SyncContext';

// Mock folders — se reemplazan con los reales de la API de Drive en producción
const MOCK_FOLDERS = [
  { id: '1', name: 'Proyectos 2024', meta: '2.4 GB • 154 archivos', selected: true },
  { id: '2', name: 'Diseños UI/UX', meta: '850 MB • 42 archivos', selected: true },
  { id: '3', name: 'Fotos de Equipo', meta: '5.1 GB • 1,203 archivos', selected: false },
  { id: '4', name: 'Documentación Legal', meta: '120 MB • 15 archivos', selected: false },
  { id: '5', name: 'Facturas 2024', meta: '340 MB • 87 archivos', selected: false },
];

export default function SyncSetupScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];

  const [folders, setFolders] = useState(MOCK_FOLDERS);
  const [isSaving, setIsSaving] = useState(false);
  
  const { localFiles } = useSync();
  const storageUsedBytes = localFiles.reduce((acc, f) => acc + f.size, 0);
  const storageUsedMB = (storageUsedBytes / (1024 * 1024)).toFixed(1);

  const toggleFolder = (id: string) => {
    setFolders(prev =>
      prev.map(f => f.id === id ? { ...f, selected: !f.selected } : f)
    );
  };

  const selectedCount = folders.filter(f => f.selected).length;

  const handleNext = async () => {
    setIsSaving(true);
    // Simular guardado de configuración
    await new Promise(r => setTimeout(r, 1200));
    setIsSaving(false);
    router.replace('/(tabs)/home');
  };

  const handleCancel = () => {
    router.back();
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={[styles.topBar, { backgroundColor: colors.card, borderBottomColor: colors.outline + '30' }]}>
        <View style={styles.topBarLeft}>
          <CustomIcon name="cloud_sync" size={24} color={colors.primary} />
          <Text style={[styles.topBarTitle, { color: colors.primary }]}>DriveSync</Text>
        </View>
        <View style={[styles.avatar, { backgroundColor: colors.backgroundElement }]}>
          <CustomIcon name="person" size={20} color={colors.primary} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Title Section */}
        <View style={styles.titleSection}>
          <Text style={[styles.headline, { color: colors.text }]}>¿Qué quieres sincronizar?</Text>
          <Text style={[styles.subheadline, { color: colors.textSecondary }]}>
            Selecciona las carpetas de Google Drive que deseas mantener actualizadas en este equipo.
          </Text>
        </View>

        {/* Storage Summary Card */}
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.outline + '30' }]}>
          <View style={[styles.summaryIcon, { backgroundColor: colors.primary + '15' }]}>
            <CustomIcon name="storage" size={28} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.summaryTitle, { color: colors.primary }]}>Almacenamiento Local</Text>
            <Text style={[styles.summaryMeta, { color: colors.textSecondary }]}>{storageUsedMB} MB usados localmente</Text>
          </View>
        </View>

        {/* Folder List */}
        <View style={[styles.folderList, { borderColor: colors.outline + '30', backgroundColor: colors.card }]}>
          {folders.map((folder, index) => (
            <View key={folder.id}>
              <TouchableOpacity
                style={[styles.folderRow, folder.selected && { backgroundColor: colors.primary + '06' }]}
                onPress={() => toggleFolder(folder.id)}
                activeOpacity={0.7}
              >
                {/* Checkbox */}
                <View style={[
                  styles.checkbox,
                  { borderColor: folder.selected ? colors.primary : colors.outline },
                  folder.selected && { backgroundColor: colors.primary }
                ]}>
                  {folder.selected && <CustomIcon name="check" size={14} color="#ffffff" />}
                </View>

                {/* Folder Icon */}
                <CustomIcon name="folder" size={26} color={folder.selected ? colors.primary : colors.textSecondary} />

                {/* Folder Info */}
                <View style={styles.folderInfo}>
                  <Text style={[styles.folderName, { color: colors.text }]}>{folder.name}</Text>
                  <Text style={[styles.folderMeta, { color: colors.textSecondary }]}>{folder.meta}</Text>
                </View>

                <CustomIcon name="chevron_right" size={22} color={colors.outline} />
              </TouchableOpacity>

              {index < folders.length - 1 && (
                <View style={[styles.divider, { backgroundColor: colors.outline + '25', marginLeft: 80 }]} />
              )}
            </View>
          ))}
        </View>

        {/* Ver más */}
        <TouchableOpacity style={styles.moreBtn}>
          <CustomIcon name="add" size={20} color={colors.primary} />
          <Text style={[styles.moreBtnText, { color: colors.primary }]}>Ver más carpetas</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Bottom Action Bar */}
      <View style={[styles.bottomBar, { backgroundColor: colors.card, borderTopColor: colors.outline + '30' }]}>
        <Text style={[styles.selectionCount, { color: colors.textSecondary }]}>
          {selectedCount} carpeta{selectedCount !== 1 ? 's' : ''} seleccionada{selectedCount !== 1 ? 's' : ''}
        </Text>
        <View style={styles.bottomButtons}>
          <TouchableOpacity
            style={[styles.cancelBtn, { borderColor: colors.outline }]}
            onPress={handleCancel}
            disabled={isSaving}
          >
            <Text style={[styles.cancelBtnText, { color: colors.primary }]}>Cancelar</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.nextBtn, { backgroundColor: colors.primary, opacity: isSaving ? 0.8 : 1 }]}
            onPress={handleNext}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={styles.nextBtnText}>Siguiente</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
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
    lineHeight: 24,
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
  checkbox: {
    width: 22,
    height: 22,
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
    height: 44,
    borderRadius: 22,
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
    height: 44,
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
