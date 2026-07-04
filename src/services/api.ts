import { Token, User, DashboardState, ReportStats, AuditLog } from '../types';

const API_BASE = '/api';

// Retrieve JWT token from local storage
export function getAuthToken(): string | null {
  return localStorage.getItem('officer_jwt_token');
}

// Save JWT token
export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem('officer_jwt_token', token);
  } else {
    localStorage.removeItem('officer_jwt_token');
  }
}

// Retrieve active officer session
export function getSavedOfficer(): User | null {
  const saved = localStorage.getItem('officer_user_data');
  return saved ? JSON.parse(saved) : null;
}

// Save active officer session
export function setSavedOfficer(user: User | null) {
  if (user) {
    localStorage.setItem('officer_user_data', JSON.stringify(user));
  } else {
    localStorage.removeItem('officer_user_data');
  }
}

// Retrieve active citizen session
export function getSavedCitizen() {
  const saved = localStorage.getItem('citizen_user_data');
  return saved ? JSON.parse(saved) : null;
}

export function setSavedCitizen(citizen: any | null) {
  if (citizen) {
    localStorage.setItem('citizen_user_data', JSON.stringify(citizen));
  } else {
    localStorage.removeItem('citizen_user_data');
  }
}

// Generic fetch wrapper with Authorization header
async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Network response was not ok');
  }

  return data as T;
}

export const api = {
  // Auth
  registerOfficer: (body: any) => 
    request<{ message: string; user: User }>('/register', {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  loginOfficer: (body: any) => 
    request<{ token: string; user: User }>('/login', {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  loginCitizen: (body: any) => 
    request<{ message: string; citizen: any }>('/citizen/login', {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  // Citizen bookings
  bookToken: (body: any) => 
    request<{ token: Token & { qrCode: string; queuePosition: number; estimatedTime: string } }>('/token', {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  getTokenDetails: (id: string) => 
    request<{ token: Token & { qrCode: string; queuePosition: number; estimatedTime: string } }>(`/token/${id}`),

  getLiveQueue: () => 
    request<DashboardState>('/queue'),

  // Officer Operations
  callNext: (body: { serviceName: string; sessionName: string; counterNumber: number }) => 
    request<{ message: string; token: Token }>('/call-next', {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  completeToken: (tokenId: string) => 
    request<{ message: string }>('/complete', {
      method: 'POST',
      body: JSON.stringify({ tokenId })
    }),

  markNoShow: (tokenId: string) => 
    request<{ message: string }>('/noshow', {
      method: 'POST',
      body: JSON.stringify({ tokenId })
    }),

  recallToken: (tokenId: string) => 
    request<{ message: string }>('/recall', {
      method: 'POST',
      body: JSON.stringify({ tokenId })
    }),

  skipToken: (tokenId: string) => 
    request<{ message: string }>('/skip', {
      method: 'POST',
      body: JSON.stringify({ tokenId })
    }),

  resetQueue: (body: { serviceName?: string; sessionName?: string }) => 
    request<{ message: string }>('/reset', {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  // Reports
  getDailyReport: () => 
    request<ReportStats>('/reports/daily'),

  getMonthlyReport: () => 
    request<ReportStats>('/reports/monthly'),

  getAuditLogs: () => 
    request<AuditLog[]>('/reports/logs'),

  // SMS dispatch (Mock API)
  sendSmsNotification: (body: { tokenNumber: string; mobile: string; estimatedWaitTime: string; queueStatus: string }) =>
    request<{ success: boolean; message: string; smsBody: string }>('/sms/send', {
      method: 'POST',
      body: JSON.stringify(body)
    })
};
