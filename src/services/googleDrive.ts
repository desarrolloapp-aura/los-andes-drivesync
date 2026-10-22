import { Alert } from 'react-native';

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

export const registerWebhook = async (accessToken: string, folderId: string): Promise<boolean> => {
  try {
    console.log(`Obteniendo StartPageToken para la Unidad Compartida: ${folderId}`);
    
    const tokenResponse = await fetch(`https://www.googleapis.com/drive/v3/changes/startPageToken?driveId=${folderId}&supportsAllDrives=true`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    
    if (!tokenResponse.ok) {
      const err = await tokenResponse.text();
      console.error('Error startPageToken:', err);
      return false;
    }
    
    const { startPageToken } = await tokenResponse.json();

    console.log(`Registrando webhook (changes.watch) con token ${startPageToken}`);
    const watchUrl = `https://www.googleapis.com/drive/v3/changes/watch?pageToken=${startPageToken}&driveId=${folderId}&includeItemsFromAllDrives=true&supportsAllDrives=true`;

    const response = await fetch(watchUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        id: `aura-sh-${folderId.substring(0,5)}-${Date.now().toString().slice(-6)}`,
        type: 'web_hook',
        address: 'https://vercel-backend-delta-drab.vercel.app/api/webhook'
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Error al registrar webhook:', errorText);
      return false;
    }
    
    console.log(`Webhook registrado con éxito para Shared Drive: ${folderId}`);
    return true;
  } catch (error) {
    console.error('Excepción al registrar webhook:', error);
    Alert.alert('Error inesperado', 'Verifica tu conexión a internet.');
    return false;
  }
};
