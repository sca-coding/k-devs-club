export type WorkshopStatus = 'upcoming' | 'ongoing' | 'completed';

export interface Workshop {
  id: string;
  title: string;
  description: string;
  bannerUrl: string;
  startAt: string;
  regDeadline: string;
  status: WorkshopStatus;
  location?: string;
  meetLink?: string;
  meetStartAt?: string;
  createdAt: string;
}

export type Department = 'BCA' | 'MCA' | 'BSc' | 'MSc' | 'BTech' | 'MTech';

export interface Registration {
  id: string;
  workshopId: string;
  name: string;
  email: string;
  whatsapp: string;
  dept: Department;
  qrCode: string;
  passcode: string;
  checkedIn: boolean;
  registeredAt: string;
}

export interface RegistrationWithWorkshop extends Registration {
  workshopTitle: string;
  workshopStartAt: string;
  workshopStatus: WorkshopStatus;
}

export interface Contributor {
  id: string;
  name: string;
  designation: string;
  roleType?: 'mentor' | 'president' | 'vice_president' | 'coordinator' | 'secretary' | 'web_developer' | 'social_media' | 'other';
  session?: string; // e.g. "2026-27"
  order?: number;
  picUrl: string;
  socialLinks: { github?: string; linkedin?: string; twitter?: string; instagram?: string; website?: string };
  createdAt: string;
}

export const DEPARTMENTS: Department[] = ['BCA', 'MCA', 'BSc', 'MSc', 'BTech', 'MTech'];

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  order: number;
  createdAt: string;
}

