import React, { useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { CustomIcon } from '@/components/CustomIcon';
import { useAuth } from '@/context/AuthContext';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';

export default function WelcomeScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];
  
  const { promptAsync, user, isLoading } = useAuth();

  useEffect(() => {
    if (user && !isLoading) {
      router.replace('/sync-setup');
    }
  }, [user, isLoading]);

  const handleGoogleSignIn = () => {
    promptAsync();
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Logo and Brand */}
        <View style={styles.brandSection}>
          <View style={[styles.logoContainer, { backgroundColor: colors.backgroundElement }]}>
            <CustomIcon name="cloud_sync" size={60} color={colors.primary} />
            <View style={styles.accentDot} />
          </View>
          <Text style={[styles.title, { color: colors.primary }]}>DriveSync</Text>
          <Text style={[styles.subtitle, { color: colors.text }]}>Tu Drive, siempre contigo</Text>
        </View>

        {/* Feature Cards */}
        <View style={styles.featuresSection}>
          {/* Card 1 */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.outline + '20' }]}>
            <View style={[styles.iconWrapper, { backgroundColor: colors.primary + '10' }]}>
              <CustomIcon name="sync" size={24} color={colors.primary} />
            </View>
            <View style={styles.cardContent}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Sincronización Total</Text>
              <Text style={[styles.cardDescription, { color: colors.textSecondary }]}>
                Tus archivos locales y la nube en perfecta armonía.
              </Text>
            </View>
          </View>

          {/* Card 2 */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.outline + '20' }]}>
            <View style={[styles.iconWrapper, { backgroundColor: colors.secondary + '10' }]}>
              <CustomIcon name="security" size={24} color={colors.secondary} />
            </View>
            <View style={styles.cardContent}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Seguridad Google</Text>
              <Text style={[styles.cardDescription, { color: colors.textSecondary }]}>
                Protección de grado empresarial para tus datos.
              </Text>
            </View>
          </View>
        </View>

        {/* Interaction Section */}
        <View style={styles.buttonSection}>
          <TouchableOpacity 
            style={[styles.googleButton, { backgroundColor: colors.primary, opacity: isLoading ? 0.7 : 1 }]} 
            onPress={handleGoogleSignIn}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#ffffff" style={{ marginRight: 8 }} />
            ) : (
              <View style={styles.googleIconWrapper}>
                <Svg height="20" viewBox="0 0 24 24" width="20">
                  <Path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></Path>
                  <Path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></Path>
                  <Path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"></Path>
                  <Path d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></Path>
                </Svg>
              </View>
            )}
            <Text style={styles.googleButtonText}>
              {isLoading ? 'Verificando...' : 'Iniciar sesión con Google'}
            </Text>
          </TouchableOpacity>
          <Text style={[styles.termsText, { color: colors.textSecondary }]}>
            Al continuar, aceptas nuestros{' '}
            <Text style={{ color: colors.primary }}>Términos de Servicio</Text> y{' '}
            <Text style={{ color: colors.primary }}>Privacidad</Text>.
          </Text>
        </View>
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.footerLinks}>
          <Text style={[styles.footerLink, { color: colors.textSecondary }]}>Ayuda</Text>
          <Text style={[styles.footerLink, { color: colors.textSecondary }]}>Privacidad</Text>
          <Text style={[styles.footerLink, { color: colors.textSecondary }]}>Términos</Text>
        </View>
        <Text style={[styles.copyright, { color: colors.outline }]}>© 2026 DriveSync by Google Productivity</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  brandSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 20,
  },
  accentDot: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#86f898',
    opacity: 0.8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'sans-serif-medium',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 22,
    fontWeight: '500',
    textAlign: 'center',
    opacity: 0.8,
  },
  featuresSection: {
    width: '100%',
    gap: 16,
    marginBottom: 40,
  },
  card: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  buttonSection: {
    width: '100%',
    alignItems: 'center',
    gap: 16,
  },
  googleButton: {
    width: '100%',
    height: 56,
    borderRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  googleIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  googleButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  termsText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 280,
  },
  footer: {
    paddingVertical: 20,
    alignItems: 'center',
    width: '100%',
  },
  footerLinks: {
    flexDirection: 'row',
    gap: 24,
    marginBottom: 8,
  },
  footerLink: {
    fontSize: 12,
    fontWeight: '500',
  },
  copyright: {
    fontSize: 10,
  },
});
