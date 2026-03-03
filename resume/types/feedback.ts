export type RewrittenBullet = {
  original?: string;
  improved?: string;
};

export type FeedbackData = {
  score?: number;
  literacy_score?: number;
  ats_score?: number;
  overall?: string;
  strengths?: string[];
  weaknesses?: string[];
  improvements?: string[];
  suggestions?: string[];
  rewrite_example?: string;
  rewritten_bullet?: RewrittenBullet | string;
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
