import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSync } from '@/context/SyncContext';
import { CustomIcon } from '@/components/CustomIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function FolderConfigScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];

  const folderName = (params.name as string) || 'Trabajo';
  const folderPath = (params.path as string) || folderName;
  const { deleteLocalFile, selectedDriveFolders, setSyncFolders, ignorePath } = useSync();

  const handleDelete = () => {
    Alert.alert(
      'Eliminar carpeta local',
      `¿Estás seguro de que quieres eliminar "${folderName}" y todo su contenido descargado? Esto no lo borrará de Google Drive.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Eliminar', 
          style: 'destructive', 
          onPress: async () => {
            if (selectedDriveFolders && setSyncFolders) {
              const newList = selectedDriveFolders.filter(f => f.relativePath !== folderPath && f.name !== folderName);
              await setSyncFolders(newList);
            }
            await ignorePath(folderPath);
            await deleteLocalFile(folderPath);
            router.back();
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.outline + '20' }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <CustomIcon name="arrow_back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text maxFontSizeMultiplier={1.4} style={[styles.headerTitle, { color: colors.text }]}>Reglas de Carpeta</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Info card */}
        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.outline + '15' }]}>
          <CustomIcon name="folder" size={36} color={colors.primary} />
          <View style={styles.infoTextContainer}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.folderNameText, { color: colors.text }]}>{folderName}</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.folderDescText, { color: colors.textSecondary }]}>Carpeta almacenada en tu dispositivo.</Text>
          </View>
        </View>

        {/* Explanation Card */}
        <Text maxFontSizeMultiplier={1.4} style={[styles.sectionTitle, { color: colors.text }]}>Información</Text>
        <View style={[styles.explanationCard, { backgroundColor: colors.card, borderColor: colors.outline + '15' }]}>
          <View style={styles.explanationRow}>
            <View style={[styles.iconBox, { backgroundColor: colors.primary + '15' }]}>
              <CustomIcon name="cloud_done" size={24} color={colors.primary} />
            </View>
            <View style={styles.explanationTextContainer}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.explanationTitle, { color: colors.text }]}>Seguro en la Nube</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.explanationDesc, { color: colors.textSecondary }]}>
                Tus archivos originales están respaldados en Google Drive. Ningún cambio local los afectará.
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.outline + '20' }]} />

          <View style={styles.explanationRow}>
            <View style={[styles.iconBox, { backgroundColor: colors.secondary + '15' }]}>
              <CustomIcon name="storage" size={24} color={colors.secondary} />
            </View>
            <View style={styles.explanationTextContainer}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.explanationTitle, { color: colors.text }]}>Gestión de Espacio</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.explanationDesc, { color: colors.textSecondary }]}>
                Si necesitas liberar memoria, puedes eliminar los archivos descargados. La carpeta principal seguirá visible en la sección de sincronización.
              </Text>
            </View>
          </View>
        </View>

        <View style={{ flex: 1, minHeight: 32 }} />

        {/* Delete button */}
        <TouchableOpacity style={[styles.deleteBtn, { backgroundColor: colors.error + '15', borderColor: colors.error }]} onPress={handleDelete}>
          <CustomIcon name="delete" size={20} color={colors.error} />
          <Text maxFontSizeMultiplier={1.4} style={[styles.deleteBtnText, { color: colors.error }]}>Eliminar Carpeta Local</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 56,
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  content: {
    padding: 16,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 24,
    gap: 16,
  },
  infoTextContainer: {
    flex: 1,
  },
  folderNameText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  folderDescText: {
    fontSize: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 10,
    marginLeft: 4,
  },
  explanationCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
  },
  explanationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  explanationTextContainer: {
    flex: 1,
  },
  explanationTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  explanationDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  divider: {
    height: 1,
    marginVertical: 12,
    marginLeft: 64,
  },
  deleteBtn: {
    flexDirection: 'row',
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    marginBottom: 40,
    gap: 8,
  },
  deleteBtnText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});
