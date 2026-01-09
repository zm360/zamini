
export type RestorationMode = 'colorize' | 'repair' | 'full-restore';

export interface RestorationRequest {
  image: string; // base64
  mode: RestorationMode;
  description?: string;
}

export interface HistoryItem {
  id: string;
  original: string;
  restored: string;
  mode: RestorationMode;
  timestamp: number;
}
