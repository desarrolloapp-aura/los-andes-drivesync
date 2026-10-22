import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, Linking
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { CustomIcon } from '@/components/CustomIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useSync } from '@/context/SyncContext';
import { useTour } from '@/context/TourContext';
import { TourOverlay } from '@/components/TourOverlay';
import { Dimensions } from 'react-native';

export default function SettingsScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];
  const { user, logout } = useAuth();
  const { currentStep, nextStep, skipTour } = useTour();

  const { localFiles, batteryLevel, isCharging, isConnected, backgroundSync, setBackgroundSync, onlyWifi, setOnlyWifi, clearSync } = useSync();
  const storageUsedBytes = localFiles.reduce((acc, f) => acc + f.size, 0);
  const storageUsedMB = (storageUsedBytes / (1024 * 1024)).toFixed(1);

  const handleLogout = () => {
    Alert.alert(
      'Cerrar sesión',
      '¿Estás seguro que deseas cerrar sesión?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar sesión',
          style: 'destructive',
          onPress: async () => {
            await clearSync();
            await logout();
            router.replace('/');
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Profile Section */}
        <View style={[styles.profileCard, { backgroundColor: colors.card, borderColor: colors.outline + '25' }]}>
          <View style={[styles.avatarCircle, { backgroundColor: colors.backgroundElement }]}>
            <CustomIcon name="person" size={32} color={colors.primary} />
          </View>
          <View style={styles.profileInfo}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.profileName, { color: colors.text }]}>{user?.name || 'Usuario Aura'}</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.profileEmail, { color: colors.textSecondary }]}>{user?.email || 'usuario@aura.cl'}</Text>
          </View>
        </View>

        {/* Status Cards - Real data */}
        <View style={styles.statusRow}>
          {/* Battery */}
          <View style={[styles.statusCard, { backgroundColor: colors.card, borderColor: colors.outline + '25' }]}>
            <CustomIcon
              name={isCharging ? 'battery_charging_full' : batteryLevel < 0.2 ? 'battery_alert' : 'battery_full'}
              size={26}
              color={batteryLevel < 0.2 && !isCharging ? colors.error : colors.primary}
            />
            <Text maxFontSizeMultiplier={1.4} style={[styles.statusValue, { color: colors.text }]}>{Math.floor(batteryLevel * 100)}%</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.statusLabel, { color: colors.textSecondary }]}>
              {isCharging ? 'Cargando' : batteryLevel < 0.2 ? '¡Baja!' : 'Batería'}
            </Text>
          </View>
          {/* Conexión */}
          <View style={[styles.statusCard, { backgroundColor: colors.card, borderColor: colors.outline + '25' }]}>
            <CustomIcon name={isConnected ? 'wifi' : 'wifi_off'} size={26} color={isConnected ? colors.secondary : colors.error} />
            <Text maxFontSizeMultiplier={1.4} style={[styles.statusValue, { color: colors.text }]}>{isConnected ? 'Online' : 'Offline'}</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.statusLabel, { color: colors.textSecondary }]}>Conexión</Text>
          </View>
          {/* Local Storage */}
          <View style={[styles.statusCard, { backgroundColor: colors.card, borderColor: colors.outline + '25' }]}>
            <CustomIcon name="folder" size={26} color={colors.primary} />
            <Text maxFontSizeMultiplier={1.4} style={[styles.statusValue, { color: colors.text }]}>{storageUsedMB} MB</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.statusLabel, { color: colors.textSecondary }]}>Local</Text>
          </View>
        </View>

        {/* Network Settings */}
        <Text maxFontSizeMultiplier={1.4} style={[styles.groupTitle, { color: colors.primary }]}>Preferencias de red</Text>
        <View style={[styles.settingsGroup, { backgroundColor: colors.card, borderColor: colors.outline + '25' }]}>
          <View style={styles.settingRow}>
            <View style={[styles.settingIcon, { backgroundColor: colors.primary + '10' }]}>
              <CustomIcon name="wifi" size={20} color={colors.primary} />
            </View>
            <View style={styles.settingText}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.settingTitle, { color: colors.text }]}>Solo Wi-Fi</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.settingDesc, { color: colors.textSecondary }]}>No usar datos móviles para sincronizar</Text>
            </View>
            <Switch
              value={onlyWifi}
              onValueChange={setOnlyWifi}
              trackColor={{ false: colors.outline + '40', true: colors.primary + '70' }}
              thumbColor={onlyWifi ? colors.primary : '#f4f3f4'}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.outline + '20' }]} />

          <View style={styles.settingRow}>
            <View style={[styles.settingIcon, { backgroundColor: colors.primary + '10' }]}>
              <CustomIcon name="sync" size={20} color={colors.primary} />
            </View>
            <View style={styles.settingText}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.settingTitle, { color: colors.text }]}>Sincronización en segundo plano</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.settingDesc, { color: colors.textSecondary }]}>Mantener archivos al día siempre</Text>
            </View>
            <Switch
              value={backgroundSync}
              onValueChange={setBackgroundSync}
              trackColor={{ false: colors.outline + '40', true: colors.primary + '70' }}
              thumbColor={backgroundSync ? colors.primary : '#f4f3f4'}
            />
          </View>
        </View>

        {/* General Settings */}
        <Text maxFontSizeMultiplier={1.4} style={[styles.groupTitle, { color: colors.primary }]}>General</Text>
        <View style={[styles.settingsGroup, { backgroundColor: colors.card, borderColor: colors.outline + '25' }]}>
          <TouchableOpacity 
            style={styles.settingRow}
            onPress={() => {
              Alert.alert('Elegir Tema', 'Selecciona el estilo de la aplicación', [
                { 
                  text: 'Claro', 
                  onPress: () => {
                    import('react-native').then(({ Appearance }) => Appearance.setColorScheme('light'));
                  }
                },
                { 
                  text: 'Oscuro', 
                  onPress: () => {
                    import('react-native').then(({ Appearance }) => Appearance.setColorScheme('dark'));
                  }
                },
                { text: 'Cancelar', style: 'cancel' }
              ]);
            }}
          >
            <View style={[styles.settingIcon, { backgroundColor: colors.primary + '10' }]}>
              <CustomIcon name="palette" size={20} color={colors.primary} />
            </View>
            <View style={styles.settingText}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.settingTitle, { color: colors.text }]}>Tema</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.settingDesc, { color: colors.textSecondary }]}>Selecciona Claro u Oscuro</Text>
            </View>
            <CustomIcon name="chevron_right" size={22} color={colors.outline} />
          </TouchableOpacity>
        </View>

        {/* Help & Support */}
        <Text maxFontSizeMultiplier={1.4} style={[styles.groupTitle, { color: colors.primary }]}>Ayuda y Soporte</Text>
        <View style={[styles.settingsGroup, { backgroundColor: colors.card, borderColor: colors.outline + '25' }]}>
          <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/help-center')}>
            <View style={[styles.settingIcon, { backgroundColor: colors.primary + '10' }]}>
              <CustomIcon name="help" size={20} color={colors.primary} />
            </View>
            <View style={styles.settingText}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.settingTitle, { color: colors.text }]}>Centro de ayuda</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.settingDesc, { color: colors.textSecondary }]}>Preguntas frecuentes y soporte</Text>
            </View>
            <CustomIcon name="chevron_right" size={22} color={colors.outline} />
          </TouchableOpacity>

          <View style={[styles.divider, { backgroundColor: colors.outline + '20' }]} />

          <TouchableOpacity style={styles.settingRow} onPress={() => Alert.alert('Próximamente', 'La función de enviar comentarios está en implementación. ¡Gracias por tu paciencia!')}>
            <View style={[styles.settingIcon, { backgroundColor: colors.primary + '10' }]}>
              <CustomIcon name="feedback" size={20} color={colors.primary} />
            </View>
            <View style={styles.settingText}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.settingTitle, { color: colors.text }]}>Enviar comentarios</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.settingDesc, { color: colors.textSecondary }]}>Ayúdanos a mejorar Aura DriveSync</Text>
            </View>
            <CustomIcon name="chevron_right" size={22} color={colors.outline} />
          </TouchableOpacity>
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={[styles.logoutBtn, { borderColor: colors.outline + '50' }]}
          onPress={handleLogout}
        >
          <CustomIcon name="logout" size={20} color={colors.error} />
          <Text maxFontSizeMultiplier={1.4} style={[styles.logoutText, { color: colors.error }]}>Cerrar sesión</Text>
        </TouchableOpacity>

        <Text maxFontSizeMultiplier={1.4} style={[styles.version, { color: colors.outline }]}>Aura DriveSync v1.0.0-dev</Text>

      </ScrollView>

      {currentStep === 5 && (
        <TourOverlay
          step={5}
          totalSteps={6}
          title="Configuración Personalizada"
          description="Gestiona tu almacenamiento, preferencias de red, sincronización automática y temas."
          iconName="settings"
          onNext={nextStep}
          onSkip={skipTour}
          bottomOffset={160}
          pointerDirection="down"
          holeRect={{
            top: Dimensions.get('window').height - 100,
            left: Dimensions.get('window').width * 0.75,
            width: Dimensions.get('window').width / 4,
            height: 60,
            borderRadius: 30
          }}
        />
      )}

      {currentStep === 6 && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(46, 49, 50, 0.4)', justifyContent: 'center', alignItems: 'center', padding: 16, zIndex: 100 }]}>
          <View style={{ backgroundColor: colors.card, width: '100%', maxWidth: 400, borderRadius: 24, padding: 32, alignItems: 'center', shadowColor: '#000', shadowOffset: {width: 0, height: 10}, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 }}>
            
            <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: colors.secondary + '20', justifyContent: 'center', alignItems: 'center', marginBottom: 24 }}>
              <CustomIcon name="celebration" size={40} color={colors.secondary} />
            </View>

            <View style={{ backgroundColor: colors.primary + '15', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 16, marginBottom: 16 }}>
              <Text maxFontSizeMultiplier={1.4} style={{ color: colors.primary, fontSize: 12, fontWeight: '600', textTransform: 'uppercase' }}>Paso 6 de 6</Text>
            </View>

            <Text maxFontSizeMultiplier={1.4} style={{ fontSize: 28, fontWeight: 'bold', color: colors.text, marginBottom: 12 }}>¡Todo listo!</Text>
            
            <Text maxFontSizeMultiplier={1.4} style={{ fontSize: 16, color: colors.textSecondary, textAlign: 'center', marginBottom: 32, lineHeight: 24 }}>
              Ya puedes empezar a trabajar con tus archivos de forma segura y sincronizada. ¡Disfruta de Aura DriveSync!
            </Text>

            <TouchableOpacity 
              style={{ width: '100%', height: 56, backgroundColor: colors.primary, borderRadius: 28, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12 }}
              onPress={skipTour}
            >
              <Text maxFontSizeMultiplier={1.4} style={{ color: '#fff', fontSize: 18, fontWeight: '600' }}>Empezar ahora</Text>
              <CustomIcon name="arrow_forward" size={24} color="#fff" />
            </TouchableOpacity>

          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    padding: 16,
    paddingBottom: 160,
    gap: 12,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    marginBottom: 4,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 18, fontWeight: '600', marginBottom: 2 },
  profileEmail: { fontSize: 13 },
  manageBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  manageBtnText: { fontSize: 13, fontWeight: '600' },
  statusRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 4,
  },
  statusCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    alignItems: 'center',
    gap: 4,
  },
  statusValue: { fontSize: 14, fontWeight: '700' },
  statusLabel: { fontSize: 11, textAlign: 'center' },
  groupTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 4,
    paddingHorizontal: 4,
  },
  settingsGroup: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 4,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 14,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingText: { flex: 1 },
  settingTitle: { fontSize: 15, fontWeight: '500', marginBottom: 2 },
  settingDesc: { fontSize: 12 },
  divider: { height: StyleSheet.hairlineWidth, marginHorizontal: 14 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    marginTop: 8,
  },
  logoutText: { fontSize: 15, fontWeight: '600' },
  version: { textAlign: 'center', fontSize: 12, marginTop: 4 },
});
