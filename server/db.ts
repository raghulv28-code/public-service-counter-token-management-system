import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  role: 'Officer' | 'Admin';
  counter?: number;
}

export interface Citizen {
  id: string;
  name: string;
  govId: string;
  mobile?: string;
  lastLogin: string;
}

export interface Token {
  id: string;
  tokenNumber: string; // DL-M-001, DL-E-001, AV-M-001, etc.
  serviceName: 'Driving License' | 'Aadhaar Verification';
  sessionName: 'Morning' | 'Evening';
  citizenName: string;
  govId: string;
  mobile?: string;
  status: 'Waiting' | 'Called' | 'Serving' | 'Completed' | 'No Show';
  counterNumber?: number;
  bookingTime: string;
  calledTime?: string;
  completedTime?: string;
  estimatedTime?: string;
  queuePosition?: number;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  action: string;
  userId?: string;
  username?: string;
  details: string;
}

interface DatabaseSchema {
  users: User[];
  citizens: Citizen[];
  tokens: Token[];
  auditLogs: AuditLog[];
}

class LocalDB {
  private data: DatabaseSchema = {
    users: [],
    citizens: [],
    tokens: [],
    auditLogs: []
  };

  constructor() {
    this.init();
  }

  private init() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    if (fs.existsSync(DB_FILE)) {
      try {
        const fileContent = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(fileContent);
      } catch (e) {
        console.error('Error reading local database, resetting...', e);
        this.seedInitialData();
      }
    } else {
      this.seedInitialData();
    }
  }

  private save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Error saving local database:', e);
    }
  }

  private seedInitialData() {
    console.log('Seeding initial database data...');
    const salt = bcrypt.genSaltSync(10);
    const defaultPasswordHash = bcrypt.hashSync('officer123', salt);

    // Seed Officers
    this.data.users = [
      {
        id: 'u1',
        username: 'officer1',
        passwordHash: defaultPasswordHash,
        role: 'Officer',
        counter: 1
      },
      {
        id: 'u2',
        username: 'officer2',
        passwordHash: defaultPasswordHash,
        role: 'Officer',
        counter: 2
      },
      {
        id: 'u3',
        username: 'admin',
        passwordHash: bcrypt.hashSync('admin123', salt),
        role: 'Admin',
        counter: 3
      }
    ];

    // Seed Citizens
    this.data.citizens = [
      {
        id: 'c1',
        name: 'Rajesh Kumar',
        govId: '1234-5678-9012',
        mobile: '9876543210',
        lastLogin: new Date().toISOString()
      },
      {
        id: 'c2',
        name: 'Priya Patel',
        govId: '9876-5432-1098',
        mobile: '9123456789',
        lastLogin: new Date().toISOString()
      },
      {
        id: 'c3',
        name: 'Amit Singh',
        govId: '5555-4444-3333',
        mobile: '9345678901',
        lastLogin: new Date().toISOString()
      },
      {
        id: 'c4',
        name: 'Sunita Sharma',
        govId: '1111-2222-3333',
        mobile: '9456789012',
        lastLogin: new Date().toISOString()
      }
    ];

    // Generate historic & current tokens to populate reports and dashboards
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    // Seed Yesterday's data for charts and statistics
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    const yesterdayTokens: Token[] = [
      {
        id: 't-y1',
        tokenNumber: 'DL-M-001',
        serviceName: 'Driving License',
        sessionName: 'Morning',
        citizenName: 'Ramesh Sharma',
        govId: '9999-8888-7777',
        status: 'Completed',
        counterNumber: 1,
        bookingTime: `${yesterdayStr}T09:15:00.000Z`,
        calledTime: `${yesterdayStr}T09:20:00.000Z`,
        completedTime: `${yesterdayStr}T09:35:00.000Z`
      },
      {
        id: 't-y2',
        tokenNumber: 'DL-M-002',
        serviceName: 'Driving License',
        sessionName: 'Morning',
        citizenName: 'Anil Gupta',
        govId: '8888-7777-6666',
        status: 'Completed',
        counterNumber: 2,
        bookingTime: `${yesterdayStr}T09:30:00.000Z`,
        calledTime: `${yesterdayStr}T09:42:00.000Z`,
        completedTime: `${yesterdayStr}T09:58:00.000Z`
      },
      {
        id: 't-y3',
        tokenNumber: 'AV-M-001',
        serviceName: 'Aadhaar Verification',
        sessionName: 'Morning',
        citizenName: 'Karan Mehra',
        govId: '7777-6666-5555',
        status: 'No Show',
        counterNumber: 3,
        bookingTime: `${yesterdayStr}T10:00:00.000Z`,
        calledTime: `${yesterdayStr}T10:15:00.000Z`,
        completedTime: undefined
      },
      {
        id: 't-y4',
        tokenNumber: 'AV-M-002',
        serviceName: 'Aadhaar Verification',
        sessionName: 'Morning',
        citizenName: 'Neha Jha',
        govId: '6666-5555-4444',
        status: 'Completed',
        counterNumber: 3,
        bookingTime: `${yesterdayStr}T10:20:00.000Z`,
        calledTime: `${yesterdayStr}T10:30:00.000Z`,
        completedTime: `${yesterdayStr}T10:45:00.000Z`
      },
      {
        id: 't-y5',
        tokenNumber: 'DL-E-001',
        serviceName: 'Driving License',
        sessionName: 'Evening',
        citizenName: 'Vikram Seth',
        govId: '1212-3434-5656',
        status: 'Completed',
        counterNumber: 1,
        bookingTime: `${yesterdayStr}T14:10:00.000Z`,
        calledTime: `${yesterdayStr}T14:15:00.000Z`,
        completedTime: `${yesterdayStr}T14:32:00.000Z`
      },
      {
        id: 't-y6',
        tokenNumber: 'AV-E-001',
        serviceName: 'Aadhaar Verification',
        sessionName: 'Evening',
        citizenName: 'Maya Ali',
        govId: '2323-4545-6767',
        status: 'Completed',
        counterNumber: 2,
        bookingTime: `${yesterdayStr}T15:00:00.000Z`,
        calledTime: `${yesterdayStr}T15:10:00.000Z`,
        completedTime: `${yesterdayStr}T15:25:00.000Z`
      }
    ];

    // Seed Today's active queue tokens
    const todayTokens: Token[] = [
      {
        id: 't-t1',
        tokenNumber: 'DL-M-001',
        serviceName: 'Driving License',
        sessionName: 'Morning',
        citizenName: 'Rajesh Kumar',
        govId: '1234-5678-9012',
        status: 'Completed',
        counterNumber: 1,
        bookingTime: `${todayStr}T09:05:00.000Z`,
        calledTime: `${todayStr}T09:10:00.000Z`,
        completedTime: `${todayStr}T09:22:00.000Z`
      },
      {
        id: 't-t2',
        tokenNumber: 'DL-M-002',
        serviceName: 'Driving License',
        sessionName: 'Morning',
        citizenName: 'Priya Patel',
        govId: '9876-5432-1098',
        status: 'Serving',
        counterNumber: 2,
        bookingTime: `${todayStr}T09:15:00.000Z`,
        calledTime: `${todayStr}T09:25:00.000Z`,
        completedTime: undefined
      },
      {
        id: 't-t3',
        tokenNumber: 'AV-M-001',
        serviceName: 'Aadhaar Verification',
        sessionName: 'Morning',
        citizenName: 'Amit Singh',
        govId: '5555-4444-3333',
        status: 'Waiting',
        bookingTime: `${todayStr}T09:20:00.000Z`,
        queuePosition: 1,
        estimatedTime: '15 mins'
      },
      {
        id: 't-t4',
        tokenNumber: 'DL-M-003',
        serviceName: 'Driving License',
        sessionName: 'Morning',
        citizenName: 'Sunita Sharma',
        govId: '1111-2222-3333',
        status: 'Waiting',
        bookingTime: `${todayStr}T09:35:00.000Z`,
        queuePosition: 1,
        estimatedTime: '20 mins'
      },
      {
        id: 't-t5',
        tokenNumber: 'DL-M-004',
        serviceName: 'Driving License',
        sessionName: 'Morning',
        citizenName: 'Kunal Kapoor',
        govId: '2222-3333-4444',
        status: 'No Show',
        counterNumber: 1,
        bookingTime: `${todayStr}T09:10:00.000Z`,
        calledTime: `${todayStr}T09:30:00.000Z`
      }
    ];

    this.data.tokens = [...yesterdayTokens, ...todayTokens];

    // Seed Audit Logs
    this.data.auditLogs = [
      {
        id: 'log-1',
        timestamp: `${todayStr}T09:00:00.000Z`,
        action: 'QUEUE_RESET',
        details: 'Daily counters restarted.'
      },
      {
        id: 'log-2',
        timestamp: `${todayStr}T09:10:00.000Z`,
        action: 'CALL_NEXT',
        userId: 'u1',
        username: 'officer1',
        details: 'Called Token DL-M-001 to Counter 1.'
      },
      {
        id: 'log-3',
        timestamp: `${todayStr}T09:22:00.000Z`,
        action: 'COMPLETE_TOKEN',
        userId: 'u1',
        username: 'officer1',
        details: 'Completed Token DL-M-001 at Counter 1.'
      },
      {
        id: 'log-4',
        timestamp: `${todayStr}T09:25:00.000Z`,
        action: 'CALL_NEXT',
        userId: 'u2',
        username: 'officer2',
        details: 'Called Token DL-M-002 to Counter 2.'
      }
    ];

    this.save();
  }

  // --- Collection Queries & Helpers ---

  getUsers(): User[] {
    return this.data.users;
  }

  findUser(query: Partial<User>): User | undefined {
    return this.data.users.find(u => {
      return Object.entries(query).every(([key, val]) => (u as any)[key] === val);
    });
  }

  createUser(user: Omit<User, 'id'>): User {
    const newUser: User = {
      ...user,
      id: 'u-' + Math.random().toString(36).substr(2, 9)
    };
    this.data.users.push(newUser);
    this.save();
    return newUser;
  }

  updateUser(id: string, updates: Partial<User>): User | undefined {
    const user = this.data.users.find(u => u.id === id);
    if (user) {
      Object.assign(user, updates);
      this.save();
    }
    return user;
  }

  getCitizens(): Citizen[] {
    return this.data.citizens;
  }

  findCitizen(query: Partial<Citizen>): Citizen | undefined {
    return this.data.citizens.find(c => {
      return Object.entries(query).every(([key, val]) => (c as any)[key] === val);
    });
  }

  createCitizen(citizen: Omit<Citizen, 'id' | 'lastLogin'>): Citizen {
    const existing = this.findCitizen({ govId: citizen.govId });
    if (existing) {
      existing.lastLogin = new Date().toISOString();
      if (citizen.name) existing.name = citizen.name;
      if (citizen.mobile) existing.mobile = citizen.mobile;
      this.save();
      return existing;
    }
    const newCitizen: Citizen = {
      ...citizen,
      id: 'c-' + Math.random().toString(36).substr(2, 9),
      lastLogin: new Date().toISOString()
    };
    this.data.citizens.push(newCitizen);
    this.save();
    return newCitizen;
  }

  getTokens(): Token[] {
    return this.data.tokens;
  }

  findTokens(query: Partial<Token>): Token[] {
    return this.data.tokens.filter(t => {
      return Object.entries(query).every(([key, val]) => (t as any)[key] === val);
    });
  }

  findToken(query: Partial<Token>): Token | undefined {
    return this.data.tokens.find(t => {
      return Object.entries(query).every(([key, val]) => (t as any)[key] === val);
    });
  }

  createToken(token: Omit<Token, 'id'>): Token {
    const newToken: Token = {
      ...token,
      id: 't-' + Math.random().toString(36).substr(2, 9)
    };
    this.data.tokens.push(newToken);
    this.save();
    return newToken;
  }

  updateToken(id: string, updates: Partial<Token>): Token | undefined {
    const token = this.data.tokens.find(t => t.id === id);
    if (token) {
      Object.assign(token, updates);
      this.save();
    }
    return token;
  }

  getAuditLogs(): AuditLog[] {
    return this.data.auditLogs;
  }

  createAuditLog(log: Omit<AuditLog, 'id' | 'timestamp'>): AuditLog {
    const newLog: AuditLog = {
      ...log,
      id: 'log-' + Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString()
    };
    this.data.auditLogs.unshift(newLog); // Put latest logs first
    this.save();
    return newLog;
  }

  // Helper to reset the day's tokens for testing/clearing the queue
  resetQueue(serviceName?: 'Driving License' | 'Aadhaar Verification', sessionName?: 'Morning' | 'Evening') {
    const todayStr = new Date().toISOString().split('T')[0];
    
    this.data.tokens = this.data.tokens.filter(t => {
      // Keep other days' tokens or other service/session tokens
      const isToday = t.bookingTime.startsWith(todayStr);
      if (!isToday) return true;
      
      const matchService = !serviceName || t.serviceName === serviceName;
      const matchSession = !sessionName || t.sessionName === sessionName;
      
      return !(matchService && matchSession);
    });
    
    this.save();
  }
}

export const db = new LocalDB();
