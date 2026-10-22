import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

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
  getFreshToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

const WEB_CLIENT_ID = '1018432977109-2alvtrvllbtr8j708caq5il4fln50ccf.apps.googleusercontent.com';

let tokensPromise: Promise<any> | null = null;
const safeGetTokens = () => {
  if (!tokensPromise) {
    tokensPromise = GoogleSignin.getTokens().finally(() => {
      tokensPromise = null;
    });
  }
  return tokensPromise;
};

GoogleSignin.configure({
  webClientId: WEB_CLIENT_ID,
  scopes: ['profile', 'email', 'https://www.googleapis.com/auth/drive.readonly'],
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStoredSession();
  }, []);

  const loadStoredSession = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('@auth_user');
      if (storedUser) {
        // Fix Point 3: Silently refresh token on app startup instead of loading potentially stale token
        const freshToken = await getFreshToken();
        setUser(JSON.parse(storedUser));
        if (!freshToken) {
          // If silent refresh completely failed (e.g. revoked), we can optionally clear it,
          // but let's just keep the user logged in and let startSync throw the error cleanly.
          const storedToken = await AsyncStorage.getItem('@auth_token');
          setAccessToken(storedToken);
        }
      }
    } catch (e) {
      console.error('Error loading session', e);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async () => {
    try {
      setIsLoading(true);
      await GoogleSignin.hasPlayServices();
      const response = await GoogleSignin.signIn();

      if (response.type !== 'success') {
        setIsLoading(false);
        return;
      }

      const tokens = await safeGetTokens();
      if (!tokens || !tokens.accessToken) {
        throw new Error('Google no devolvió un token de acceso válido. Por favor intenta de nuevo.');
      }
      const { user: googleUser } = response.data;

      // El filtro de dominio ahora se maneja desde Google Cloud Console

      const loggedUser: User = {
        id: googleUser.id,
        name: googleUser.name || 'Usuario',
        email: googleUser.email,
        picture: googleUser.photo || '',
      };

      setUser(loggedUser);
      setAccessToken(tokens.accessToken);
      await AsyncStorage.setItem('@auth_user', JSON.stringify(loggedUser));
      await AsyncStorage.setItem('@auth_token', tokens.accessToken);
    } catch (error: any) {
      console.error('Login Error:', error);
      Alert.alert('Error de Inicio de Sesión', String(error?.message || error));
      await GoogleSignin.signOut().catch(() => { });
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await GoogleSignin.signOut();
    } catch (error) {
      console.error('Logout error', error);
    }
    setAccessToken(null);
    setUser(null);
    await AsyncStorage.removeItem('@auth_user');
    await AsyncStorage.removeItem('@auth_token');
  };

  const getFreshToken = async (): Promise<string | null> => {
    try {
      const tokens = await safeGetTokens();
      if (tokens && tokens.accessToken) {
        setAccessToken(tokens.accessToken);
        await AsyncStorage.setItem('@auth_token', tokens.accessToken);
        return tokens.accessToken;
      }
    } catch (error) {
      try {
        const response = await GoogleSignin.signInSilently();
        if (response.type === 'success') {
          const tokens = await safeGetTokens();
          if (tokens && tokens.accessToken) {
            setAccessToken(tokens.accessToken);
            await AsyncStorage.setItem('@auth_token', tokens.accessToken);
            return tokens.accessToken;
          }
        }
      } catch (silentError: any) {
        console.error('No se pudo refrescar el token silenciosamente', silentError);
        throw silentError;
      }
    }
    throw new Error('AUTH_EXPIRED');
  };

  return (
    <AuthContext.Provider value={{ accessToken, user, promptAsync: login, logout, isLoading, getFreshToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
