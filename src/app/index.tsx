import React, { useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, ActivityIndicator, Alert, Linking, Animated, Image, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { CustomIcon } from '@/components/CustomIcon';
import { useAuth } from '@/context/AuthContext';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LoadingScreen = () => {
  const states = [
    "ESTABLECIENDO CONEXIÓN SEGURA",
    "AUTENTICANDO ACTIVOS",
    "OPTIMIZANDO EL ESPACIO DE TRABAJO",
    "SINCRONIZACIÓN LISTA"
  ];
  const [loadingText, setLoadingText] = React.useState(states[0]);
  const progressAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let currentState = 0;
    const interval = setInterval(() => {
      if (currentState < states.length - 1) {
        currentState++;
        setLoadingText(states[currentState]);
      } else {
        clearInterval(interval);
      }
    }, 1400);

    Animated.loop(
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: true,
      })
    ).start();

    return () => clearInterval(interval);
  }, []);

  const translateX = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-60, 160]
  });

  return (
    <View style={{ flex: 1, backgroundColor: '#f7f9fb', justifyContent: 'center', alignItems: 'center' }}>
      <View style={{ alignItems: 'center', marginBottom: 60 }}>
        <Image 
          source={require('../../assets/images/aura-logo.png')} 
          style={{ width: 250, height: 128, resizeMode: 'contain', marginBottom: 40 }}
        />
        <Text maxFontSizeMultiplier={1.4} style={{ color: '#45464d', fontSize: 16, textAlign: 'center', paddingHorizontal: 40, marginBottom: 24 }}>
          Sincronización empresarial de alto rendimiento
        </Text>

        <View style={{ width: 160, height: 2, backgroundColor: '#c6c6cd', borderRadius: 1, overflow: 'hidden', marginBottom: 12 }}>
          <Animated.View style={{ height: '100%', width: 53, backgroundColor: '#000000', transform: [{ translateX }] }} />
        </View>

        <Text maxFontSizeMultiplier={1.4} style={{ fontSize: 10, color: '#76777d', textTransform: 'uppercase', letterSpacing: 2 }}>
          {loadingText}
        </Text>
      </View>

      <View style={{ position: 'absolute', bottom: 80, alignItems: 'center' }}>
        <Text maxFontSizeMultiplier={1.4} style={{ fontSize: 11, color: '#c6c6cd', textTransform: 'uppercase', marginBottom: 8 }}>
          © 2026 Aura Ingeniería
        </Text>
        <Text maxFontSizeMultiplier={1.4} style={{ fontSize: 9, color: '#c6c6cd', textTransform: 'uppercase', letterSpacing: 1.5 }}>
          Infraestructura de precisión diseñada por expertos
        </Text>
      </View>
    </View>
  );
};

export default function WelcomeScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];
  
  const { promptAsync, user, isLoading } = useAuth();
  const [showSplash, setShowSplash] = React.useState(true);

  useEffect(() => {
    // Show premium splash for at least 4.5 seconds
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 4500);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    const checkSetupAndRoute = async () => {
      if (user && !isLoading && !showSplash) {
        try {
          const saved = await AsyncStorage.getItem('@sync_folders');
          if (saved && JSON.parse(saved).length > 0) {
            router.replace('/(tabs)/home');
          } else {
            router.replace('/sync-setup');
          }
        } catch (e) {
          router.replace('/sync-setup');
        }
      }
    };
    
    checkSetupAndRoute();
  }, [user, isLoading, showSplash]);

  const handleGoogleSignIn = () => {
    promptAsync();
  };

  if (isLoading || showSplash) {
    return <LoadingScreen />;
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Branding Section */}
        <View style={styles.brandSection}>
          <Image 
            source={require('../../assets/images/aura-logo.png')} 
            style={{ width: '90%', height: 140, resizeMode: 'contain', marginBottom: 10 }}
          />
          <Text maxFontSizeMultiplier={1.4} style={styles.subtitle}>Tu Drive, siempre contigo</Text>
        </View>

        {/* Feature Cards */}
        <View style={styles.featuresSection}>
          {/* Card 1 */}
          <View style={[styles.card, { backgroundColor: '#f3f4f5', borderColor: '#c2c6d5' }]}>
            <View style={styles.iconWrapper}>
              <CustomIcon name="sync" size={28} color="#2771df" />
            </View>
            <View style={styles.cardContent}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.cardTitle, { color: '#191c1d' }]}>Sincronización Total</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.cardDescription, { color: '#424753' }]}>
                Tus archivos locales y la nube en perfecta armonía.
              </Text>
            </View>
          </View>

          {/* Card 2 */}
          <View style={[styles.card, { backgroundColor: '#f3f4f5', borderColor: '#c2c6d5' }]}>
            <View style={styles.iconWrapper}>
              <CustomIcon name="security" size={28} color="#b51b15" />
            </View>
            <View style={styles.cardContent}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.cardTitle, { color: '#191c1d' }]}>Seguridad Google</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.cardDescription, { color: '#424753' }]}>
                Protección de grado empresarial para tus datos.
              </Text>
            </View>
          </View>
        </View>

        {/* Interaction Section */}
        <View style={styles.buttonSection}>
          <TouchableOpacity 
            style={[styles.googleButton, { backgroundColor: '#2771df', opacity: isLoading ? 0.7 : 1 }]} 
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
            <Text maxFontSizeMultiplier={1.4} style={styles.googleButtonText}>
              {isLoading ? 'Verificando...' : 'Iniciar sesión con Google'}
            </Text>
          </TouchableOpacity>
          <Text maxFontSizeMultiplier={1.4} style={[styles.termsText, { color: colors.textSecondary }]}>
            Al continuar, aceptas nuestros{' '}
            <Text maxFontSizeMultiplier={1.4} 
              style={{ color: colors.primary }} 
              onPress={() => Linking.openURL('https://aura-drivesync-legal.netlify.app/').catch(() => Alert.alert('Error', 'No se pudo abrir el enlace.'))}
            >
              Términos de Servicio
            </Text> y{' '}
            <Text maxFontSizeMultiplier={1.4} 
              style={{ color: colors.primary }} 
              onPress={() => Linking.openURL('https://aura-drivesync-legal.netlify.app/').catch(() => Alert.alert('Error', 'No se pudo abrir el enlace.'))}
            >
              Privacidad
            </Text>.
          </Text>
        </View>
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.footerLinks}>
          <Text maxFontSizeMultiplier={1.4} style={[styles.footerLink, { color: colors.textSecondary }]}>Ayuda</Text>
          <Text maxFontSizeMultiplier={1.4} 
            style={[styles.footerLink, { color: colors.textSecondary }]}
            onPress={() => Linking.openURL('https://aura-drivesync-legal.netlify.app/').catch(() => {})}
          >
            Privacidad
          </Text>
          <Text maxFontSizeMultiplier={1.4} 
            style={[styles.footerLink, { color: colors.textSecondary }]}
            onPress={() => Linking.openURL('https://aura-drivesync-legal.netlify.app/').catch(() => {})}
          >
            Términos
          </Text>
        </View>
        <Text maxFontSizeMultiplier={1.4} style={[styles.copyright, { color: colors.outline }]}>© 2026 Aura DriveSync by Google Productivity</Text>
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
    backgroundColor: '#f8f9fa',
  },
  brandSection: {
    alignItems: 'center',
    marginBottom: 40,
    width: Dimensions.get('window').width,
    marginLeft: -24, // pull back the padding to allow full edge-to-edge
  },
  subtitle: {
    fontSize: 28,
    color: '#424753',
    fontWeight: '400',
    textAlign: 'center',
  },
  featuresSection: {
    width: '100%',
    gap: 16,
    marginBottom: 40,
  },
  card: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  iconWrapper: {
    marginRight: 16,
  },
  cardContent: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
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
