import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, FlatList, TouchableOpacity, Image, Platform, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useSync, LocalFile } from '@/context/SyncContext';
import { CustomIcon } from '@/components/CustomIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme, Dimensions } from 'react-native';
import { useTour } from '@/context/TourContext';
import { TourOverlay } from '@/components/TourOverlay';
import * as Sharing from 'expo-sharing';
import * as IntentLauncher from 'expo-intent-launcher';
import * as FileSystem from 'expo-file-system/legacy';
import { MaterialCommunityIcons } from '@expo/vector-icons';

type FilterType = 'all' | 'pdf' | 'image' | 'doc' | 'video' | 'txt';

export default function SearchScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];

  const { localFiles, refreshLocalFiles } = useSync();
  const { currentStep, nextStep, skipTour } = useTour();
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');

  useEffect(() => {
    refreshLocalFiles();
  }, [refreshLocalFiles]);

  const handleFilterPress = (filter: FilterType) => {
    setActiveFilter(filter);
  };

  const getFilteredResults = () => {
    return localFiles.filter(file => {
      // Exclude directories from search results, search only actual files
      if (file.isDirectory) return false;

      // 1. Matches text query
      const matchesQuery = file.name.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesQuery) return false;

      // 2. Matches active filter
      if (activeFilter === 'all') return true;
      return file.type === activeFilter;
    });
  };

  const getMimeType = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'pdf': return 'application/pdf';
      case 'doc': return 'application/msword';
      case 'docx': return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      case 'xls': return 'application/vnd.ms-excel';
      case 'xlsx': return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      case 'ppt': return 'application/vnd.ms-powerpoint';
      case 'pptx': return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
      case 'jpg': case 'jpeg': return 'image/jpeg';
      case 'png': return 'image/png';
      case 'txt': return 'text/plain';
      case 'mp4': return 'video/mp4';
      default: return '*/*';
    }
  };

  const getFileIconProps = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'pdf': return { name: 'file-pdf-box', color: '#D32F2F', bg: '#FFEBEE', isImage: false };
      case 'xls': case 'xlsx': return { isImage: true, uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB76qdjOvaZhgKKS-nJ9vDUfvX9FuFz_SKCSZ2Ro096isgmbmo2YkcRGpKTuQzMnHknkzYJ_fKf2QxyJVyp0Fd99Ln5urAPfBvDdhLEv19Dasobd3zngjuUiWlptvzp-hyFF4Z-59snjyaSDVE2pQQFENv59PSViKw_hbyA314Y04sr4sBnVInQOaiE7s81bEv4U-7RNJsjJUquNOcrwVhwEOopmiZmKt-DX97QbRJC6UGeSZcanObM6Ky3eT7on545prA' };
      case 'doc': case 'docx': return { isImage: true, uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAbxWK_OILNy3pgOVz5h7Itqq6crQZ0AQTI2KvJCw91_hjnvlcIhMH-FL5dlmmIIoO2AkrgS13MJLRMf0y51KKTotOLn4A_8C1WVSHqojOAQTD2UoSlYU1jS76lBifWju6lOmJLXAVTlwe9tRgb4AsskFCzRr_ogDc324X6QNoxlGQsYdEhT05qwZpwoQDwDJ9rBNLjicHzyszJBAEGLNIt1yGj7lFbkIPRG-N2WntiX3gy3AsS8VW4tfpfNBaNSi7It9k' };
      case 'ppt': case 'pptx': return { isImage: true, uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDbuu4VqNtqWHEU0wtLcgkm2DJaNXatSXjR3He24sN_XKKn94snpP9TRZ5Yzt0vd71icQovm_wsk_vYHmSwmqz1N0ECrtIHByM06rM3USSQBEBKA6y37tl5D1euw0vugqNrK3VNDeap_MixfKGBvONBRgK1ZGQVq762xwDjLSTU8htVSdDDp-9niRy0guq-ftgfKMxXhu_CreWFhY6NGlZ6adMZR57SA3P592e_kGltXjPtUcG30lJWDJilUvXUH83mL70' };
      case 'txt': return { name: 'file-document-outline', color: '#616161', bg: '#F5F5F5', isImage: false };
      default: return { name: 'file-document-outline', color: colors.primary, bg: colors.backgroundElement, isImage: false };
    }
  };

  const handleItemPress = async (item: LocalFile) => {
    try {
      if (Platform.OS === 'android') {
        const contentUri = await FileSystem.getContentUriAsync(item.fullPath);
        const mimeType = getMimeType(item.name);
        await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
          data: contentUri,
          type: mimeType,
          flags: 1,
        });
      } else {
        await Sharing.shareAsync(item.fullPath);
      }
    } catch (e) {
      console.log('Error opening file:', e);
      try {
        await Sharing.shareAsync(item.fullPath);
      } catch (e2) {
        Alert.alert('Error', 'No se pudo abrir el archivo.');
      }
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const renderResultItem = ({ item }: { item: LocalFile }) => {
    const iconProps = getFileIconProps(item.name);

    return (
      <TouchableOpacity 
        style={[styles.resultItem, { backgroundColor: colors.card, borderColor: colors.outline + '20' }]} 
        onPress={() => handleItemPress(item)}
      >
        <View style={[styles.iconWrapper, { backgroundColor: item.type === 'image' || iconProps.isImage ? 'transparent' : iconProps.bg, overflow: 'hidden' }]}>
          {item.type === 'image' ? (
            <Image source={{ uri: `file://${item.fullPath}` }} style={{ width: '100%', height: '100%', resizeMode: 'cover' }} />
          ) : iconProps.isImage ? (
            <Image source={{ uri: iconProps.uri }} style={{ width: '100%', height: '100%', resizeMode: 'cover' }} />
          ) : (
            <MaterialCommunityIcons name={iconProps.name as any} size={28} color={iconProps.color} />
          )}
        </View>
        <View style={styles.itemTextContent}>
          <Text maxFontSizeMultiplier={1.4} style={[styles.itemName, { color: colors.text }]} numberOfLines={1}>
            {item.name}
          </Text>
          <Text maxFontSizeMultiplier={1.4} style={[styles.itemMeta, { color: colors.textSecondary }]}>
            {formatSize(item.size)} • Sincronizado: {item.syncedAt}
          </Text>
          <Text maxFontSizeMultiplier={1.4} style={[styles.itemPath, { color: colors.primary }]} numberOfLines={1}>
            Ruta: /Aura DriveSync/{item.path}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  const results = getFilteredResults();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Search Input Bar */}
      <View style={styles.searchBarContainer}>
        <View style={[styles.searchBar, { backgroundColor: colors.card, borderColor: colors.outline + '20' }]}>
          <CustomIcon name="search" size={24} color={colors.textSecondary} style={styles.searchIcon} />
          <TextInput maxFontSizeMultiplier={1.4}
            style={[styles.input, { color: colors.text }]}
            placeholder="Buscar archivos offline..."
            placeholderTextColor={colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus={false}
          />
          {searchQuery !== '' && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <CustomIcon name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filter Chips Horizontal Scroll */}
      <View style={styles.filtersWrapper}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={[
            { key: 'all', label: 'Todo', icon: 'folder' },
            { key: 'pdf', label: 'PDFs', icon: 'picture_as_pdf' },
            { key: 'image', label: 'Imágenes', icon: 'image' },
            { key: 'doc', label: 'Documentos', icon: 'description' },
            { key: 'video', label: 'Videos', icon: 'video_file' },
            { key: 'txt', label: 'Textos', icon: 'description' }
          ]}
          keyExtractor={item => item.key}
          renderItem={({ item }) => {
            const isActive = activeFilter === item.key;
            return (
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  { 
                    backgroundColor: isActive ? colors.primary + '15' : colors.card,
                    borderColor: isActive ? colors.primary : colors.outline + '20'
                  }
                ]}
                onPress={() => handleFilterPress(item.key as FilterType)}
              >
                <CustomIcon name={item.icon} size={16} color={isActive ? colors.primary : colors.textSecondary} style={{ marginRight: 6 }} />
                <Text maxFontSizeMultiplier={1.4} style={[styles.filterChipText, { color: isActive ? colors.primary : colors.text, fontWeight: isActive ? 'bold' : '500' }]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={styles.filtersContainer}
        />
      </View>

      {/* Results Section */}
      <View style={styles.resultsHeader}>
        <Text maxFontSizeMultiplier={1.4} style={[styles.resultsCountText, { color: colors.textSecondary }]}>
          {results.length === 1 ? '1 resultado encontrado' : `${results.length} resultados encontrados`}
        </Text>
      </View>

      {results.length === 0 ? (
        <View style={styles.noResultsContainer}>
          <CustomIcon name="info" size={60} color={colors.outline + '50'} />
          <Text maxFontSizeMultiplier={1.4} style={[styles.noResultsTitle, { color: colors.text }]}>Sin resultados</Text>
          <Text maxFontSizeMultiplier={1.4} style={[styles.noResultsDesc, { color: colors.textSecondary }]}>
            No encontramos ningún archivo local que coincida con tu búsqueda. Intenta cambiar los filtros o el texto.
          </Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={item => item.path}
          renderItem={renderResultItem}
          contentContainerStyle={styles.resultsList}
        />
      )}

      {/* Spacer to avoid tab overlap */}
      <View style={{ height: 80 }} />

      {currentStep === 4 && (
        <TourOverlay
          step={4}
          totalSteps={6}
          title="Búsqueda Inteligente"
          description="Encuentra cualquier documento en milisegundos usando filtros rápidos y búsqueda avanzada offline."
          iconName="search"
          onNext={nextStep}
          onSkip={skipTour}
          topOffset={120}
          pointerDirection="up"
          holeRect={{
            top: 6, // Approximate position of search bar
            left: 16,
            width: Dimensions.get('window').width - 32,
            height: 56,
            borderRadius: 28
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
  searchBarContainer: {
    padding: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    height: '100%',
    padding: 0,
  },
  filtersWrapper: {
    minHeight: 48,
  },
  filtersContainer: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 36,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexShrink: 0,
  },
  filterChipText: {
    fontSize: 13,
    flexShrink: 0,
  },
  resultsHeader: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  resultsCountText: {
    fontSize: 12,
    fontWeight: '600',
  },
  resultsList: {
    paddingHorizontal: 16,
    gap: 12,
  },
  resultItem: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
  },
  iconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  itemTextContent: {
    flex: 1,
  },
  itemName: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  itemMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  itemPath: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  noResultsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  noResultsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  noResultsDesc: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});
