import React from 'react';
import { MaterialIcons } from '@expo/vector-icons';

interface CustomIconProps {
  name: string;
  size?: number;
  color?: any;
  style?: any;
}

// Map Google Material Symbols to Expo MaterialIcons names
const iconMap: Record<string, string> = {
  'cloud_sync': 'sync',
  'sync': 'loop',
  'security': 'security',
  'search': 'search',
  'mic': 'mic',
  'close': 'close',
  'check': 'check',
  'check_circle': 'check-circle',
  'picture_as_pdf': 'picture-as-pdf',
  'image': 'image',
  'description': 'description',
  'video_file': 'video-library',
  'folder': 'folder',
  'folder_managed': 'folder-special',
  'home': 'home',
  'folder_open': 'folder-open',
  'notifications': 'notifications',
  'history': 'history',
  'cloud_off': 'cloud-off',
  'delete': 'delete',
  'delete_outline': 'delete-outline',
  'settings': 'settings',
  'arrow_back': 'arrow-back',
  'chevron_right': 'chevron-right',
  'add': 'add',
  'info': 'info',
  'wifi': 'wifi',
  'wifi_off': 'wifi-off',
  'battery_full': 'battery-full',
  'battery_alert': 'battery-alert',
  'battery_charging_full': 'battery-charging-full',
  'battery_unknown': 'battery-unknown',
  'error': 'error',
  'warning': 'warning',
  'cloud': 'cloud',
  'download': 'file-download',
  'file_open': 'insert-drive-file',
  'file_copy': 'file-copy',
  'more_vert': 'more-vert',
  'person': 'person',
  'logout': 'logout',
  'palette': 'palette',
  'help': 'help',
  'feedback': 'feedback',
  'sync_problem': 'sync-problem',
  'storage': 'storage',
  'phone_android': 'phone-android',
};

export const CustomIcon: React.FC<CustomIconProps> = ({ name, size = 24, color = '#4285f4', style }) => {
  const resolvedName = iconMap[name] || (name as any) || 'help-outline';
  return <MaterialIcons name={resolvedName as any} size={size} color={color} style={style} />;
};
