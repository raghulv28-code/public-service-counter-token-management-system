import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import path from 'path';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import QRCode from 'qrcode';

import { db, Token, User, Citizen, AuditLog } from './server/db';

const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretcounterkey_2026';

// Initialize Express, HTTP, and Socket.IO
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Helper: JWT authentication middleware
function authenticateToken(req: any, res: any, next: any) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}

// Helper: Calculate queue metrics for a specific token
function calculateTokenMetrics(token: Token): { queuePosition: number; estimatedWaitTime: string } {
  if (token.status !== 'Waiting') {
    return { queuePosition: 0, estimatedWaitTime: token.status === 'Called' || token.status === 'Serving' ? 'Proceed to Counter' : '--' };
  }

  // Get all active waiting tokens for this specific service and session
  const waitingTokens = db.findTokens({
    serviceName: token.serviceName,
    sessionName: token.sessionName,
    status: 'Waiting'
  }).sort((a, b) => new Date(a.bookingTime).getTime() - new Date(b.bookingTime).getTime());

  const idx = waitingTokens.findIndex(t => t.id === token.id);
  const queuePosition = idx >= 0 ? idx + 1 : 1;
  const waitMinutes = queuePosition * 15;

  return {
    queuePosition,
    estimatedWaitTime: `${waitMinutes} mins`
  };
}

// Helper: Generate structured live dashboard state
function getLiveDashboardState() {
  const todayStr = new Date().toISOString().split('T')[0];
  const todayTokens = db.getTokens().filter(t => t.bookingTime.startsWith(todayStr));

  const totalTokensToday = todayTokens.length;
  const completedCount = todayTokens.filter(t => t.status === 'Completed').length;
  const noShowCount = todayTokens.filter(t => t.status === 'No Show').length;
  const waitingCount = todayTokens.filter(t => t.status === 'Waiting').length;

  // Active callers currently being served or called
  const activeCalls = todayTokens
    .filter(t => t.status === 'Called' || t.status === 'Serving')
    .sort((a, b) => {
      const timeA = new Date(a.calledTime || a.bookingTime).getTime();
      const timeB = new Date(b.calledTime || b.bookingTime).getTime();
      return timeB - timeA; // latest called first
    });

  const nowServing = activeCalls[0] || null;

  // Group by counters
  const counterStatuses: Record<number, Token | null> = { 1: null, 2: null, 3: null };
  activeCalls.forEach(t => {
    if (t.counterNumber && !counterStatuses[t.counterNumber]) {
      counterStatuses[t.counterNumber] = t;
    }
  });

  return {
    nowServing,
    counterStatuses,
    waitingCount,
    totalTokensIssuedToday: totalTokensToday,
    completedTokens: completedCount,
    noShowTokens: noShowCount,
    recentCalls: activeCalls.slice(0, 5)
  };
}

// Emit dynamic updates via socket
function broadcastQueueUpdate() {
  const state = getLiveDashboardState();
  io.emit('queue_updated', state);
}

// Socket.IO event handler
io.on('connection', (socket) => {
  console.log('Socket client connected:', socket.id);
  
  // Send current state to newly connected client
  socket.emit('queue_updated', getLiveDashboardState());

  socket.on('disconnect', () => {
    console.log('Socket client disconnected:', socket.id);
  });
});

// --- API ROUTES ---

// 1. Authentication

// POST /api/register (For setting up new officers)
app.post('/api/register', (req, res) => {
  const { username, password, role, counter } = req.body;

  if (!username || !password || !role) {
    return res.status(400).json({ error: 'Username, password, and role are required' });
  }

  const existing = db.findUser({ username });
  if (existing) {
    return res.status(400).json({ error: 'Username already exists' });
  }

  const salt = bcrypt.genSaltSync(10);
  const passwordHash = bcrypt.hashSync(password, salt);

  const newUser = db.createUser({
    username,
    passwordHash,
    role: role === 'Admin' ? 'Admin' : 'Officer',
    counter: counter ? Number(counter) : undefined
  });

  db.createAuditLog({
    action: 'OFFICER_REGISTER',
    details: `Officer registered: ${username} (Role: ${role})`
  });

  res.status(201).json({
    message: 'Officer registered successfully',
    user: {
      id: newUser.id,
      username: newUser.username,
      role: newUser.role,
      counter: newUser.counter
    }
  });
});

// POST /api/login (Officer credentials login)
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const user = db.findUser({ username });
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role, counter: user.counter },
    JWT_SECRET,
    { expiresIn: '12h' }
  );

  db.createAuditLog({
    userId: user.id,
    username: user.username,
    action: 'OFFICER_LOGIN',
    details: `Officer logged in: ${username} (Counter: ${user.counter || 'N/A'})`
  });

  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      counter: user.counter
    }
  });
});

// POST /api/citizen/login (Citizen login without password)
app.post('/api/citizen/login', (req, res) => {
  const { name, govId, mobile } = req.body;

  if (!name || !govId) {
    return res.status(400).json({ error: 'Name and Government ID Number are required' });
  }

  const citizen = db.createCitizen({ name, govId, mobile });

  res.json({
    message: 'Citizen login successful',
    citizen
  });
});

// 2. Citizen Token Booking

// POST /api/token (Book token)
app.post('/api/token', async (req, res) => {
  const { serviceName, sessionName, name, govId, mobile } = req.body;

  if (!serviceName || !sessionName || !name || !govId) {
    return res.status(400).json({ error: 'Service name, Session, Name, and Government ID are required' });
  }

  if (serviceName !== 'Driving License' && serviceName !== 'Aadhaar Verification') {
    return res.status(400).json({ error: 'Invalid service name selection' });
  }

  if (sessionName !== 'Morning' && sessionName !== 'Evening') {
    return res.status(400).json({ error: 'Invalid session selection' });
  }

  // Generate unique token number for today
  const todayStr = new Date().toISOString().split('T')[0];
  const prefix = serviceName === 'Driving License' ? 'DL' : 'AV';
  const sessLetter = sessionName === 'Morning' ? 'M' : 'E';

  const todayServiceSessionTokens = db.findTokens({
    serviceName,
    sessionName
  }).filter(t => t.bookingTime.startsWith(todayStr));

  const nextSeq = todayServiceSessionTokens.length + 1;
  const padSeq = String(nextSeq).padStart(3, '0');
  const tokenNumber = `${prefix}-${sessLetter}-${padSeq}`;

  const tempToken: Token = {
    id: '',
    tokenNumber,
    serviceName,
    sessionName,
    citizenName: name,
    govId,
    mobile,
    status: 'Waiting',
    bookingTime: new Date().toISOString()
  };

  const metrics = calculateTokenMetrics(tempToken);

  const newToken = db.createToken({
    tokenNumber,
    serviceName,
    sessionName,
    citizenName: name,
    govId,
    mobile,
    status: 'Waiting',
    bookingTime: new Date().toISOString()
  });

  // Generate local QR Code
  let qrCodeDataUrl = '';
  try {
    qrCodeDataUrl = await QRCode.toDataURL(tokenNumber);
  } catch (err) {
    console.error('Error generating QR code', err);
  }

  db.createAuditLog({
    action: 'BOOK_TOKEN',
    details: `Token booked: ${tokenNumber} for ${name} (${serviceName} - ${sessionName})`
  });

  broadcastQueueUpdate();

  res.status(201).json({
    token: {
      ...newToken,
      queuePosition: metrics.queuePosition,
      estimatedTime: metrics.estimatedWaitTime,
      qrCode: qrCodeDataUrl
    }
  });
});

// GET /api/token/:id (Get token detail by ID)
app.get('/api/token/:id', async (req, res) => {
  const token = db.findToken({ id: req.params.id });
  if (!token) {
    return res.status(404).json({ error: 'Token not found' });
  }

  const metrics = calculateTokenMetrics(token);
  let qrCodeDataUrl = '';
  try {
    qrCodeDataUrl = await QRCode.toDataURL(token.tokenNumber);
  } catch (err) {
    console.error(err);
  }

  res.json({
    token: {
      ...token,
      queuePosition: metrics.queuePosition,
      estimatedTime: metrics.estimatedWaitTime,
      qrCode: qrCodeDataUrl
    }
  });
});

// GET /api/queue (LED dashboard board state)
app.get('/api/queue', (req, res) => {
  res.json(getLiveDashboardState());
});

// 3. Officer Queue Management Operations

// POST /api/call-next (Call next citizen in queue)
app.post('/api/call-next', authenticateToken, (req: any, res) => {
  const { serviceName, sessionName, counterNumber } = req.body;

  if (!serviceName || !sessionName || !counterNumber) {
    return res.status(400).json({ error: 'Service name, Session, and Counter number are required' });
  }

  const activeCounter = Number(counterNumber);

  // Auto-complete any existing Called/Serving token on this specific counter to maintain FIFO order cleanly
  const todayStr = new Date().toISOString().split('T')[0];
  const activeOnCounter = db.getTokens().filter(t => 
    t.bookingTime.startsWith(todayStr) && 
    (t.status === 'Called' || t.status === 'Serving') && 
    t.counterNumber === activeCounter
  );

  activeOnCounter.forEach(t => {
    db.updateToken(t.id, {
      status: 'Completed',
      completedTime: new Date().toISOString()
    });
    db.createAuditLog({
      userId: req.user.id,
      username: req.user.username,
      action: 'AUTO_COMPLETE',
      details: `Token ${t.tokenNumber} automatically marked completed to make way on Counter ${activeCounter}`
    });
  });

  // Find first waiting token for this service & session
  const waitingTokens = db.findTokens({
    serviceName,
    sessionName,
    status: 'Waiting'
  }).sort((a, b) => new Date(a.bookingTime).getTime() - new Date(b.bookingTime).getTime());

  if (waitingTokens.length === 0) {
    broadcastQueueUpdate();
    return res.status(404).json({ message: 'No citizens in waiting queue for this service and session.' });
  }

  const nextToken = waitingTokens[0];
  db.updateToken(nextToken.id, {
    status: 'Called',
    counterNumber: activeCounter,
    calledTime: new Date().toISOString()
  });

  db.createAuditLog({
    userId: req.user.id,
    username: req.user.username,
    action: 'CALL_NEXT',
    details: `Called Token ${nextToken.tokenNumber} to Counter ${activeCounter}`
  });

  // Broadcast live updates and the audio announcement payload
  broadcastQueueUpdate();

  const serviceShort = serviceName === 'Driving License' ? 'Driving License' : 'Aadhaar';
  const announcementText = `Token number ${nextToken.tokenNumber.split('').join(' ')}, please proceed to Counter ${activeCounter}.`;
  
  io.emit('voice_announcement', {
    text: announcementText,
    tokenNumber: nextToken.tokenNumber,
    counterNumber: activeCounter,
    serviceName: serviceShort
  });

  res.json({
    message: `Token ${nextToken.tokenNumber} called successfully to Counter ${activeCounter}`,
    token: nextToken
  });
});

// POST /api/complete (Mark token completed)
app.post('/api/complete', authenticateToken, (req: any, res) => {
  const { tokenId } = req.body;

  if (!tokenId) {
    return res.status(400).json({ error: 'Token ID is required' });
  }

  const token = db.findToken({ id: tokenId });
  if (!token) {
    return res.status(404).json({ error: 'Token not found' });
  }

  db.updateToken(tokenId, {
    status: 'Completed',
    completedTime: new Date().toISOString()
  });

  db.createAuditLog({
    userId: req.user.id,
    username: req.user.username,
    action: 'COMPLETE_TOKEN',
    details: `Completed Token ${token.tokenNumber} at Counter ${token.counterNumber}`
  });

  broadcastQueueUpdate();
  res.json({ message: `Token ${token.tokenNumber} completed` });
});

// POST /api/noshow (Mark token as No Show)
app.post('/api/noshow', authenticateToken, (req: any, res) => {
  const { tokenId } = req.body;

  if (!tokenId) {
    return res.status(400).json({ error: 'Token ID is required' });
  }

  const token = db.findToken({ id: tokenId });
  if (!token) {
    return res.status(404).json({ error: 'Token not found' });
  }

  db.updateToken(tokenId, {
    status: 'No Show',
    completedTime: new Date().toISOString() // end of session
  });

  db.createAuditLog({
    userId: req.user.id,
    username: req.user.username,
    action: 'NOSHOW_TOKEN',
    details: `Marked Token ${token.tokenNumber} as No-Show at Counter ${token.counterNumber}`
  });

  broadcastQueueUpdate();
  res.json({ message: `Token ${token.tokenNumber} marked as No Show` });
});

// POST /api/recall (Recall current token / trigger announcement)
app.post('/api/recall', authenticateToken, (req: any, res) => {
  const { tokenId } = req.body;

  if (!tokenId) {
    return res.status(400).json({ error: 'Token ID is required' });
  }

  const token = db.findToken({ id: tokenId });
  if (!token) {
    return res.status(404).json({ error: 'Token not found' });
  }

  db.createAuditLog({
    userId: req.user.id,
    username: req.user.username,
    action: 'RECALL_TOKEN',
    details: `Recalled Token ${token.tokenNumber} at Counter ${token.counterNumber}`
  });

  const announcementText = `Recall token number ${token.tokenNumber.split('').join(' ')}, please proceed to Counter ${token.counterNumber}.`;
  
  io.emit('voice_announcement', {
    text: announcementText,
    tokenNumber: token.tokenNumber,
    counterNumber: token.counterNumber,
    serviceName: token.serviceName
  });

  res.json({ message: `Token ${token.tokenNumber} recalled` });
});

// POST /api/skip (Skip current token, change its state back to Waiting or No-Show)
app.post('/api/skip', authenticateToken, (req: any, res) => {
  const { tokenId } = req.body;

  if (!tokenId) {
    return res.status(400).json({ error: 'Token ID is required' });
  }

  const token = db.findToken({ id: tokenId });
  if (!token) {
    return res.status(404).json({ error: 'Token not found' });
  }

  // Skip marks it as 'No Show' but logs as skip
  db.updateToken(tokenId, {
    status: 'No Show',
    completedTime: new Date().toISOString()
  });

  db.createAuditLog({
    userId: req.user.id,
    username: req.user.username,
    action: 'SKIP_TOKEN',
    details: `Skipped Token ${token.tokenNumber} on Counter ${token.counterNumber}`
  });

  broadcastQueueUpdate();
  res.json({ message: `Token ${token.tokenNumber} skipped` });
});

// POST /api/reset (Reset queue state for service & session)
app.post('/api/reset', authenticateToken, (req: any, res) => {
  const { serviceName, sessionName } = req.body;

  db.resetQueue(serviceName, sessionName);

  db.createAuditLog({
    userId: req.user.id,
    username: req.user.username,
    action: 'RESET_QUEUE',
    details: `Reset queue for Service: ${serviceName || 'All'}, Session: ${sessionName || 'All'}`
  });

  broadcastQueueUpdate();
  res.json({ message: 'Queue reset completed successfully' });
});

// 4. Reports API

// Helper: Calculate statistics from a token set
function compileReportStats(tokensList: Token[]) {
  const total = tokensList.length;
  const completed = tokensList.filter(t => t.status === 'Completed').length;
  const noShows = tokensList.filter(t => t.status === 'No Show').length;

  // Calculate Average Waiting Time
  let totalWaitTimeMs = 0;
  let waitCount = 0;

  tokensList.forEach(t => {
    if (t.calledTime && t.bookingTime) {
      const wait = new Date(t.calledTime).getTime() - new Date(t.bookingTime).getTime();
      totalWaitTimeMs += wait;
      waitCount++;
    }
  });

  const avgWaitingTimeMinutes = waitCount > 0 
    ? Math.round((totalWaitTimeMs / (1000 * 60)) / waitCount) 
    : 0;

  // Busy hours calculation (group by hour of bookingTime)
  const hourlyCount: Record<string, number> = {};
  tokensList.forEach(t => {
    try {
      const hour = new Date(t.bookingTime).getHours();
      const hourStr = `${String(hour).padStart(2, '0')}:00`;
      hourlyCount[hourStr] = (hourlyCount[hourStr] || 0) + 1;
    } catch (e) {}
  });

  // Format busy hours as array
  const busyHours = Object.entries(hourlyCount).map(([hour, count]) => ({
    hour,
    count
  })).sort((a, b) => b.count - a.count);

  return {
    totalTokens: total,
    completed,
    noShow: noShows,
    avgWaitingTimeMinutes,
    busyHours,
    tokens: tokensList
  };
}

// GET /api/reports/daily (Compiled statistics for today)
app.get('/api/reports/daily', authenticateToken, (req, res) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const todayTokens = db.getTokens().filter(t => t.bookingTime.startsWith(todayStr));
  
  res.json(compileReportStats(todayTokens));
});

// GET /api/reports/monthly (Compiled statistics for the entire month)
app.get('/api/reports/monthly', authenticateToken, (req, res) => {
  const date = new Date();
  const yearMonthPrefix = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  
  const monthlyTokens = db.getTokens().filter(t => t.bookingTime.startsWith(yearMonthPrefix));
  
  res.json(compileReportStats(monthlyTokens));
});

// GET /api/reports/logs (Get audit logs)
app.get('/api/reports/logs', authenticateToken, (req, res) => {
  res.json(db.getAuditLogs());
});

// 5. SMS Integration Mock (Returns SMS logs)
app.post('/api/sms/send', (req, res) => {
  const { tokenNumber, mobile, estimatedWaitTime, queueStatus } = req.body;
  
  const smsBody = `Govt Token Alert: Your Token is ${tokenNumber}. Est. Wait: ${estimatedWaitTime}. Current Status: ${queueStatus}. Please be present on time.`;
  console.log(`[SMS SENDER] Sending to ${mobile || 'N/A'}: "${smsBody}"`);
  
  db.createAuditLog({
    action: 'SMS_SENT',
    details: `SMS successfully sent to mobile ${mobile || 'N/A'} with token ${tokenNumber}.`
  });

  res.json({
    success: true,
    message: 'SMS notification successfully dispatched',
    smsBody
  });
});

// --- VITE DEV AND STATIC FILE SERVING FOR PRODUCTION ---

async function initializeServer() {
  if (process.env.NODE_ENV !== 'production') {
    // Mount Vite dev server as middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('Vite middleware mounted successfully');
  } else {
    // Serve production static assets
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('Production static file serving initialized');
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

initializeServer().catch(err => {
  console.error('Fatal server boot failure:', err);
});
