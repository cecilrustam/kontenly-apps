export type Platform = 'Instagram' | 'TikTok' | 'Facebook';

export type ContentStatus = 'To Do' | 'In Progress' | 'Published';

export type TabKey = 'home' | 'kalender' | 'konten' | 'monitor' | 'laporan';

export interface UserAccount {
  uid: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface ContentItem {
  id: string;
  userId: string;
  title: string;
  concept: string;
  caption: string;
  platform: Platform;
  status: ContentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleItem {
  id: string;
  userId: string;
  contentId: string;
  contentTitle: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  platform: Platform;
  createdAt: string;
  updatedAt: string;
}

export interface PerformanceMetric {
  id: string;
  userId: string;
  contentId: string;
  contentTitle: string;
  platform: Platform;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  recordedDate: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error';
  message: string;
}
