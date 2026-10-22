import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { CustomIcon } from '@/components/CustomIcon';
import { Colors } from '@/constants/theme';
import { useColorScheme } from 'react-native';
import { useNotifications, AppNotification } from '@/context/NotificationContext';

export default function NotificationsScreen() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const scheme = colorScheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];

  const { notifications, markAsRead, markAllAsRead, clearAll } = useNotifications();

  const renderItem = ({ item }: { item: AppNotification }) => (
    <TouchableOpacity
      style={[
        styles.notificationCard,
        { backgroundColor: item.read ? colors.card : colors.primary + '15', borderColor: colors.outline + '20' }
      ]}
      onPress={() => markAsRead(item.id)}
    >
      <View style={styles.notificationHeader}>
        <View style={styles.titleRow}>
          {!item.read && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
          <Text maxFontSizeMultiplier={1.4} style={[styles.notificationTitle, { color: colors.text }]}>{item.title}</Text>
        </View>
        <Text maxFontSizeMultiplier={1.4} style={[styles.notificationDate, { color: colors.textSecondary }]}>
          {new Date(item.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
      <Text maxFontSizeMultiplier={1.4} style={[styles.notificationMessage, { color: colors.textSecondary }]}>{item.message}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={[styles.header, { borderBottomColor: colors.outline + '20' }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <CustomIcon name="arrow_back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text maxFontSizeMultiplier={1.4} style={[styles.headerTitle, { color: colors.text }]}>Notificaciones</Text>
        <TouchableOpacity onPress={clearAll}>
          <CustomIcon name="delete" size={24} color={colors.error} />
        </TouchableOpacity>
      </View>

      {notifications.length > 0 && (
        <View style={styles.actionsRow}>
          <TouchableOpacity onPress={markAllAsRead}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.markAllText, { color: colors.primary }]}>Marcar todas como leídas</Text>
          </TouchableOpacity>
        </View>
      )}

      {notifications.length === 0 ? (
        <View style={styles.emptyContainer}>
          <CustomIcon name="notifications_none" size={64} color={colors.outline} />
          <Text maxFontSizeMultiplier={1.4} style={[styles.emptyText, { color: colors.textSecondary }]}>No tienes notificaciones nuevas.</Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
        />
      )}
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
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: 8,
    marginLeft: -8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 16,
    paddingBottom: 8,
  },
  markAllText: {
    fontWeight: '600',
    fontSize: 14,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  notificationCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  notificationTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    flexShrink: 1,
  },
  notificationDate: {
    fontSize: 12,
  },
  notificationMessage: {
    fontSize: 14,
    lineHeight: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  emptyText: {
    fontSize: 16,
  },
});
