export type ServiceType = 'Driving License' | 'Aadhaar Verification';
export type SessionType = 'Morning' | 'Evening';

export type TokenStatus = 'Waiting' | 'Called' | 'Serving' | 'Completed' | 'No Show';

export interface Token {
  id: string;
  tokenNumber: string;
  serviceName: ServiceType;
  sessionName: SessionType;
  citizenName: string;
  govId: string;
  mobile?: string;
  status: TokenStatus;
  counterNumber?: number;
  bookingTime: string;
  calledTime?: string;
  completedTime?: string;
  estimatedTime?: string;
  queuePosition?: number;
  qrCode?: string;
}

export interface User {
  id: string;
  username: string;
  role: 'Officer' | 'Admin';
  counter?: number;
}

export interface DashboardState {
  nowServing: Token | null;
  counterStatuses: Record<number, Token | null>;
  waitingCount: number;
  totalTokensIssuedToday: number;
  completedTokens: number;
  noShowTokens: number;
  recentCalls: Token[];
}

export interface AuditLog {
  id: string;
  timestamp: string;
  action: string;
  userId?: string;
  username?: string;
  details: string;
}

export interface ReportStats {
  totalTokens: number;
  completed: number;
  noShow: number;
  avgWaitingTimeMinutes: number;
  busyHours: { hour: string; count: number }[];
  tokens: Token[];
}
