export interface JobRecommendation {
  id: string;
  title: string;
  company: string;
  location: string;
  applyUrl: string;
  source: 'adzuna';
  postedAt?: string;
  summary?: string;
  salaryMin?: number;
  salaryMax?: number;
  logoUrl?: string | null;
}