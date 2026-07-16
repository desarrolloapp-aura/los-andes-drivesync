import React, { useState } from 'react';
import { StyleSheet, Text, View, Switch, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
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

  const folderName = params.name || 'Trabajo';

  const [offlineEnabled, setOfflineEnabled] = useState<boolean>(true);
  const [syncFrequency, setSyncFrequency] = useState<string>('realtime'); // realtime, daily, weekly

  const handleSave = () => {
    Alert.alert(
      'Configuración guardada',
      `Reglas de sincronización para "${folderName}" actualizadas correctamente.`,
      [{ text: 'Aceptar', onPress: () => router.back() }]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.outline + '20' }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <CustomIcon name="arrow_back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Reglas de Carpeta</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Info card */}
        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.outline + '15' }]}>
          <CustomIcon name="folder" size={36} color={colors.primary} />
          <View style={styles.infoTextContainer}>
            <Text style={[styles.folderNameText, { color: colors.text }]}>{folderName}</Text>
            <Text style={[styles.folderDescText, { color: colors.textSecondary }]}>Ruta: /DriveSync/{folderName}</Text>
          </View>
        </View>

        {/* Sync preferences */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Reglas Offline</Text>
        <View style={[styles.settingsGroup, { backgroundColor: colors.card, borderColor: colors.outline + '15' }]}>
          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text style={[styles.settingLabel, { color: colors.text }]}>Habilitar acceso Offline</Text>
              <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
                Descarga automáticamente los nuevos archivos de esta carpeta en segundo plano.
              </Text>
            </View>
            <Switch
              value={offlineEnabled}
              onValueChange={setOfflineEnabled}
              trackColor={{ false: colors.outline + '40', true: colors.primary }}
            />
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Frecuencia de Actualización</Text>
        <View style={[styles.settingsGroup, { backgroundColor: colors.card, borderColor: colors.outline + '15' }]}>
          {/* Realtime */}
          <TouchableOpacity 
            style={[styles.freqOption, { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.outline + '15' }]}
            onPress={() => setSyncFrequency('realtime')}
          >
            <View style={styles.freqTextContainer}>
              <Text style={[styles.freqLabel, { color: colors.text }]}>Tiempo Real</Text>
              <Text style={[styles.freqDesc, { color: colors.textSecondary }]}>Sincroniza tan pronto como detecte cambios e internet.</Text>
            </View>
            {syncFrequency === 'realtime' && (
              <CustomIcon name="check" size={20} color={colors.primary} />
            )}
          </TouchableOpacity>

          {/* Daily */}
          <TouchableOpacity 
            style={[styles.freqOption, { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.outline + '15' }]}
            onPress={() => setSyncFrequency('daily')}
          >
            <View style={styles.freqTextContainer}>
              <Text style={[styles.freqLabel, { color: colors.text }]}>Diario</Text>
              <Text style={[styles.freqDesc, { color: colors.textSecondary }]}>Sincroniza una vez al día para ahorrar batería.</Text>
            </View>
            {syncFrequency === 'daily' && (
              <CustomIcon name="check" size={20} color={colors.primary} />
            )}
          </TouchableOpacity>

          {/* Weekly */}
          <TouchableOpacity 
            style={styles.freqOption}
            onPress={() => setSyncFrequency('weekly')}
          >
            <View style={styles.freqTextContainer}>
              <Text style={[styles.freqLabel, { color: colors.text }]}>Semanal</Text>
              <Text style={[styles.freqDesc, { color: colors.textSecondary }]}>Sincroniza una vez por semana.</Text>
            </View>
            {syncFrequency === 'weekly' && (
              <CustomIcon name="check" size={20} color={colors.primary} />
            )}
          </TouchableOpacity>
        </View>

        {/* Save button */}
        <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleSave}>
          <Text style={styles.saveBtnText}>Guardar Reglas</Text>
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
  settingsGroup: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
    marginBottom: 24,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  settingTextContainer: {
    flex: 1,
    marginRight: 16,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  settingDesc: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 16,
  },
  freqOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  freqTextContainer: {
    flex: 1,
    marginRight: 16,
  },
  freqLabel: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  freqDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  saveBtn: {
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: 40,
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
