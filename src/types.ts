export type UserRole = 'citizen' | 'staff' | 'admin';

export type ComplaintStatus =
  | 'Pending'
  | 'Reviewed'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected';

export type ComplaintPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export interface User {
  id: number;
  fullName: string;
  username: string;
  email: string;
  phone: string;
  address: string;
  role: UserRole;
  department: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  iconName: string;
  totalComplaints?: number;
}

export interface ComplaintSummary {
  id: number;
  complaintCode: string;
  title: string;
  description: string;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  isPublic: boolean;
  photoUrl: string | null;
  resolutionPhotoUrl: string | null;
  reporterName: string;
  reporterId?: number;
  reporterEmail?: string;
  reporterPhone?: string;
  assignedStaffId: number | null;
  assignedStaffName: string | null;
  assignedStaffDepartment: string | null;
  adminRemarks: string | null;
  resolutionRemarks: string | null;
  rejectionReason: string | null;
  incidentAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface StatusHistoryItem {
  id: number;
  oldStatus: string | null;
  newStatus: ComplaintStatus;
  remarks: string | null;
  changedByName: string;
  changedByRole: UserRole;
  createdAt: string;
}

export interface AssignmentItem {
  id: number;
  staffId: number;
  staffName: string;
  staffDepartment: string | null;
  assignedByName: string;
  note: string | null;
  assignedAt: string;
}

export interface ComplaintDetail extends ComplaintSummary {
  history: StatusHistoryItem[];
  assignments: AssignmentItem[];
}

export interface NotificationItem {
  id: number;
  complaintId: number | null;
  complaintCode: string | null;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface ContactMessageItem {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface PublicStats {
  totalComplaints: number;
  resolvedComplaints: number;
  inProgressComplaints: number;
  pendingComplaints: number;
  resolutionRate: number;
  activeCommunities: number;
  avgResolutionDays: number;
}

export interface AdminStats {
  totalUsers: number;
  totalCitizens: number;
  totalStaff: number;
  totalComplaints: number;
  pending: number;
  reviewed: number;
  assigned: number;
  inProgress: number;
  resolved: number;
  rejected: number;
  unreadMessages: number;
  monthly: Array<{
    month: string;
    total: number;
    resolved: number;
    pending: number;
  }>;
  byCategory: Array<{
    category: string;
    count: number;
    resolved: number;
  }>;
  staffPerformance: Array<{
    id: number;
    fullName: string;
    department: string | null;
    isActive: boolean;
    totalAssigned: number;
    inProgress: number;
    resolved: number;
  }>;
  recentComplaints: ComplaintSummary[];
  recentUsers: User[];
}
