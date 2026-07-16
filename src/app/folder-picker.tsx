import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { fetchDriveFolders, DriveFile } from '@/services/googleDrive';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { CustomIcon } from '@/components/CustomIcon';

export default function FolderPickerScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];
  const { accessToken } = useAuth();

  const [folders, setFolders] = useState<DriveFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (accessToken) {
      loadFolders();
    } else {
      setError('No autenticado. Por favor, inicia sesión.');
      setLoading(false);
    }
  }, [accessToken]);

  const loadFolders = async () => {
    try {
      const data = await fetchDriveFolders(accessToken!);
      setFolders(data);
    } catch (e) {
      setError('Error al cargar carpetas. Revisa tu conexión y credenciales.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectFolder = async (folder: DriveFile) => {
    Alert.alert(
      'Carpeta agregada',
      `Has seleccionado "${folder.name}". Se ha agregado a tu lista local.`,
      [{ text: 'OK', onPress: () => router.back() }]
    );
  };

  const renderFolder = ({ item }: { item: DriveFile }) => (
    <TouchableOpacity style={[styles.folderItem, { borderBottomColor: colors.outline + '20' }]} onPress={() => handleSelectFolder(item)}>
      <View style={[styles.iconWrapper, { backgroundColor: colors.primary + '15' }]}>
        <CustomIcon name="folder" size={28} color={colors.primary} />
      </View>
      <Text style={[styles.folderName, { color: colors.text }]}>{item.name}</Text>
      <CustomIcon name="chevron_right" size={24} color={colors.textSecondary} />
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.outline + '20' }]}>
        <Text style={[styles.title, { color: colors.text }]}>Carpetas de Google Drive</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Selecciona una para sincronizar</Text>
      </View>
      
      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      ) : error ? (
        <View style={styles.centerContainer}>
          <CustomIcon name="error_outline" size={48} color={colors.error} />
          <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
        </View>
      ) : folders.length === 0 ? (
        <View style={styles.centerContainer}>
          <CustomIcon name="cloud_off" size={48} color={colors.textSecondary} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No se encontraron carpetas en tu Drive.</Text>
        </View>
      ) : (
        <FlatList
          data={folders}
          keyExtractor={item => item.id}
          renderItem={renderFolder}
          contentContainerStyle={{ paddingBottom: 40 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  loader: {
    marginTop: 40,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    marginTop: 16,
    textAlign: 'center',
    fontSize: 16,
  },
  emptyText: {
    marginTop: 16,
    textAlign: 'center',
    fontSize: 16,
  },
  folderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  folderName: {
    flex: 1,
    marginLeft: 16,
    fontSize: 16,
    fontWeight: '500',
  }
});
