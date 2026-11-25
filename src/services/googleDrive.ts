import { Alert } from 'react-native';
import * as Crypto from 'expo-crypto';
import messaging from '@react-native-firebase/messaging';

const BACKEND = 'https://vercel-backend-delta-drab.vercel.app';

export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  source?: 'my_drive' | 'shared_drive';
  modifiedTime?: string;
}

export const fetchDriveFolders = async (accessToken: string): Promise<DriveFile[]> => {
  try {
    // Fetch "Unidades Compartidas" (Shared Drives) ONLY
    const responseShared = await fetch(`https://www.googleapis.com/drive/v3/drives?pageSize=100`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    let sharedDrives: DriveFile[] = [];
    if (responseShared.ok) {
      const data = await responseShared.json();
      // Unidades compartidas son como carpetas a nivel de lógica
      sharedDrives = (data.drives || []).map((d: any) => ({
        id: d.id,
        name: d.name,
        mimeType: 'application/vnd.google-apps.folder',
        source: 'shared_drive'
      }));
    }

    return sharedDrives;
  } catch (error) {
    console.error('Error fetching folders:', error);
    return [];
  }
};

export const fetchFilesInFolder = async (accessToken: string, folderId: string, isSharedDrive: boolean = false): Promise<DriveFile[]> => {
  try {
    const query = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
    let url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,mimeType,size,modifiedTime)&orderBy=folder,name`;
    
    if (isSharedDrive) {
      url += `&includeItemsFromAllDrives=true&supportsAllDrives=true&corpora=drive&driveId=${folderId}`;
    }

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      throw new Error(`Drive API error: ${response.status}`);
    }

    const data = await response.json();
    return data.files || [];
  } catch (error) {
    console.error('Error fetching files in folder:', error);
    return [];
  }
};

export const fetchDriveSubfolders = async (accessToken: string, parentId: string, isSharedDrive: boolean = false): Promise<DriveFile[]> => {
  try {
    const query = encodeURIComponent(`'${parentId}' in parents and trashed=false`);
    let url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,mimeType,size,modifiedTime)&orderBy=folder,name`;
    
    if (isSharedDrive) {
      url += `&includeItemsFromAllDrives=true&supportsAllDrives=true`;
    }

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      throw new Error(`Drive API error: ${response.status}`);
    }

    const data = await response.json();
    return (data.files || []).map((f: any) => ({ ...f, source: isSharedDrive ? 'shared_drive' : 'my_drive' }));
  } catch (error) {
    console.error('Error fetching subfolders:', error);
    return [];
  }
};

const bytesToHex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

const saveChannel = async (
  accessToken: string,
  channelId: string,
  secret: string,
  fcmToken: string,
  folderId: string,
  action?: 'delete'
) => {
  const response = await fetch(`${BACKEND}/api/register`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ channelId, secret, fcmToken, folderId, action }),
  });
  return response.ok;
};

export const registerWebhook = async (accessToken: string, folderId: string): Promise<boolean> => {
  let channelId = '';
  let secret = '';
  let fcmToken = '';

  try {
    fcmToken = await messaging().getToken();
    if (!fcmToken) return false;

    const idBytes = await Crypto.getRandomBytesAsync(16);
    idBytes[6] = (idBytes[6] & 0x0f) | 0x40;
    idBytes[8] = (idBytes[8] & 0x3f) | 0x80;
    const idHex = bytesToHex(idBytes);
    channelId = `${idHex.slice(0, 8)}-${idHex.slice(8, 12)}-${idHex.slice(12, 16)}-${idHex.slice(16, 20)}-${idHex.slice(20)}`;
    secret = bytesToHex(await Crypto.getRandomBytesAsync(32));
    const saved = await saveChannel(accessToken, channelId, secret, fcmToken, folderId);
    if (!saved) return false;

    const tokenResponse = await fetch(`https://www.googleapis.com/drive/v3/changes/startPageToken?driveId=${folderId}&supportsAllDrives=true`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    if (!tokenResponse.ok) {
      await saveChannel(accessToken, channelId, secret, fcmToken, folderId, 'delete');
      return false;
    }

    const { startPageToken } = await tokenResponse.json();
    const watchUrl = `https://www.googleapis.com/drive/v3/changes/watch?pageToken=${startPageToken}&driveId=${folderId}&includeItemsFromAllDrives=true&supportsAllDrives=true`;
    const response = await fetch(watchUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        id: channelId,
        type: 'web_hook',
        address: `${BACKEND}/api/webhook`,
        token: secret,
      })
    });

    if (!response.ok) {
      await saveChannel(accessToken, channelId, secret, fcmToken, folderId, 'delete');
      return false;
    }

    return true;
  } catch (error) {
    if (channelId && secret && fcmToken) {
      await saveChannel(accessToken, channelId, secret, fcmToken, folderId, 'delete').catch(() => {});
    }
    console.error('Excepción al registrar webhook:', error);
    Alert.alert('Error inesperado', 'Verifica tu conexión a internet.');
    return false;
  }
};
