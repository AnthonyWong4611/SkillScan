import { Platform } from 'react-native';

/**
 * Backend API base URL for resume analysis.
 * Override with EXPO_PUBLIC_ANALYZE_API_URL for local/dev.
 */
const EXPO_API_URL =
  typeof process !== 'undefined'
    ? process.env?.EXPO_PUBLIC_ANALYZE_API_URL?.trim()
    : '';

const IS_LOCAL_WEB_DEV =
  Platform.OS === 'web' &&
  typeof window !== 'undefined' &&
  !!window.location &&
  (window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1');

export const ANALYZE_API_BASE =
  EXPO_API_URL ||
  (IS_LOCAL_WEB_DEV
    ? 'http://localhost:5050'
    : 'https://skillscan-backend.azurewebsites.net'); // faster hosted default

// comment out the ANALYZE_API_BASE block above 
// and uncomment the below if testing on eduroam wifi
// with local backend running at backend/ with python3 server.py
//export const ANALYZE_API_BASE = 'http://192.168.0.169:5050';

export const FALLBACK_ANALYZE_API_BASE = 'https://skillscan-backend.onrender.com'; // fallback hosted backend

export const ANALYZE_ENDPOINT = `${ANALYZE_API_BASE}/analyze`;
export const JOB_RECOMMENDATIONS_ENDPOINT = `${ANALYZE_API_BASE}/jobs/recommendations`;
export const APPLY_FIXES_ENDPOINT = `${ANALYZE_API_BASE}/resume/apply-fixes`;
export const RENDER_STYLED_DRAFT_ENDPOINT = `${ANALYZE_API_BASE}/resume/render-styled-draft`;

/** Max file size for upload (bytes). 10 MB. */
export const MAX_RESUME_SIZE_BYTES = 10 * 1024 * 1024;

/** Max file size for display (e.g. "10 MB"). */
export const MAX_RESUME_SIZE_LABEL = '10 MB';

/** Allowed MIME types for resume upload. */
export const ALLOWED_RESUME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

/** Short label for allowed types (for UI). */
export const ALLOWED_TYPES_LABEL = 'PDF or image (JPEG, PNG, WebP)';

/** AsyncStorage key for last resume feedback (dashboard). */
export const LAST_FEEDBACK_STORAGE_KEY = '@skillscan/last_feedback';
