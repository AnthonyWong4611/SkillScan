import type { JobRecommendation } from '@/types/jobs';

export interface Resume {
  id?: string;
  fileName: string;
  storagePath: string;
  fileType: string;
  fileHash?: string;
  feedback: string;
  score?: number;
  jobRecommendations?: JobRecommendation[];
  jobRecommendationsFetchedAt?: any;
  uploadedAt: any;
  version: number;
}
