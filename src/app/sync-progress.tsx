import React from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useSync } from '@/context/SyncContext';
import { CustomIcon } from '@/components/CustomIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SyncProgressScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];

  const { isSyncing, syncProgress, currentSyncFile, localFiles } = useSync();

  // Mock sync queue based on our files list
  const queueFiles = [
    { name: 'Presentacion Proyectos 2024 Q1.pdf', size: '120 KB', path: 'Trabajo/' },
    { name: 'Plano_Maestro_Proyectos_2024.jpg', size: '450 KB', path: 'Arquitectura/Revisiones/' },
    { name: 'Notas_Reunion_Proyectos.txt', size: '15 KB', path: 'Documentos/' },
    { name: 'Video_Demostracion_Sync.mp4', size: '8.5 MB', path: 'Videos/' },
    { name: 'Configuracion_Inicial.txt', size: '5 KB', path: '' }
  ];

  // Determine the status of each file in the queue
  const getFileStatus = (fileName: string, index: number) => {
    const isDownloaded = localFiles.some(f => f.name === fileName);
    if (isDownloaded) return 'completed';

    if (isSyncing) {
      if (currentSyncFile === fileName) return 'downloading';
      // If current file is active, files below it are pending
      const activeIdx = queueFiles.findIndex(q => q.name === currentSyncFile);
      if (index > activeIdx) return 'pending';
    }
    return 'idle';
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.outline + '20' }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <CustomIcon name="arrow_back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Cola de Descarga</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Progress Header */}
        <View style={[styles.statusCard, { backgroundColor: colors.card, borderColor: colors.outline + '20' }]}>
          {isSyncing ? (
            <View style={styles.syncingHeader}>
              <ActivityIndicator size="large" color={colors.primary} style={{ marginBottom: 12 }} />
              <Text style={[styles.statusTitle, { color: colors.text }]}>Sincronización en curso</Text>
              <Text style={[styles.statusDesc, { color: colors.textSecondary }]}>
                Descargando archivos desde Google Drive a tu carpeta local.
              </Text>
              <View style={[styles.progressBarBg, { backgroundColor: colors.outline + '20' }]}>
                <View style={[styles.progressBarFill, { width: `${syncProgress}%`, backgroundColor: colors.primary }]} />
              </View>
              <Text style={[styles.percentText, { color: colors.primary }]}>{syncProgress}% Completado</Text>
              <Text style={[styles.speedText, { color: colors.textSecondary }]}>Velocidad estimada: 2.1 MB/s</Text>
            </View>
          ) : (
            <View style={styles.idleHeader}>
              <CustomIcon name="check" size={48} color={colors.secondary} style={{ marginBottom: 12 }} />
              <Text style={[styles.statusTitle, { color: colors.text }]}>Sincronización al día</Text>
              <Text style={[styles.statusDesc, { color: colors.textSecondary }]}>
                Todos los archivos están descargados físicamente y listos para uso offline.
              </Text>
            </View>
          )}
        </View>

        {/* Queue List */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Lista de archivos (Drive → Local)</Text>
        <View style={styles.queueContainer}>
          {queueFiles.map((file, idx) => {
            const status = getFileStatus(file.name, idx);
            let statusIcon = 'cloud';
            let statusColor: string = colors.textSecondary;
            let statusText = 'En la nube';

            if (status === 'completed') {
              statusIcon = 'check';
              statusColor = colors.secondary;
              statusText = 'Descargado local';
            } else if (status === 'downloading') {
              statusIcon = 'download';
              statusColor = colors.primary;
              statusText = 'Descargando...';
            } else if (status === 'pending') {
              statusIcon = 'history';
              statusColor = colors.outline;
              statusText = 'Pendiente';
            }

            return (
              <View 
                key={file.name} 
                style={[
                  styles.queueItem, 
                  { 
                    backgroundColor: status === 'downloading' ? colors.primary + '05' : colors.card,
                    borderColor: status === 'downloading' ? colors.primary : colors.outline + '20'
                  }
                ]}
              >
                <View style={styles.queueItemLeft}>
                  <View style={[styles.fileIconWrapper, { backgroundColor: statusColor + '15' }]}>
                    <CustomIcon name={statusIcon} size={20} color={statusColor} />
                  </View>
                  <View style={styles.fileDetails}>
                    <Text style={[styles.fileName, { color: colors.text }]} numberOfLines={1}>
                      {file.name}
                    </Text>
                    <Text style={[styles.fileMeta, { color: colors.textSecondary }]}>
                      Ruta: /{file.path} • {file.size}
                    </Text>
                  </View>
                </View>
                <View style={styles.queueItemRight}>
                  {status === 'downloading' && (
                    <ActivityIndicator size="small" color={colors.primary} />
                  )}
                  {status !== 'downloading' && (
                    <Text style={[styles.statusLabel, { color: statusColor }]}>{statusText}</Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>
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
  statusCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
  },
  syncingHeader: {
    alignItems: 'center',
    width: '100%',
  },
  idleHeader: {
    alignItems: 'center',
    width: '100%',
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  statusDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  progressBarBg: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  percentText: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  speedText: {
    fontSize: 11,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  queueContainer: {
    gap: 10,
    marginBottom: 40,
  },
  queueItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
  },
  queueItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  fileIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  fileDetails: {
    flex: 1,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '600',
  },
  fileMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  queueItemRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  statusLabel: {
    fontSize: 10,
    fontWeight: 'bold',
  },
});
