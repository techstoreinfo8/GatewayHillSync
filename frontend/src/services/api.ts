
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export interface HealthResponse {
  success: boolean;
  message: string;
  timestamp: string;
}

export async function checkBackendHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE_URL}/api/health`);

  if (!response.ok) {
    throw new Error('Backend connection failed');
  }

  return response.json() as Promise<HealthResponse>;
}

export interface VideoUploadResponse {
  success: boolean;
  message: string;
  video: {
    filename: string;
    originalName: string;
    size: number;
    path: string;
  };
}


export function uploadVideo(
  video: File,
  onProgress?: (progress: number) => void,
): Promise<VideoUploadResponse> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('video', video);

    const xhr = new XMLHttpRequest();

    xhr.open('POST', `${API_BASE_URL}/api/upload/video`);
    xhr.withCredentials = true;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const progress = Math.round(
          (event.loaded / event.total) * 100,
        );
        onProgress?.(progress);
      }
    };

    xhr.onload = () => {
      try {
        const result = JSON.parse(xhr.responseText);

        if (xhr.status >= 200 && xhr.status < 300 && result.success) {
          resolve(result as VideoUploadResponse);
        } else {
          reject(new Error(result.message || 'Video upload failed.'));
        }
      } catch {
        reject(new Error('Invalid response from upload server.'));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error during video upload.'));
    };

    xhr.send(formData);
  });
}


export interface YouTubePublishResponse {
  success: boolean;
  message: string;
  videoId: string;
  privacyStatus: string;
  videoUrl: string;
}

export async function publishToYouTube(
  filename: string,
  title: string,
  description: string,
  privacyStatus: 'private' | 'unlisted' | 'public',
): Promise<YouTubePublishResponse> {
  const response = await fetch(`${API_BASE_URL}/api/youtube/publish`, {
  method: 'POST',
  credentials: 'include',
  headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ filename, title, description, privacyStatus }),
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || 'YouTube publishing failed.');
  }

  return result as YouTubePublishResponse;
}


export interface TemporaryMediaUploadResponse {
  success: boolean;
  message: string;
  media: {
    path: string;
    originalName: string;
    mimetype: string;
    size: number;
    signedUrl: string;
  };
}

export function uploadTemporaryMedia(
  media: File,
  onProgress?: (progress: number) => void,
): Promise<TemporaryMediaUploadResponse> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append('media', media);

    const xhr = new XMLHttpRequest();

    xhr.open('POST', `${API_BASE_URL}/api/upload/temporary-media`);
    xhr.withCredentials = true;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const progress = Math.round(
          (event.loaded / event.total) * 100,
        );
        onProgress?.(progress);
      }
    };

    xhr.onload = () => {
      try {
        const result = JSON.parse(xhr.responseText);

        if (xhr.status >= 200 && xhr.status < 300 && result.success) {
          resolve(result as TemporaryMediaUploadResponse);
        } else {
          reject(
            new Error(result.message || 'Temporary media upload failed.'),
          );
        }
      } catch {
        reject(new Error('Invalid response from upload server.'));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error during temporary media upload.'));
    };

    xhr.send(formData);
  });
}
export interface AuthResponse {
  success?: boolean;
  authenticated?: boolean;
  message?: string;
}

export async function checkAdminSession(): Promise<boolean> {
  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error('Unable to check login status.');
  }

  const result = await response.json() as AuthResponse;
  return result.authenticated === true;
}

export async function adminLogin(password: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ password }),
  });

  const result = await response.json() as AuthResponse;

  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Login failed.');
  }
}

export async function adminLogout(): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });

  const result = await response.json() as AuthResponse;

  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Logout failed.');
  }
}