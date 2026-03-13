import type { PriorityAction } from '@/types/feedback';

export type EditableResumeSuggestion = {
  id: string;
  title: string;
  text: string;
  iconType: PriorityAction['iconType'];
  colorClass: PriorityAction['colorClass'];
};

export type ResumeOverlayPlacement = {
  top: number;
  left: number;
  width: number;
};

export type LatestEditableResumeSession = {
  resumeId?: string;
  uri?: string;
  name?: string;
  type?: string;
  feedback: string;
  suggestions: EditableResumeSuggestion[];
  updatedAt: number;
};
