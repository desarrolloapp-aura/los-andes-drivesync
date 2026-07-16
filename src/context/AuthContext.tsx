import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';

// Completa la sesión web en algunas plataformas
WebBrowser.maybeCompleteAuthSession();

interface User {
  id: string;
  name: string;
  email: string;
  picture: string;
}

interface AuthContextType {
  accessToken: string | null;
  user: User | null;
  promptAsync: () => void;
  logout: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Reemplaza estos valores con tus verdaderos Client IDs de Google Cloud Console.
  // IMPORTANTE: Para que funcione en Android (APK) debes usar tu androidClientId.
  const [request, response, promptAsync] = Google.useAuthRequest({
    androidClientId: '831941318412-s75bfrlrgsr76qsbbc2e3fe16kv42kop.apps.googleusercontent.com',
    iosClientId: '831941318412-s75bfrlrgsr76qsbbc2e3fe16kv42kop.apps.googleusercontent.com',
    webClientId: '831941318412-s75bfrlrgsr76qsbbc2e3fe16kv42kop.apps.googleusercontent.com',
  });

  useEffect(() => {
    loadStoredSession();
  }, []);

  // Manejar la respuesta de Google
  useEffect(() => {
    if (response?.type === 'success') {
      const { authentication } = response;
      if (authentication?.accessToken) {
        fetchUserInfo(authentication.accessToken);
      }
    } else if (response?.type === 'error') {
      Alert.alert('Autenticación Fallida', 'No se pudo iniciar sesión con Google.');
    }
  }, [response]);

  const loadStoredSession = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('@auth_user');
      const storedToken = await AsyncStorage.getItem('@auth_token');
      if (storedUser && storedToken) {
        setUser(JSON.parse(storedUser));
        setAccessToken(storedToken);
      }
    } catch (e) {
      console.error('Error loading session', e);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchUserInfo = async (token: string) => {
    try {
      setIsLoading(true);
      const res = await fetch('https://www.googleapis.com/userinfo/v2/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      
      // Filtro de Dominio
      if (!data.email || !data.email.endsWith('@aura.cl')) {
        Alert.alert(
          'Acceso Denegado', 
          'Solo se permiten cuentas de la organización (@aura.cl).'
        );
        setIsLoading(false);
        return;
      }

      const loggedUser: User = {
        id: data.id,
        name: data.name,
        email: data.email,
        picture: data.picture,
      };

      setUser(loggedUser);
      setAccessToken(token);
      await AsyncStorage.setItem('@auth_user', JSON.stringify(loggedUser));
      await AsyncStorage.setItem('@auth_token', token);
    } catch (error) {
      Alert.alert('Error', 'Hubo un problema verificando tu cuenta.');
    } finally {
      setIsLoading(false);
    }
  };

  const login = () => {
    if (request) {
      promptAsync();
    } else {
      Alert.alert('Cargando', 'El sistema de Google está inicializando. Intenta de nuevo en unos segundos.');
    }
  };

  const logout = async () => {
    setAccessToken(null);
    setUser(null);
    await AsyncStorage.removeItem('@auth_user');
    await AsyncStorage.removeItem('@auth_token');
  };

  return (
    <AuthContext.Provider value={{ accessToken, user, promptAsync: login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
