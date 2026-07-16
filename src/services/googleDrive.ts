export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
}

export const fetchDriveFolders = async (accessToken: string): Promise<DriveFile[]> => {
  try {
    const query = encodeURIComponent("mimeType='application/vnd.google-apps.folder' and trashed=false");
    const response = await fetch(`https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,mimeType)&orderBy=folder,name`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    
    if (!response.ok) {
      throw new Error(`Drive API error: ${response.status}`);
    }
    
    const data = await response.json();
    return data.files || [];
  } catch (error) {
    console.error('Error fetching folders:', error);
    return [];
  }
};
