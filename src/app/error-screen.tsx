import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { CustomIcon } from '@/components/CustomIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSync } from '@/context/SyncContext';

export default function ErrorScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];

  const { isConnected, batteryLevel, isCharging, isSyncing, syncProgress } = useSync();

  const handleResolveOption = (option: string) => {
    Alert.alert(
      'Conflicto Resuelto',
      `Has elegido: "${option}". La sincronización continuará con esta regla.`,
      [{ text: 'Aceptar', onPress: () => router.back() }]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>

        {/* Estado del Sistema */}
        <Text maxFontSizeMultiplier={1.4} style={[styles.groupTitle, { color: colors.text }]}>Estado del sistema</Text>
        <View style={styles.statusRow}>
          {/* Batería */}
          <View style={[styles.statusCard, { backgroundColor: colors.card, borderColor: colors.outline + '25' }]}>
            <CustomIcon
              name={isCharging ? 'battery_charging_full' : batteryLevel < 0.2 ? 'battery_alert' : 'battery_full'}
              size={28}
              color={batteryLevel < 0.2 && !isCharging ? colors.error : colors.primary}
            />
            <Text maxFontSizeMultiplier={1.4} style={[styles.statusValue, { color: colors.text }]}>{Math.floor(batteryLevel * 100)}%</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.statusLabel, { color: colors.textSecondary }]}>
              {isCharging ? 'Cargando' : batteryLevel < 0.2 ? '¡Batería baja!' : 'Batería OK'}
            </Text>
          </View>

          {/* Conexión */}
          <View style={[styles.statusCard, { backgroundColor: colors.card, borderColor: colors.outline + '25' }]}>
            <CustomIcon
              name={isConnected ? 'wifi' : 'wifi_off'}
              size={28}
              color={isConnected ? colors.secondary : colors.error}
            />
            <Text maxFontSizeMultiplier={1.4} style={[styles.statusValue, { color: colors.text }]}>{isConnected ? 'Online' : 'Offline'}</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.statusLabel, { color: colors.textSecondary }]}>
              {isConnected ? 'Conexión activa' : 'Sin internet'}
            </Text>
          </View>

          {/* Sync */}
          <View style={[styles.statusCard, { backgroundColor: colors.card, borderColor: colors.outline + '25' }]}>
            <CustomIcon
              name={isSyncing ? 'sync' : 'check_circle'}
              size={28}
              color={isSyncing ? colors.primary : colors.secondary}
            />
            <Text maxFontSizeMultiplier={1.4} style={[styles.statusValue, { color: colors.text }]}>
              {isSyncing ? `${Math.round(syncProgress * 100)}%` : '—'}
            </Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.statusLabel, { color: colors.textSecondary }]}>
              {isSyncing ? 'Sincronizando' : 'Al día'}
            </Text>
          </View>
        </View>

        {/* Conflicto activo */}
        <Text maxFontSizeMultiplier={1.4} style={[styles.groupTitle, { color: colors.text, marginTop: 20 }]}>Conflicto activo</Text>
        <View style={[styles.errorCard, { backgroundColor: colors.card, borderColor: colors.error + '30' }]}>
          <CustomIcon name="error" size={44} color={colors.error} />
          <Text maxFontSizeMultiplier={1.4} style={[styles.errorTitle, { color: colors.text }]}>Conflicto de Sincronización</Text>
          <Text maxFontSizeMultiplier={1.4} style={[styles.errorDesc, { color: colors.textSecondary }]}>
            No se pudo descargar "Presentacion Proyectos 2024 Q1.pdf" porque ya existe una versión local modificada recientemente.
          </Text>
        </View>

        {/* ¿Cómo resolverlo? */}
        <Text maxFontSizeMultiplier={1.4} style={[styles.groupTitle, { color: colors.text, marginTop: 20 }]}>¿Cómo deseas resolverlo?</Text>
        <View style={styles.optionsContainer}>
          <TouchableOpacity
            style={[styles.optionBtn, { backgroundColor: colors.card, borderColor: colors.outline + '30' }]}
            onPress={() => handleResolveOption('Usar versión de la Nube')}
          >
            <CustomIcon name="download" size={22} color={colors.primary} />
            <View style={styles.optionTextContainer}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.optionTitle, { color: colors.text }]}>Usar versión de la Nube</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.optionDesc, { color: colors.textSecondary }]}>Sobrescribe tu copia local con la versión de Google Drive.</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.optionBtn, { backgroundColor: colors.card, borderColor: colors.outline + '30' }]}
            onPress={() => handleResolveOption('Mantener copia Local')}
          >
            <CustomIcon name="check_circle" size={22} color={colors.secondary} />
            <View style={styles.optionTextContainer}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.optionTitle, { color: colors.text }]}>Mantener copia Local</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.optionDesc, { color: colors.textSecondary }]}>Conserva tu archivo y salta esta descarga de Drive.</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.optionBtn, { backgroundColor: colors.card, borderColor: colors.outline + '30' }]}
            onPress={() => handleResolveOption('Conservar ambas versiones')}
          >
            <CustomIcon name="file_copy" size={22} color={colors.textSecondary} />
            <View style={styles.optionTextContainer}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.optionTitle, { color: colors.text }]}>Conservar ambas versiones</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.optionDesc, { color: colors.textSecondary }]}>Renombra el archivo local y descarga la versión de Drive.</Text>
            </View>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 10,
  },
  groupTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statusCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
    gap: 4,
  },
  statusValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  statusLabel: {
    fontSize: 11,
    textAlign: 'center',
  },
  errorCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  errorDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  optionsContainer: {
    gap: 10,
  },
  optionBtn: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    gap: 14,
  },
  optionTextContainer: { flex: 1 },
  optionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  optionDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
});
