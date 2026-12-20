export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;            // 0 = Pazartesi … 6 = Pazar
export type HHMM = string;                                      // "08:30"
export type ISODate = string;                                   // "2027-06-15"
export interface OpeningHour { dayOfWeek: DayOfWeek; opensAt: HHMM | null; closesAt: HHMM | null; isClosed: boolean }
export interface SpecialHour { id: string; startDate: ISODate; endDate: ISODate; isClosed: boolean; opensAt: HHMM | null; closesAt: HHMM | null; note: string | null }
export interface Announcement { id: string; message: string; buttonLabel: string | null; buttonUrl: string | null; startsAt: string; endsAt: string; createdAt: string }
export type IconKey = 'stethoscope' | 'scissors' | 'baby' | 'scan-line' | 'bone' | 'flask-conical' | 'sparkles' | 'syringe' | 'bed' | 'bath' | 'house' | 'heart-pulse' | 'paw-print';
export interface ServiceGroup { id: string; name: string; sortOrder: number }
export interface Service { id: string; groupId: string; title: string; description: string; icon: IconKey; sortOrder: number; isVisible: boolean }
export interface GalleryImage { id: string; storagePath: string; url: string; altText: string; width: number; height: number; sortOrder: number }
export interface SiteSettings { clinicName: string; heroTitle: string; heroSubtitle: string; phoneDisplay: string; phoneE164: string; address: string; mapsUrl: string; instagramUrl: string | null; youtubeUrl: string | null }
export interface SiteContent { settings: SiteSettings; weeklyHours: OpeningHour[]; specialHours: SpecialHour[]; groups: Array<ServiceGroup & { services: Service[] }>; gallery: GalleryImage[]; announcements: Announcement[] }
