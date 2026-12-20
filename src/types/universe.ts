export type AdminRole = "admin";

export interface SessionUser {
  email: string;
  name: string;
  role: AdminRole;
}

export interface MemberUser {
  id: string;
  name: string;
  email: string;
  department: string;
  year: string;
  rsvpEventIds: string[];
  createdAt: string;
}

export interface StatHighlight {
  label: string;
  value: string;
}

export interface HomepageContent {
  universeTitle: string;
  universeSubtitle: string;
  heroBadge: string;
  campusName: string;
  missionHighlight: string;
  featuredCalloutTitle: string;
  featuredCalloutBody: string;
  stats: StatHighlight[];
}

export interface AboutContent {
  mission: string;
  vision: string;
  objectives: string[];
  campusContext: string;
}

export interface EventAttendeeSummary {
  name: string;
  department: string;
  year: string;
}

export interface EventItem {
  id: string;
  title: string;
  status: "upcoming" | "past";
  category: "Workshop" | "Study Jam" | "Hackathon" | "Community Talk" | "Cloud Camp";
  date: string;
  time: string;
  venue: string;
  description: string;
  highlights: string[];
  registrationUrl: string;
  imageUrl: string;
  capacityLabel: string;
  featured: boolean;
  registeredCount?: number;
  registeredAttendees?: EventAttendeeSummary[];
}

export interface AnnouncementItem {
  id: string;
  title: string;
  category: "Workshop" | "Study Jam" | "Hackathon" | "Recruitment" | "General";
  pinned: boolean;
  date: string;
  summary: string;
  body: string;
}

export interface SpeakerItem {
  id: string;
  name: string;
  role: string;
  organization: string;
  bio: string;
  expertise: string[];
  sessionTitle: string;
  sessionDetails: string;
  imageUrl: string;
  socials: {
    linkedin?: string;
    github?: string;
    twitter?: string;
    website?: string;
  };
}

export type TeamSection = "faculty" | "member" | "community";

export interface TeamMemberItem {
  id: string;
  section: TeamSection;
  name: string;
  role: string;
  department: string;
  yearOrDesignation: string;
  bio: string;
  imageUrl: string;
  socials: {
    linkedin?: string;
    github?: string;
    email?: string;
  };
}

export interface CollaboratorItem {
  id: string;
  name: string;
  tier: "Industry Partner" | "Sponsor" | "Mentor" | "Community Partner";
  description: string;
  websiteUrl: string;
  logoUrl: string;
}

export interface CollaboratorInquiry {
  id: string;
  organization: string;
  contactName: string;
  email: string;
  type: "Sponsor" | "Mentor" | "Industry Partner" | "Campus Community";
  message: string;
  status: "new" | "reviewed" | "approved";
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "new" | "resolved";
  createdAt: string;
}

export interface MediaItem {
  id: string;
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  uploadedBy: string;
}

export interface PublicUniverseData {
  homepage: HomepageContent;
  about: AboutContent;
  events: EventItem[];
  announcements: AnnouncementItem[];
  speakers: SpeakerItem[];
  team: TeamMemberItem[];
  collaborators: CollaboratorItem[];
  media: MediaItem[];
}

export interface EventRegistrationRecord {
  id: string;
  eventId: string;
  userId: string;
  fullName: string;
  email: string;
  department: string;
  year: string;
  phone: string;
  rollNumber?: string;
  experienceLevel: "Beginner" | "Intermediate" | "Advanced";
  notes?: string;
  status?: "registered" | "cancelled";
  cancelledBy?: "student" | "admin";
  cancelledAt?: string;
  createdAt: string;
}

export interface AdminOverviewData extends PublicUniverseData {
  collaboratorInquiries: CollaboratorInquiry[];
  contactMessages: ContactMessage[];
  memberUsers: MemberUser[];
  eventRegistrations: EventRegistrationRecord[];
}
