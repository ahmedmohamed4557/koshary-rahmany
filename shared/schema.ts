export interface Branch {
  BranchID: number;
  BranchName: string;
  CreatedAt: string;
}

export interface Role {
  RoleID: number;
  RoleName: string;
}

export interface User {
  UserID: number;
  FullName: string;
  Username: string;
  PasswordHash?: string;
  RoleID: number;
  BranchID: number | null;
  IsActive: boolean;
  CreatedAt: string;
  RoleName?: string;
  BranchName?: string;
}

export interface Section {
  SectionID: number;
  SectionName: string;
  BranchID: number;
  ManagerID: number | null;
  CreatedAt: string;
  ManagerName?: string;
}

export interface Item {
  ItemID: number;
  ItemName: string;
  SectionID: number;
  BranchID: number;
  IsActive: boolean;
  CreatedAt: string;
  SectionName?: string;
}

export interface Report {
  ReportID: number;
  Title: string;
  Description: string;
  FromUserID: number;
  ToSectionID: number;
  BranchID: number;
  Status: 'Pending' | 'InProgress' | 'Done' | 'Expired';
  CreatedAt: string;
  ExpireTime: string;
  CompletedAt: string | null;
  FromUserName?: string;
  SectionName?: string;
}

export interface Worker {
  WorkerID: number;
  WorkerName: string;
  BranchID: number;
  SectionID: number;
  HireDate: string;
  IsActive: boolean;
  SectionName?: string;
  BranchName?: string;
}

export interface Attendance {
  AttendanceID: number;
  WorkerID: number;
  Date: string;
  Status: 'Present' | 'Absent' | 'Leave' | 'Permission';
  Notes: string | null;
  WorkerName?: string;
}

export interface Penalty {
  PenaltyID: number;
  WorkerID: number;
  Amount: number;
  Reason: string;
  Date: string;
  WorkerName?: string;
}

export interface Leave {
  LeaveID: number;
  WorkerID: number;
  StartDate: string;
  EndDate: string;
  Reason: string;
  ApprovedBy: number | null;
  WorkerName?: string;
  ApprovedByName?: string;
}

export interface DatabaseSettings {
  SettingID: number;
  ServerName: string;
  DatabaseName: string;
  DbUser: string;
  DbPassword: string;
  IsConnected: boolean;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export type RoleName = 'Admin' | 'SuperManager' | 'BranchManager' | 'SectionManager' | 'KitchenManager' | 'KitchenReports' | 'Worker';

export const ROLES: Record<RoleName, number> = {
  Admin: 1,
  SuperManager: 2,
  BranchManager: 3,
  SectionManager: 4,
  KitchenManager: 5,
  KitchenReports: 6,
  Worker: 7,
};

export const ROLE_NAMES: Record<number, string> = {
  1: 'Admin',
  2: 'SuperManager',
  3: 'BranchManager',
  4: 'SectionManager',
  5: 'KitchenManager',
  6: 'KitchenReports',
  7: 'Worker',
};

export const ROLE_NAMES_AR: Record<number, string> = {
  1: 'مدير النظام',
  2: 'مدير عام',
  3: 'مدير فرع',
  4: 'مدير قسم',
  5: 'مدير مطبخ',
  6: 'تقارير مطبخ',
  7: 'عامل',
};

export const REPORT_STATUS_AR: Record<string, string> = {
  Pending: 'قيد الانتظار',
  InProgress: 'جاري التنفيذ',
  Done: 'مكتمل',
  Expired: 'منتهي',
};

export const ATTENDANCE_STATUS_AR: Record<string, string> = {
  Present: 'حاضر',
  Absent: 'غائب',
  Leave: 'إجازة',
  Permission: 'إذن',
};
