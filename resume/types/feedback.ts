export type FeedbackData = {
  score?: number;
  ats_score?: number;
  overall?: string;
  strengths?: string[];
  weaknesses?: string[];
  improvements?: string[];
  rewrite_example?: string;
  error?: string;
};

export type PriorityAction = {
  id: string;
  title: string;
  description: string;
  iconType: 'warning' | 'bulb' | 'create';
  colorClass: 'red' | 'amber' | 'blue';
};
