/**
 * Backend API base URL for resume analysis.
 * Override with EXPO_PUBLIC_ANALYZE_API_URL for local/dev.
 */
export const ANALYZE_API_BASE =
  (typeof process !== 'undefined' &&
    process.env?.EXPO_PUBLIC_ANALYZE_API_URL) ||
  'https://skillscan-backend.onrender.com';
  // for local testing, use below
  // 'http://127.0.0.1:5050';

export const ANALYZE_ENDPOINT = `${ANALYZE_API_BASE}/analyze`;
export const JOB_RECOMMENDATIONS_ENDPOINT = `${ANALYZE_API_BASE}/jobs/recommendations`;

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
