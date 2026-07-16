import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Switch, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useSync } from '@/context/SyncContext';
import { CustomIcon } from '@/components/CustomIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';

export default function HomeScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];

  const {
    isConnected,
    batteryLevel,
    isCharging,
    isSyncing,
    syncProgress,
    currentSyncFile,
    localFiles,
    syncError,
    startSync,
    clearSync,
    simulateLowBattery,
    simulateNoInternet
  } = useSync();

  const isBatteryLow = batteryLevel < 0.20 && !isCharging;
  const cannotSync = isBatteryLow || !isConnected;

  const storageUsed = localFiles.reduce((acc, f) => acc + f.size, 0);
  const storageUsedMB = (storageUsed / (1024 * 1024)).toFixed(2);

  const storageUsedGB = (storageUsed / (1024 * 1024 * 1024)).toFixed(2);

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.contentContainer}>
      {/* Constraints Warning Banner */}
      {!isConnected && (
        <View style={[styles.warningBanner, { backgroundColor: colors.error + '15', borderColor: colors.error }]}>
          <CustomIcon name="wifi_off" size={20} color={colors.error} />
          <Text style={[styles.warningText, { color: colors.error }]}>Sincronización deshabilitada: Sin conexión a internet</Text>
        </View>
      )}

      {isBatteryLow && (
        <View style={[styles.warningBanner, { backgroundColor: colors.error + '15', borderColor: colors.error }]}>
          <CustomIcon name="battery_alert" size={20} color={colors.error} />
          <Text style={[styles.warningText, { color: colors.error }]}>
            Sincronización bloqueada: Batería baja ({(batteryLevel * 100).toFixed(0)}% {'<'} 20%)
          </Text>
        </View>
      )}

      {isCharging && (
        <View style={[styles.infoBanner, { backgroundColor: colors.secondary + '15', borderColor: colors.secondary }]}>
          <CustomIcon name="battery_charging_full" size={20} color={colors.secondary} />
          <Text style={[styles.infoText, { color: colors.secondary }]}>
            Dispositivo cargando ({Math.floor(batteryLevel * 100)}%). Bloqueo de energía desactivado.
          </Text>
        </View>
      )}

      {/* Main Sync Button Section */}
      <View style={styles.syncCard}>
        <Text style={[styles.syncHeader, { color: colors.textSecondary }]}>Sincronización Unidireccional (Drive → App)</Text>
        
        <TouchableOpacity
          style={[
            styles.syncButton,
            {
              backgroundColor: cannotSync ? colors.outline + '40' : colors.primary,
            }
          ]}
          disabled={cannotSync || isSyncing}
          onPress={startSync}
        >
          {isSyncing ? (
            <ActivityIndicator size="large" color="#ffffff" />
          ) : (
            <View style={styles.syncButtonInner}>
              <CustomIcon name="cloud_sync" size={48} color="#ffffff" />
            </View>
          )}
        </TouchableOpacity>

        {isSyncing ? (
          <View style={styles.progressContainer}>
            <Text style={[styles.syncingText, { color: colors.text }]}>Sincronizando archivos...</Text>
            <Text style={[styles.fileProgressText, { color: colors.textSecondary }]} numberOfLines={1}>
              {currentSyncFile}
            </Text>
            <View style={[styles.progressBarBg, { backgroundColor: colors.outline + '20' }]}>
              <View style={[styles.progressBarFill, { width: `${syncProgress}%`, backgroundColor: colors.primary }]} />
            </View>
            <Text style={[styles.percentText, { color: colors.primary }]}>{syncProgress}% completado</Text>
            
            <TouchableOpacity style={styles.viewProgressBtn} onPress={() => router.push('/sync-progress')}>
              <Text style={{ color: colors.primary, fontWeight: '600' }}>Ver detalles de la cola</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.idleContainer}>
            <Text style={[styles.syncStatusText, { color: colors.text }]}>
              {cannotSync ? 'Sincronización Bloqueada' : 'Listo para sincronizar'}
            </Text>
            <Text style={[styles.syncStatusDesc, { color: colors.textSecondary }]}>
              {cannotSync 
                ? 'Resuelve el estado de la batería o de la red para sincronizar.'
                : 'Presiona el botón para descargar los archivos desde Google Drive.'}
            </Text>
          </View>
        )}

        {syncError && <Text style={[styles.errorText, { color: colors.error }]}>{syncError}</Text>}
      </View>

      {/* Local Storage Status - Real data from device */}
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <View style={styles.cardHeader}>
          <CustomIcon name="folder" size={24} color={colors.secondary} />
          <Text style={[styles.cardHeaderTitle, { color: colors.text }]}>Almacenamiento Local (Offline)</Text>
        </View>
        <Text style={[styles.localFilesInfo, { color: colors.text }]}>
          Archivos sincronizados: <Text style={{ fontWeight: 'bold' }}>{localFiles.filter(f => !f.isDirectory).length}</Text>
        </Text>
        <Text style={[styles.localFilesInfo, { color: colors.text }]}>
          Espacio ocupado localmente: <Text style={{ fontWeight: 'bold' }}>{storageUsedGB} GB</Text>
        </Text>
        
        {localFiles.length > 0 && (
          <TouchableOpacity style={[styles.clearButton, { borderColor: colors.error }]} onPress={clearSync}>
            <CustomIcon name="delete" size={16} color={colors.error} />
            <Text style={[styles.clearButtonText, { color: colors.error }]}>Eliminar archivos locales</Text>
          </TouchableOpacity>
        )}
      </View>



      {/* Spacer to avoid tab overlap */}
      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    gap: 16,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  warningText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  infoText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  syncCard: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
    borderRadius: 24,
    backgroundColor: 'transparent',
  },
  syncHeader: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 24,
    textAlign: 'center',
  },
  syncButton: {
    width: 140,
    height: 140,
    borderRadius: 70,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  syncButtonInner: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressContainer: {
    marginTop: 24,
    alignItems: 'center',
    width: '100%',
  },
  syncingText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  fileProgressText: {
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  progressBarBg: {
    width: '85%',
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  percentText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  viewProgressBtn: {
    marginTop: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  idleContainer: {
    marginTop: 24,
    alignItems: 'center',
  },
  syncStatusText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  syncStatusDesc: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 24,
    lineHeight: 20,
  },
  errorText: {
    marginTop: 16,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  cardHeaderTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  storageTexts: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  storageText: {
    fontSize: 12,
  },
  storageTextPercent: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  localFilesInfo: {
    fontSize: 14,
    marginBottom: 8,
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 10,
    marginTop: 12,
    gap: 8,
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  simTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  simDesc: {
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 16,
  },
  simRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ccc',
  },
  simLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
});
