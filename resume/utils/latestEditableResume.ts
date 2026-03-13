import type { LatestEditableResumeSession } from '@/types/resume-editor';

let latestEditableResumeSession: LatestEditableResumeSession | null = null;

export function setLatestEditableResumeSession(session: LatestEditableResumeSession) {
  latestEditableResumeSession = session;
}

export function getLatestEditableResumeSession() {
  return latestEditableResumeSession;
}

export function clearLatestEditableResumeSession() {
  latestEditableResumeSession = null;
}
