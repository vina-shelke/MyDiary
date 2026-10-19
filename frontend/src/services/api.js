const API_BASE = '/api';

export class ApiError extends Error {
  constructor(message, status = 500, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export function getAuthToken() {
  return localStorage.getItem('mydiary_token');
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem('mydiary_token', token);
  } else {
    localStorage.removeItem('mydiary_token');
  }
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = new Headers(options.headers || {});

  const token = getAuthToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // Do not set Content-Type if uploading FormData (browser sets boundary automatically)
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    const response = await fetch(url, { ...options, headers });

    if (response.status === 204) {
      return null;
    }

    if (!response.ok) {
      let errorMessage = `Request failed (${response.status})`;
      let errorDetails = null;

      try {
        const errJson = await response.json();
        errorMessage = errJson.message || errorMessage;
        errorDetails = errJson.validationErrors || null;
      } catch {
        // Fallback to status text
        errorMessage = response.statusText || errorMessage;
      }

      if (response.status === 401 || response.status === 403) {
        // Handle session expiry or unauthorized
        if (response.status === 401 && token) {
          setAuthToken(null);
          window.dispatchEvent(new CustomEvent('auth:expired'));
        }
      }

      throw new ApiError(errorMessage, response.status, errorDetails);
    }

    // Check if downloading binary
    const contentType = response.headers.get('content-type');
    if (contentType && (contentType.includes('application/octet-stream') || contentType.includes('application/zip') || contentType.includes('image/'))) {
      return await response.blob();
    }

    return await response.json();
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    // Network interruption or offline
    throw new ApiError('Unable to connect to diary service. Please check your network connection.', 0);
  }
}

export const api = {
  // Auth
  register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  getMe: () => request('/auth/me'),
  deleteAccount: (password) => request('/auth/account', { method: 'DELETE', body: JSON.stringify({ password }) }),

  // Entries
  listEntries: (params = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.append('search', params.search);
    if (params.mood) query.append('mood', params.mood);
    if (params.tag) query.append('tag', params.tag);
    if (params.startDate) query.append('startDate', params.startDate);
    if (params.endDate) query.append('endDate', params.endDate);
    if (params.favoriteOnly) query.append('favoriteOnly', 'true');
    const qs = query.toString();
    return request(`/entries${qs ? `?${qs}` : ''}`);
  },
  getEntry: (id) => request(`/entries/${id}`),
  createEntry: (data) => request('/entries', { method: 'POST', body: JSON.stringify(data) }),
  updateEntry: (id, data) => request(`/entries/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEntry: (id) => request(`/entries/${id}`, { method: 'DELETE' }),
  toggleFavorite: (id) => request(`/entries/${id}/favorite`, { method: 'PATCH' }),
  getOnThisDay: (date) => request(`/entries/on-this-day${date ? `?date=${date}` : ''}`),
  getMoods: () => request('/entries/moods'),
  getTags: () => request('/entries/tags'),

  // Attachments (Photos, Audio, Drawings, Diagrams)
  uploadPhotos: (entryId, files, captions = [], nonces = [], encryptedMetadata = [], types = [], displayOrders = []) => {
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file);
    }
    for (const caption of captions) {
      formData.append('captions', caption || '');
    }
    for (const nonce of nonces) {
      formData.append('nonces', nonce || '');
    }
    for (const meta of encryptedMetadata) {
      formData.append('encryptedMetadata', meta || '');
    }
    for (const type of types) {
      formData.append('types', type || 'photo');
    }
    for (const order of displayOrders) {
      formData.append('displayOrders', order !== undefined ? String(order) : '0');
    }
    return request(`/entries/${entryId}/attachments`, { method: 'POST', body: formData });
  },
  uploadAttachments: (entryId, files, captions = [], nonces = [], encryptedMetadata = [], types = [], displayOrders = []) => {
    return api.uploadPhotos(entryId, files, captions, nonces, encryptedMetadata, types, displayOrders);
  },
  reorderAttachments: (entryId, attachmentIds) => request(`/entries/${entryId}/attachments/reorder`, {
    method: 'PUT',
    body: JSON.stringify(attachmentIds)
  }),
  updatePhotoCaption: (photoId, caption) => request(`/attachments/${photoId}/caption`, { method: 'PATCH', body: JSON.stringify({ caption }) }),
  deletePhoto: (photoId) => request(`/attachments/${photoId}`, { method: 'DELETE' }),
  deleteAttachment: (photoId) => request(`/attachments/${photoId}`, { method: 'DELETE' }),

  // Vault (End-to-End Encryption)
  getVault: () => request('/vault'),
  setupVault: (data) => request('/vault/setup', { method: 'POST', body: JSON.stringify(data) }),
  rewrapVault: (data) => request('/vault/rewrap', { method: 'PUT', body: JSON.stringify(data) }),

  // Preferences
  getPreferences: () => request('/preferences'),
  updatePreferences: (data) => request('/preferences', { method: 'PUT', body: JSON.stringify(data) }),

  // Backup & Restore
  exportBackup: () => request('/backup/export'),
  restoreBackup: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return request('/backup/restore', { method: 'POST', body: formData });
  }
};
