// Google Drive Picker & File Upload Integration for Oliva Website
// Allows users & admins to upload backups, product images, or catalog JSON directly to Google Drive

declare global {
  interface Window {
    google?: any;
    gapi?: any;
  }
}

export interface DriveUploadResult {
  success: boolean;
  fileId?: string;
  fileName?: string;
  webViewLink?: string;
  error?: string;
}

const DRIVE_SCOPES = 'https://www.googleapis.com/auth/drive.file';

class GoogleDriveService {
  private tokenClient: any = null;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  // Check if access token is available and still valid
  public hasValidToken(): boolean {
    return !!this.accessToken && Date.now() < this.tokenExpiry;
  }

  // Get current access token (or prompt sign-in via client-side GSI)
  public async getAccessToken(clientId?: string): Promise<string> {
    if (this.hasValidToken()) {
      return this.accessToken!;
    }

    return new Promise((resolve, reject) => {
      // Ensure Google Identity Services script is present
      if (!window.google?.accounts?.oauth2) {
        reject(new Error('Google Identity Services library not loaded yet.'));
        return;
      }

      // Default or configured Client ID
      const effectiveClientId = clientId || (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID || '';
      if (!effectiveClientId) {
        reject(new Error('Google Client ID not configured. Please provide a Google Client ID in settings.'));
        return;
      }

      try {
        this.tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: effectiveClientId,
          scope: DRIVE_SCOPES,
          callback: (response: any) => {
            if (response.error) {
              reject(new Error(response.error_description || response.error));
              return;
            }
            this.accessToken = response.access_token;
            this.tokenExpiry = Date.now() + (Number(response.expires_in) || 3600) * 1000;
            resolve(response.access_token);
          },
        });

        this.tokenClient.requestAccessToken({ prompt: '' });
      } catch (err: any) {
        reject(err);
      }
    });
  }

  // Upload a text/json file or Blob directly to Google Drive using multipart upload
  public async uploadFile({
    fileName,
    fileContent,
    mimeType = 'application/json',
    folderName = 'Oliva Coffee Backups',
    accessToken,
  }: {
    fileName: string;
    fileContent: string | Blob | File;
    mimeType?: string;
    folderName?: string;
    accessToken: string;
  }): Promise<DriveUploadResult> {
    try {
      // Step 1: Find or create target folder in Google Drive
      let folderId: string | undefined;
      if (folderName) {
        folderId = await this.getOrCreateFolder(folderName, accessToken);
      }

      // Step 2: Prepare metadata
      const metadata: Record<string, any> = {
        name: fileName,
        mimeType: mimeType,
      };

      if (folderId) {
        metadata.parents = [folderId];
      }

      // Step 3: Multipart upload body
      const boundary = '-------314159265358979323846';
      const delimiter = `\r\n--${boundary}\r\n`;
      const closeDelimiter = `\r\n--${boundary}--`;

      let bodyData: any;
      if (typeof fileContent === 'string') {
        bodyData = 
          delimiter +
          'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
          JSON.stringify(metadata) +
          delimiter +
          `Content-Type: ${mimeType}\r\n\r\n` +
          fileContent +
          closeDelimiter;
      } else {
        // Blob / File payload
        const metadataBlob = new Blob([JSON.stringify(metadata)], { type: 'application/json' });
        const form = new FormData();
        form.append('metadata', metadataBlob);
        form.append('file', fileContent);

        const response = await fetch(
          'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
            body: form,
          }
        );

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData?.error?.message || `Drive upload failed with HTTP ${response.status}`);
        }

        const data = await response.json();
        return {
          success: true,
          fileId: data.id,
          fileName: data.name,
          webViewLink: data.webViewLink,
        };
      }

      const response = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': `multipart/related; boundary="${boundary}"`,
          },
          body: bodyData,
        }
      );

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error?.message || `Drive upload failed with HTTP ${response.status}`);
      }

      const data = await response.json();
      return {
        success: true,
        fileId: data.id,
        fileName: data.name,
        webViewLink: data.webViewLink,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Unknown error occurred while uploading to Google Drive',
      };
    }
  }

  // Find existing folder or create a new one in Google Drive
  private async getOrCreateFolder(folderName: string, accessToken: string): Promise<string | undefined> {
    try {
      const q = encodeURIComponent(`mimeType='application/vnd.google-apps.folder' and name='${folderName}' and trashed=false`);
      const searchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (searchRes.ok) {
        const data = await searchRes.json();
        if (data.files && data.files.length > 0) {
          return data.files[0].id;
        }
      }

      // Create folder if not found
      const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: folderName,
          mimeType: 'application/vnd.google-apps.folder',
        }),
      });

      if (createRes.ok) {
        const folder = await createRes.json();
        return folder.id;
      }
    } catch (e) {
      console.warn('Could not ensure Drive folder, uploading to root:', e);
    }
    return undefined;
  }
}

export const googleDriveService = new GoogleDriveService();
