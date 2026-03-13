import type { FeedbackData, PriorityAction } from '@/types/feedback';
import type { EditableResumeSuggestion } from '@/types/resume-editor';
import { buildPriorityActions } from '@/utils/feedback';

function normalizeSuggestionText(text: string) {
  return text
    .replace(/^[•*\-\d.\s]+/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function dedupeSuggestions(items: EditableResumeSuggestion[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = normalizeSuggestionText(item.text);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function getSuggestionText(data: FeedbackData): string[] {
  if (Array.isArray(data.improvements) && data.improvements.length > 0) {
    return data.improvements.filter((item): item is string => typeof item === 'string');
  }
  if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
    return data.suggestions.filter((item): item is string => typeof item === 'string');
  }
  return [];
}

export function getRewriteSuggestion(data: FeedbackData): string | null {
  if (typeof data.rewrite_example === 'string' && data.rewrite_example.trim().length > 0) {
    return data.rewrite_example.trim();
  }
  if (typeof data.rewritten_bullet === 'string' && data.rewritten_bullet.trim().length > 0) {
    return data.rewritten_bullet.trim();
  }
  if (
    data.rewritten_bullet &&
    typeof data.rewritten_bullet === 'object' &&
    typeof data.rewritten_bullet.improved === 'string' &&
    data.rewritten_bullet.improved.trim().length > 0
  ) {
    return data.rewritten_bullet.improved.trim();
  }
  return null;
}

export function buildEditableSuggestions(data: FeedbackData): EditableResumeSuggestion[] {
  const weaknesses = data.weaknesses ?? [];
  const improvements = data.improvements ?? [];
  const priorityActions = buildPriorityActions(weaknesses, improvements);
  const suggestionBullets = getSuggestionText(data);
  const rewriteSuggestion = getRewriteSuggestion(data);

  const entries: { id: string; title: string; text: string }[] = [];
  if (rewriteSuggestion) {
    entries.push({
      id: 'rewrite',
      title: 'Suggested rewrite',
      text: rewriteSuggestion,
    });
  }
  suggestionBullets.slice(0, 6).forEach((bullet, index) => {
    entries.push({
      id: `add-${index}`,
      title: `Add this bullet ${index + 1}`,
      text: bullet,
    });
  });

  const baseActions: EditableResumeSuggestion[] = priorityActions.map((item: PriorityAction) => ({
    id: item.id,
    title: item.title,
    text: item.description,
    iconType: item.iconType,
    colorClass: item.colorClass,
  }));

  const suggestionActions: EditableResumeSuggestion[] = entries.map((entry, index) => ({
    id: `suggestion-${entry.id}`,
    title: entry.title,
    text: entry.text,
    iconType: index % 2 === 0 ? 'bulb' : 'create',
    colorClass: 'blue',
  }));

  return dedupeSuggestions([...baseActions, ...suggestionActions]);
}

export function buildSuggestionsEmailBody(data: FeedbackData, suggestions: EditableResumeSuggestion[]) {
  const lines = [
    'Resume feedback suggestions',
    '',
    `Overall: ${data.overall ?? 'No overall assessment provided.'}`,
    '',
    'Suggested changes:',
    ...suggestions.map((item, index) => `${index + 1}. ${item.title}: ${item.text}`),
  ];

  return lines.join('\n');
}
