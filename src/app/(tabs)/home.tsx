import React, { useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Switch, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useSync } from '@/context/SyncContext';
import { CustomIcon } from '@/components/CustomIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme, Dimensions } from 'react-native';
import { useTour } from '@/context/TourContext';
import { TourOverlay } from '@/components/TourOverlay';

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
    isDeleting,
    isPaused,
    syncProgress,
    currentSyncFile,
    localFiles,
    selectedDriveFolders,
    syncError,
    startSync,
    togglePause,
    clearSync,
    simulateLowBattery,
    simulateNoInternet,
    lastSyncResult,
    lastSyncTime,
    clearSyncResult
  } = useSync();

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  const formattedLastSync = lastSyncTime ? formatTime(lastSyncTime) : 'Nunca';

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    if (lastSyncResult) {
      timeout = setTimeout(() => {
        clearSyncResult();
      }, 3 * 60 * 1000); // 3 minutes
    }
    return () => clearTimeout(timeout);
  }, [lastSyncResult, clearSyncResult]);

  const isBatteryLow = batteryLevel < 0.15 && !isCharging;
  const cannotSync = isBatteryLow || !isConnected;

  const storageUsed = localFiles.reduce((acc, f) => acc + f.size, 0);
  const storageUsedMB = (storageUsed / (1024 * 1024)).toFixed(2);

  const storageUsedGB = (storageUsed / (1024 * 1024 * 1024)).toFixed(2);
  const { currentStep, nextStep, skipTour } = useTour();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Constraints Warning Banner */}
      {!isConnected && (
        <View style={[styles.warningBanner, { backgroundColor: colors.error + '15', borderColor: colors.error }]}>
          <CustomIcon name="wifi_off" size={20} color={colors.error} />
          <View style={{ flex: 1 }}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.warningText, { color: colors.error }]}>Sincronización deshabilitada:</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.warningText, { color: colors.error, marginTop: 4 }]}>Sin conexión a internet</Text>
          </View>
        </View>
      )}

      {isBatteryLow && (
        <View style={[styles.warningBanner, { backgroundColor: colors.error + '15', borderColor: colors.error }]}>
          <CustomIcon name="battery_alert" size={20} color={colors.error} />
          <View style={{ flex: 1 }}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.warningText, { color: colors.error }]}>Sincronización bloqueada:</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.warningText, { color: colors.error, marginTop: 4 }]}>Batería baja ({(batteryLevel * 100).toFixed(0)}% {'<'} 15%)</Text>
          </View>
        </View>
      )}

      {isCharging && (
        <View style={[styles.infoBanner, { backgroundColor: colors.secondary + '15', borderColor: colors.secondary }]}>
          <CustomIcon name="battery_charging_full" size={20} color={colors.secondary} />
          <View style={{ flex: 1 }}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.infoText, { color: colors.secondary }]}>Dispositivo cargando ({Math.floor(batteryLevel * 100)}%).</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.infoText, { color: colors.secondary, marginTop: 4 }]}>Bloqueo de energía desactivado.</Text>
          </View>
        </View>
      )}

      {/* Main Sync Button Section */}
      <View style={styles.syncCard}>
        <Text maxFontSizeMultiplier={1.4} style={[styles.syncHeader, { color: colors.textSecondary }]}>Sincronización Unidireccional (Drive → App)</Text>
        
        <TouchableOpacity
          style={[
            styles.syncButton,
            {
              backgroundColor: cannotSync ? colors.outline + '40' : colors.primary,
            }
          ]}
          disabled={cannotSync || isSyncing || isDeleting || isPaused}
          onPress={() => startSync()}
        >
          {isSyncing || isDeleting || isPaused ? (
            <ActivityIndicator size="large" color="#ffffff" animating={!isPaused} />
          ) : (
            <View style={styles.syncButtonInner}>
              <CustomIcon name="cloud_sync" size={48} color="#ffffff" />
            </View>
          )}
        </TouchableOpacity>

        {(isSyncing || isDeleting || isPaused) && (
          <TouchableOpacity 
            style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.backgroundElement, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 }}
            onPress={togglePause}
          >
            <CustomIcon name={isPaused ? "play_arrow" : "pause"} size={20} color={colors.text} />
            <Text maxFontSizeMultiplier={1.4} style={{ color: colors.text, fontWeight: '600' }}>{isPaused ? 'Reanudar' : 'Pausar'}</Text>
          </TouchableOpacity>
        )}

        {isSyncing || isDeleting || isPaused ? (
          <View style={styles.progressContainer}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.syncingText, { color: colors.text }]}>
              {isDeleting ? 'Eliminando archivos...' : 'Sincronizando archivos...'}
            </Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.fileProgressText, { color: colors.textSecondary }]} numberOfLines={1}>
              {currentSyncFile}
            </Text>
            <View style={[styles.progressBarBg, { backgroundColor: colors.outline + '20' }]}>
              <View style={[styles.progressBarFill, { width: `${syncProgress}%`, backgroundColor: isDeleting ? colors.error : colors.primary }]} />
            </View>
            <Text maxFontSizeMultiplier={1.4} style={[styles.percentText, { color: isDeleting ? colors.error : colors.primary }]}>{syncProgress}% completado</Text>
            
            {!isDeleting && (
              <TouchableOpacity style={styles.viewProgressBtn} onPress={() => router.push('/sync-progress')}>
                <Text maxFontSizeMultiplier={1.4} style={{ color: colors.primary, fontWeight: '600' }}>Ver detalles de la cola</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.idleContainer}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.syncStatusText, { color: colors.text }]}>
              {cannotSync ? 'Sincronización Bloqueada' : 'Listo para sincronizar'}
            </Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.syncStatusDesc, { color: colors.textSecondary }]}>
              {cannotSync 
                ? 'Resuelve el estado de la batería o de la red para sincronizar.'
                : 'Presiona el botón para descargar los archivos desde Google Drive.'}
            </Text>
          </View>
        )}

        {syncError && <Text maxFontSizeMultiplier={1.4} style={[styles.errorText, { color: colors.error }]}>{syncError}</Text>}
        
        {!isSyncing && !isDeleting && !isPaused && (
          <Text maxFontSizeMultiplier={1.4} style={{ textAlign: 'center', marginTop: 12, fontSize: 12, color: colors.textSecondary }}>
            Última sincronización: {formattedLastSync}
          </Text>
        )}
      </View>

      {/* Sync Result Summary */}
      {!isSyncing && !isDeleting && !isPaused && lastSyncResult && (
        <View style={[styles.resultCard, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '30' }]}>
          <View style={styles.resultHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <CustomIcon name="check_circle" size={20} color={colors.primary} />
              <Text maxFontSizeMultiplier={1.4} style={[styles.resultTitle, { color: colors.text }]}>Resumen de Sincronización</Text>
            </View>
            <TouchableOpacity onPress={clearSyncResult} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <CustomIcon name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.resultStats}>
            <View style={styles.resultStatBox}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.resultStatNum, { color: colors.secondary }]}>{lastSyncResult.newFiles.length}</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.resultStatLabel, { color: colors.textSecondary }]}>Nuevos</Text>
            </View>
            <View style={styles.resultStatBox}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.resultStatNum, { color: colors.primary }]}>{lastSyncResult.updatedFiles.length}</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.resultStatLabel, { color: colors.textSecondary }]}>Actualizados</Text>
            </View>
            <View style={styles.resultStatBox}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.resultStatNum, { color: colors.textSecondary }]}>{lastSyncResult.skippedFiles}</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.resultStatLabel, { color: colors.textSecondary }]}>Omitidos</Text>
            </View>
            {lastSyncResult.deletedFiles?.length > 0 && (
              <View style={styles.resultStatBox}>
                <Text maxFontSizeMultiplier={1.4} style={[styles.resultStatNum, { color: colors.error }]}>{lastSyncResult.deletedFiles.length}</Text>
                <Text maxFontSizeMultiplier={1.4} style={[styles.resultStatLabel, { color: colors.textSecondary }]}>Eliminados</Text>
              </View>
            )}
          </View>

          {(lastSyncResult.newFiles.length > 0 || lastSyncResult.updatedFiles.length > 0 || (lastSyncResult.deletedFiles && lastSyncResult.deletedFiles.length > 0)) && (
            <View style={styles.resultDetails}>
              {lastSyncResult.newFiles.length > 0 && (
                <View style={{ marginBottom: 8 }}>
                  <Text maxFontSizeMultiplier={1.4} style={[styles.resultListTitle, { color: colors.text }]}>Archivos Nuevos:</Text>
                  {lastSyncResult.newFiles.slice(0, 5).map((f, i) => (
                    <Text maxFontSizeMultiplier={1.4} key={'n'+i} style={[styles.resultListItem, { color: colors.textSecondary }]} numberOfLines={1}>• {f}</Text>
                  ))}
                  {lastSyncResult.newFiles.length > 5 && (
                    <Text maxFontSizeMultiplier={1.4} style={[styles.resultListItem, { color: colors.textSecondary, fontStyle: 'italic' }]}>y {lastSyncResult.newFiles.length - 5} más...</Text>
                  )}
                </View>
              )}
              {lastSyncResult.updatedFiles.length > 0 && (
                <View>
                  <Text maxFontSizeMultiplier={1.4} style={[styles.resultListTitle, { color: colors.text }]}>Archivos Actualizados:</Text>
                  {lastSyncResult.updatedFiles.slice(0, 5).map((f, i) => (
                    <Text maxFontSizeMultiplier={1.4} key={'u'+i} style={[styles.resultListItem, { color: colors.textSecondary }]} numberOfLines={1}>• {f}</Text>
                  ))}
                  {lastSyncResult.updatedFiles.length > 5 && (
                    <Text maxFontSizeMultiplier={1.4} style={[styles.resultListItem, { color: colors.textSecondary, fontStyle: 'italic' }]}>y {lastSyncResult.updatedFiles.length - 5} más...</Text>
                  )}
                </View>
              )}
              {lastSyncResult.deletedFiles?.length > 0 && (
                <View style={{ marginTop: 8 }}>
                  <Text maxFontSizeMultiplier={1.4} style={[styles.resultListTitle, { color: colors.error }]}>Archivos Eliminados:</Text>
                  {lastSyncResult.deletedFiles.slice(0, 5).map((f, i) => (
                    <Text maxFontSizeMultiplier={1.4} key={'d'+i} style={[styles.resultListItem, { color: colors.textSecondary }]} numberOfLines={1}>• {f}</Text>
                  ))}
                  {lastSyncResult.deletedFiles.length > 5 && (
                    <Text maxFontSizeMultiplier={1.4} style={[styles.resultListItem, { color: colors.textSecondary, fontStyle: 'italic' }]}>y {lastSyncResult.deletedFiles.length - 5} más...</Text>
                  )}
                </View>
              )}
            </View>
          )}
        </View>
      )}

      {/* Selected Folders Status */}
      <View style={[styles.card, { backgroundColor: colors.card, marginBottom: 16 }]}>
        <View style={styles.cardHeader}>
          <CustomIcon name="cloud" size={24} color={colors.primary} />
          <Text maxFontSizeMultiplier={1.4} style={[styles.cardHeaderTitle, { color: colors.text }]}>Carpetas Configuradas</Text>
        </View>
        
        {(selectedDriveFolders || []).length === 0 ? (
          <View style={{ flex: 1 }}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.localFilesInfo, { color: colors.textSecondary, fontWeight: 'bold' }]}>
              No has configurado carpetas.
            </Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.localFilesInfo, { color: colors.textSecondary, marginTop: 4 }]}>
              Ve a Ajustes para agregar carpetas de Google Drive.
            </Text>
          </View>
        ) : (
          <View style={{ marginTop: 8 }}>
            {(selectedDriveFolders || []).map((folder: any, index: number) => (
              <View key={folder.id} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <CustomIcon name="folder" size={20} color={colors.textSecondary} />
                <Text maxFontSizeMultiplier={1.4} style={{ color: colors.text, marginLeft: 8, fontSize: 14 }}>
                  {folder.name} <Text maxFontSizeMultiplier={1.4} style={{ color: colors.textSecondary, fontSize: 12 }}>({folder.source === 'shared_drive' ? 'Compartida' : 'Mi Unidad'})</Text>
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Local Storage Status - Real data from device */}
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <View style={styles.cardHeader}>
          <CustomIcon name="folder" size={24} color={colors.secondary} />
          <Text maxFontSizeMultiplier={1.4} style={[styles.cardHeaderTitle, { color: colors.text }]}>Almacenamiento Local (Offline)</Text>
        </View>
        <Text maxFontSizeMultiplier={1.4} style={[styles.localFilesInfo, { color: colors.text }]}>
          Archivos sincronizados: <Text maxFontSizeMultiplier={1.4} style={{ fontWeight: 'bold' }}>{localFiles.filter(f => !f.isDirectory).length}</Text>
        </Text>
        <Text maxFontSizeMultiplier={1.4} style={[styles.localFilesInfo, { color: colors.text }]}>
          Espacio ocupado localmente: <Text maxFontSizeMultiplier={1.4} style={{ fontWeight: 'bold' }}>{storageUsedMB} MB</Text>
        </Text>
        
        {localFiles.length > 0 && (
          <TouchableOpacity 
            style={[styles.clearButton, { borderColor: colors.error, opacity: isSyncing ? 0.5 : 1 }]} 
            disabled={isSyncing}
            onPress={() => {
              Alert.alert(
                'Advertencia de Seguridad',
                '¿Estás completamente seguro de que deseas eliminar TODOS los archivos locales descargados? Deberás sincronizar todo de nuevo.',
                [
                  { text: 'Cancelar', style: 'cancel' },
                  { text: 'Sí, Eliminar Todo', style: 'destructive', onPress: clearSync }
                ]
              );
            }}>
            <CustomIcon name="delete" size={16} color={colors.error} />
            <Text maxFontSizeMultiplier={1.4} style={[styles.clearButtonText, { color: colors.error }]}>Eliminar archivos locales</Text>
          </TouchableOpacity>
        )}
      </View>



      {/* Spacer to avoid tab overlap */}
      <View style={{ height: 100 }} />
    </ScrollView>

    {currentStep === 2 && (
      <TourOverlay
        step={2}
        totalSteps={6}
        title="Sincronización al instante"
        description="Pulsa el botón central para forzar la actualización de tus archivos locales con la nube en cualquier momento."
        iconName="sync"
        onNext={nextStep}
        onSkip={skipTour}
        bottomOffset={160}
        pointerDirection="down"
        holeRect={{
          top: 180, // Approximate position of the big sync button
          left: Dimensions.get('window').width / 2 - 80,
          width: 160,
          height: 160,
          borderRadius: 80
        }}
      />
    )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 100,
    gap: 16,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  warningText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    paddingBottom: 4,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  infoText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    paddingBottom: 4,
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
    paddingBottom: 8,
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
    textAlign: 'center',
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
    minHeight: 80,
  },
  syncStatusText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  syncStatusDesc: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 24,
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
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 16,
  },
  cardHeaderTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
    paddingBottom: 8,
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
  resultCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  resultTitle: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  resultStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderRadius: 12,
    padding: 12,
  },
  resultStatBox: {
    alignItems: 'center',
  },
  resultStatNum: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  resultStatLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  resultDetails: {
    marginTop: 4,
  },
  resultListTitle: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
  },
  resultListItem: {
    fontSize: 13,
    marginLeft: 8,
    marginBottom: 2,
  }
});
