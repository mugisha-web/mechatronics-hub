
export enum UserRole {
  ADMIN = 'ADMIN',
  SECRETARY = 'SECRETARY',
  MEMBER = 'MEMBER'
}

export enum UserStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  REJECTED = 'rejected'
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  approved: boolean;
  emailVerified: boolean;
  createdAt: number;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  level: number; // 1 to 5
  status: 'planning' | 'in-progress' | 'testing' | 'completed';
}

export interface SessionTask {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'completed';
  createdAt: number;
  createdBy: string;
}

export interface Team {
  id: string;
  name: string;
  projectId: string;
  activeTask: string;
  members: string[]; // uids
  updatedAt: number;
}

export interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  text: string;
  createdAt: number;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  userName: string;
  date: string;
  status: 'present' | 'absent' | 'excused';
}

export interface MeetingNote {
  id: string;
  title: string;
  notes: string;
  createdAt: number;
  author: string;
}
