import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, Image, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as FileSystem from 'expo-file-system/legacy';
import { CustomIcon } from '@/components/CustomIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { useSync } from '@/context/SyncContext';
import { SafeAreaView } from 'react-native-safe-area-context';

import * as Sharing from 'expo-sharing';
import * as IntentLauncher from 'expo-intent-launcher';
import { Platform } from 'react-native';

export default function FileDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];

  const [textContent, setTextContent] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const { name, path, fullPath, type, size, syncedAt } = params as {
    name: string;
    path: string;
    fullPath: string;
    type: string;
    size: string;
    syncedAt: string;
  };

  // Convert size to human readable format
  const formatSize = (bytesStr: string) => {
    const bytes = parseInt(bytesStr || '0');
    if (bytes === 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Read local file contents offline if it's a text file
  useEffect(() => {
    if (type === 'txt' && fullPath) {
      setLoading(true);
      FileSystem.readAsStringAsync(fullPath)
        .then(content => {
          setTextContent(content);
          setLoading(false);
        })
        .catch(err => {
          console.log('Error reading offline file:', err);
          setTextContent('No se pudo cargar el contenido offline.');
          setLoading(false);
        });
    }
  }, [type, fullPath]);

  const handleOpen = async () => {
    try {
      if (Platform.OS === 'android') {
        const contentUri = await FileSystem.getContentUriAsync(fullPath);
        await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
          data: contentUri,
          flags: 1,
        });
      } else {
        await Sharing.shareAsync(fullPath);
      }
    } catch (e) {
      console.log('Error opening file:', e);
      // Fallback to standard share dialog if intent fails
      try {
        await Sharing.shareAsync(fullPath);
      } catch (e2) {
        Alert.alert('Error', 'No se pudo abrir el archivo.');
      }
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header bar */}
      <View style={[styles.header, { borderBottomColor: colors.outline + '20' }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <CustomIcon name="arrow_back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text maxFontSizeMultiplier={1.4} style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
          Detalle de Archivo
        </Text>
        <TouchableOpacity style={styles.deleteBtn} onPress={handleOpen}>
          <CustomIcon name="download" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* File Preview Card */}
        <View style={[styles.previewCard, { backgroundColor: colors.card, borderColor: colors.outline + '20' }]}>
          {type === 'image' && fullPath ? (
            <Image source={{ uri: fullPath }} style={styles.imagePreview} resizeMode="contain" />
          ) : (
            <View style={styles.iconPreviewWrapper}>
              <CustomIcon name={type} size={80} color={colors.textSecondary} />
            </View>
          )}
        </View>

        {/* Metadata info */}
        <View style={styles.infoSection}>
          <Text maxFontSizeMultiplier={1.4} style={[styles.fileName, { color: colors.text }]}>{name}</Text>
          
          <View style={[styles.metaRow, { borderBottomColor: colors.outline + '10' }]}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.metaLabel, { color: colors.textSecondary }]}>Tamaño</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.metaValue, { color: colors.text }]}>{formatSize(size)}</Text>
          </View>

          <View style={[styles.metaRow, { borderBottomColor: colors.outline + '10' }]}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.metaLabel, { color: colors.textSecondary }]}>Sincronizado</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.metaValue, { color: colors.text }]}>{syncedAt}</Text>
          </View>

          <View style={[styles.metaRow, { borderBottomColor: colors.outline + '10' }]}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.metaLabel, { color: colors.textSecondary }]}>Ubicación local</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.metaValue, { color: colors.primary }]} numberOfLines={1}>
              /Aura DriveSync/{path}
            </Text>
          </View>

          <View style={styles.offlineBadge}>
            <CustomIcon name="check" size={16} color={colors.secondary} />
            <Text maxFontSizeMultiplier={1.4} style={[styles.offlineBadgeText, { color: colors.secondary }]}>
              Disponible Offline (Guardado localmente)
            </Text>
          </View>
        </View>

        {/* Text Content Display */}
        {type === 'txt' && (
          <View style={[styles.contentSection, { backgroundColor: colors.card, borderColor: colors.outline + '20' }]}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.contentTitle, { color: colors.text }]}>Contenido del archivo:</Text>
            {loading ? (
              <Text maxFontSizeMultiplier={1.4} style={{ color: colors.textSecondary }}>Cargando contenido...</Text>
            ) : (
              <Text maxFontSizeMultiplier={1.4} style={[styles.textContent, { color: colors.text }]}>{textContent}</Text>
            )}
          </View>
        )}

        {type === 'pdf' && (
          <View style={[styles.contentSection, { backgroundColor: colors.card, borderColor: colors.outline + '20' }]}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.contentTitle, { color: colors.text }]}>Detalles de Documento PDF:</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.textContent, { color: colors.textSecondary }]}>
              Este documento PDF se encuentra almacenado localmente en tu dispositivo. Puedes abrirlo con el visor de PDF nativo del teléfono haciendo clic en compartir o mediante la app de archivos.
            </Text>
          </View>
        )}

        {type === 'video' && (
          <View style={[styles.contentSection, { backgroundColor: colors.card, borderColor: colors.outline + '20' }]}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.contentTitle, { color: colors.text }]}>Detalles de Video MP4:</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.textContent, { color: colors.textSecondary }]}>
              Este archivo de video MP4 se encuentra descargado en local para reproducción multimedia offline.
            </Text>
          </View>
        )}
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
  deleteBtn: {
    padding: 8,
  },
  content: {
    padding: 20,
  },
  previewCard: {
    height: 220,
    borderRadius: 24,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  iconPreviewWrapper: {
    padding: 20,
  },
  infoSection: {
    marginBottom: 24,
  },
  fileName: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  metaLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '600',
    maxWidth: '60%',
  },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    gap: 8,
  },
  offlineBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  contentSection: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 40,
  },
  contentTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  textContent: {
    fontSize: 14,
    lineHeight: 22,
    fontFamily: 'monospace',
  },
});
