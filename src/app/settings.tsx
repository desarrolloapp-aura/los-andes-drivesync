import React, { useState } from 'react';
import { StyleSheet, Text, View, Switch, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { CustomIcon } from '@/components/CustomIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { useSync } from '@/context/SyncContext';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SettingsScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];

  const { clearSync } = useSync();
  const [onlyWifi, setOnlyWifi] = useState<boolean>(true);
  const [saveBatteryMode, setSaveBatteryMode] = useState<boolean>(false);
  const [autoSync, setAutoSync] = useState<boolean>(true);

  const handleClear = () => {
    Alert.alert(
      'Vaciar almacenamiento local',
      'Esto eliminará todos los archivos descargados en el teléfono. Tendrás que sincronizar de nuevo para acceder offline.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Vaciar', 
          style: 'destructive',
          onPress: async () => {
            await clearSync();
            Alert.alert('Completado', 'El almacenamiento local ha sido vaciado.');
          }
        }
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Cerrar sesión',
      '¿Deseas cerrar tu sesión de Google?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Salir', 
          style: 'destructive',
          onPress: () => {
            router.replace('/');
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
        <Text maxFontSizeMultiplier={1.4} style={[styles.headerTitle, { color: colors.text }]}>Configuración</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* User profile info */}
        <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.outline + '15' }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text maxFontSizeMultiplier={1.4} style={styles.avatarText}>G</Text>
          </View>
          <View style={styles.profileText}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.profileName, { color: colors.text }]}>Google User</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.profileEmail, { color: colors.textSecondary }]}>drive.sync.pro@gmail.com</Text>
          </View>
          <TouchableOpacity style={[styles.logoutBtn, { borderColor: colors.error }]} onPress={handleLogout}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.logoutBtnText, { color: colors.error }]}>Salir</Text>
          </TouchableOpacity>
        </View>

        {/* Sync Settings */}
        <Text maxFontSizeMultiplier={1.4} style={[styles.sectionTitle, { color: colors.text }]}>Preferencias de Sincronización</Text>
        <View style={[styles.settingsGroup, { backgroundColor: colors.card, borderColor: colors.outline + '15' }]}>
          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.settingLabel, { color: colors.text }]}>Sincronizar solo con WiFi</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.settingDesc, { color: colors.textSecondary }]}>Evita descargar archivos usando tu red de datos móviles.</Text>
            </View>
            <Switch
              value={onlyWifi}
              onValueChange={setOnlyWifi}
              trackColor={{ false: colors.outline + '40', true: colors.primary }}
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingTextContainer}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.settingLabel, { color: colors.text }]}>Ahorro de batería inteligente</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.settingDesc, { color: colors.textSecondary }]}>Bloquea la sincronización si la batería está por debajo del 30%.</Text>
            </View>
            <Switch
              value={saveBatteryMode}
              onValueChange={setSaveBatteryMode}
              trackColor={{ false: colors.outline + '40', true: colors.primary }}
            />
          </View>

          <View style={[styles.settingRow, { borderBottomWidth: 0 }]}>
            <View style={styles.settingTextContainer}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.settingLabel, { color: colors.text }]}>Sincronización automática</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.settingDesc, { color: colors.textSecondary }]}>Busca cambios en la nube automáticamente al abrir la app.</Text>
            </View>
            <Switch
              value={autoSync}
              onValueChange={setAutoSync}
              trackColor={{ false: colors.outline + '40', true: colors.primary }}
            />
          </View>
        </View>

        {/* Maintenance */}
        <Text maxFontSizeMultiplier={1.4} style={[styles.sectionTitle, { color: colors.text }]}>Mantenimiento de Datos</Text>
        <View style={[styles.settingsGroup, { backgroundColor: colors.card, borderColor: colors.outline + '15' }]}>
          <TouchableOpacity style={styles.actionRow} onPress={handleClear}>
            <View style={styles.actionTextContainer}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.actionLabel, { color: colors.error }]}>Eliminar archivos descargados</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.actionDesc, { color: colors.textSecondary }]}>Borra todas las copias locales de tus archivos de Drive.</Text>
            </View>
            <CustomIcon name="delete" size={20} color={colors.error} />
          </TouchableOpacity>
        </View>

        {/* Info */}
        <View style={styles.infoSection}>
          <Text maxFontSizeMultiplier={1.4} style={[styles.infoText, { color: colors.textSecondary }]}>Versión de la app: 1.0.0 (Expo SDK 57)</Text>
          <Text maxFontSizeMultiplier={1.4} style={[styles.infoText, { color: colors.textSecondary }]}>Estado: Sincronización Unidireccional Activa</Text>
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
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 24,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  profileText: {
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  profileEmail: {
    fontSize: 12,
  },
  logoutBtn: {
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  logoutBtnText: {
    fontSize: 12,
    fontWeight: 'bold',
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
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ccc',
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
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  actionTextContainer: {
    flex: 1,
    marginRight: 16,
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  actionDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  infoSection: {
    alignItems: 'center',
    marginTop: 24,
    gap: 4,
    marginBottom: 40,
  },
  infoText: {
    fontSize: 12,
  },
});
