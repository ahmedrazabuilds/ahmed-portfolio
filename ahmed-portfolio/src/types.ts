export interface Project {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  tags: string;
  link: string;
  featured: boolean;
  slot: number;
  sort: number;
  animation: string;
  imageUrl: string | null;
  imageBlobKey: string | null;
}

export interface Certification {
  id: number;
  title: string;
  issuer: string;
  dateLabel: string;
  link: string;
  sort: number;
  description: string;
  detail: string;
  fileAsset: string;
  fileName: string;
  fileBlobKey: string | null;
  previewBlobKey: string | null;
  fileUrl: string | null;
  previewUrl: string | null;
}

export interface Portfolio {
  isOwner: boolean;
  profile: Record<string, string>;
  projects: Project[];
  skills: Array<{ id: number; category: string; name: string; sort: number }>;
  experience: Array<{
    id: number;
    title: string;
    org: string;
    period: string;
    bullets: string;
    sort: number;
  }>;
  certifications: Certification[];
  remarks: Array<{
    id: number;
    name: string;
    role: string;
    remark: string;
    rating: number;
    createdAt: string;
  }>;
  pendingRemarkCount: number;
  cv: { name: string; url: string } | null;
  unreadCount: number;
}

export interface Message {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AdminRemark {
  id: number;
  name: string;
  role: string;
  remark: string;
  rating: number;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export interface MediaItem {
  id: number;
  name: string;
  blobKey: string;
  contentType: string;
  url: string;
  createdAt: string;
}
