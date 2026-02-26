export type FeedbackData = {
  score?: number;
  ats_score?: number;
  overall?: string;
  strengths?: string[];
  weaknesses?: string[];
  improvements?: string[];
  rewrite_example?: string;
  target_roles?: string[];
  role_domain?: string;
  role_keywords?: string[];
  error?: string;
};

export type PriorityAction = {
  id: string;
  title: string;
  description: string;
  iconType: 'warning' | 'bulb' | 'create';
  colorClass: 'red' | 'amber' | 'blue';
};
