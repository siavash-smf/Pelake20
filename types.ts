export interface BlogPost {
  title: string;
  content: string; // Markdown format
  excerpt?: string;
  keywords?: string[];
  sources?: string[];
}

export interface WordPressConfig {
  url: string;
  username: string;
  appPassword: string;
}

export enum AppStatus {
  IDLE = 'IDLE',
  GENERATING = 'GENERATING',
  REVIEW = 'REVIEW',
  PUBLISHING = 'PUBLISHING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}

export interface GenerationError {
  message: string;
  details?: string;
}