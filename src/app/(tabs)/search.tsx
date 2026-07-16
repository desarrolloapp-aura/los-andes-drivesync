import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, FlatList, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useSync, LocalFile } from '@/context/SyncContext';
import { CustomIcon } from '@/components/CustomIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';

type FilterType = 'all' | 'pdf' | 'image' | 'doc' | 'video' | 'txt';

export default function SearchScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];

  const { localFiles, refreshLocalFiles } = useSync();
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

  const handleItemPress = (item: LocalFile) => {
    router.push({
      pathname: '/file-detail',
      params: { 
        name: item.name, 
        path: item.path,
        fullPath: item.fullPath,
        type: item.type,
        size: item.size.toString(),
        syncedAt: item.syncedAt || ''
      }
    });
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const renderResultItem = ({ item }: { item: LocalFile }) => {
    let iconBg = colors.outline + '15';
    if (item.type === 'pdf') iconBg = colors.tertiary + '15';
    else if (item.type === 'image') iconBg = colors.secondary + '15';
    else if (item.type === 'video') iconBg = colors.primary + '15';

    return (
      <TouchableOpacity 
        style={[styles.resultItem, { backgroundColor: colors.card, borderColor: colors.outline + '20' }]} 
        onPress={() => handleItemPress(item)}
      >
        <View style={[styles.iconWrapper, { backgroundColor: iconBg }]}>
          <CustomIcon name={item.type} size={24} color={colors.textSecondary} />
        </View>
        <View style={styles.itemTextContent}>
          <Text style={[styles.itemName, { color: colors.text }]} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={[styles.itemMeta, { color: colors.textSecondary }]}>
            {formatSize(item.size)} • Sincronizado: {item.syncedAt}
          </Text>
          <Text style={[styles.itemPath, { color: colors.primary }]} numberOfLines={1}>
            Ruta: /DriveSync/{item.path}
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
          <TextInput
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
                <Text style={[styles.filterChipText, { color: isActive ? colors.primary : colors.text, fontWeight: isActive ? 'bold' : '500' }]}>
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
        <Text style={[styles.resultsCountText, { color: colors.textSecondary }]}>
          {results.length === 1 ? '1 resultado encontrado' : `${results.length} resultados encontrados`}
        </Text>
      </View>

      {results.length === 0 ? (
        <View style={styles.noResultsContainer}>
          <CustomIcon name="info" size={60} color={colors.outline + '50'} />
          <Text style={[styles.noResultsTitle, { color: colors.text }]}>Sin resultados</Text>
          <Text style={[styles.noResultsDesc, { color: colors.textSecondary }]}>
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
    height: 48,
  },
  filtersContainer: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    alignSelf: 'center',
  },
  filterChipText: {
    fontSize: 13,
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
    paddingHorizontal: 40,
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
