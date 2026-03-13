export type RewrittenBullet = {
  original?: string;
  improved?: string;
};

export type ParsedResumeDate = {
  year?: number | null;
  month?: number | null;
  source?: string | null;
};

export type ParsedResumeExperienceItem = {
  title?: string | null;
  org?: string | null;
  location?: string | null;
  start_date?: ParsedResumeDate | null;
  end_date?: ParsedResumeDate | null;
  is_current?: boolean | null;
  bullets?: string[];
  raw_text?: string | null;
};

export type ParsedResumeEducationItem = {
  school?: string | null;
  degree?: string | null;
  field?: string | null;
  location?: string | null;
  start_date?: ParsedResumeDate | null;
  end_date?: ParsedResumeDate | null;
  gpa?: string | null;
  details?: string[];
};

export type ParsedResumeProjectItem = {
  name?: string | null;
  links?: string[];
  bullets?: string[];
  tech?: string[];
  raw_text?: string | null;
};

export type ParsedResumeSkillItem = {
  category?: string | null;
  skills?: string[];
};

export type ParsedResume = {
  summary?: string | null;
  experience?: ParsedResumeExperienceItem[];
  education?: ParsedResumeEducationItem[];
  projects?: ParsedResumeProjectItem[];
  skills?: ParsedResumeSkillItem[];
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
  parsed_resume?: ParsedResume;
  error?: string;
};

export type PriorityAction = {
  id: string;
  title: string;
  description: string;
  iconType: 'warning' | 'bulb' | 'create';
  colorClass: 'red' | 'amber' | 'blue';
};
