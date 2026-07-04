import React, { useState, useEffect } from 'react';
import { 
  Briefcase, 
  Volume2, 
  CheckCircle2, 
  UserX, 
  Play, 
  RotateCw, 
  Trash2, 
  Settings, 
  Users, 
  Lock, 
  UserPlus,
  ArrowRight,
  UserCheck,
  RefreshCw,
  Loader2 
} from 'lucide-react';
import { api, setAuthToken, setSavedOfficer, getSavedOfficer } from '../services/api';
import { Token, User } from '../types';

interface OfficerDashboardProps {
  onQueueUpdated: () => void;
  allTokens: Token[];
}

export default function OfficerDashboard({ onQueueUpdated, allTokens }: OfficerDashboardProps) {
  // Auth state
  const [officer, setOfficer] = useState<User | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<'Officer' | 'Admin'>('Officer');
  const [regCounter, setRegCounter] = useState(1);

  // Terminal Settings state
  const [selectedService, setSelectedService] = useState<'Driving License' | 'Aadhaar Verification'>('Driving License');
  const [selectedSession, setSelectedSession] = useState<'Morning' | 'Evening'>('Morning');
  const [counterNumber, setCounterNumber] = useState<number>(1);
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Active operations states
  const [activeServingToken, setActiveServingToken] = useState<Token | null>(null);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Initialize saved session
  useEffect(() => {
    const saved = getSavedOfficer();
    if (saved) {
      setOfficer(saved);
      if (saved.counter) {
        setCounterNumber(saved.counter);
      }
    }
  }, []);

  // Update currently serving token based on active queue data
  useEffect(() => {
    if (officer) {
      const todayStr = new Date().toISOString().split('T')[0];
      const current = allTokens.find(t => 
        t.bookingTime.startsWith(todayStr) && 
        (t.status === 'Called' || t.status === 'Serving') && 
        t.counterNumber === counterNumber
      );
      setActiveServingToken(current || null);
    }
  }, [allTokens, counterNumber, officer]);

  // Handle Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setErrorMsg('Please enter both your Username and Password.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const response = await api.loginOfficer({ username, password });
      setAuthToken(response.token);
      setOfficer(response.user);
      setSavedOfficer(response.user);
      if (response.user.counter) {
        setCounterNumber(response.user.counter);
      }
      setUsername('');
      setPassword('');
      setSuccessMsg('Logged in successfully!');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Registration (For testing setup)
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regUsername.trim() || !regPassword.trim()) {
      setErrorMsg('Username and Password are required.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      await api.registerOfficer({
        username: regUsername,
        password: regPassword,
        role: regRole,
        counter: regCounter
      });
      setSuccessMsg(`Operator account "${regUsername}" registered successfully! Please login below.`);
      setIsRegistering(false);
      setRegUsername('');
      setRegPassword('');
      setTimeout(() => setSuccessMsg(null), 6000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Logout
  const handleLogout = () => {
    setAuthToken(null);
    setOfficer(null);
    setSavedOfficer(null);
    setActiveServingToken(null);
    setSettingsSaved(false);
    setSuccessMsg(null);
    setErrorMsg(null);
  };

  // Operation: Call Next
  const handleCallNext = async () => {
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await api.callNext({
        serviceName: selectedService,
        sessionName: selectedSession,
        counterNumber
      });
      onQueueUpdated();
      setSuccessMsg(res.message);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'No citizens waiting in the queue.');
    } finally {
      setLoading(false);
    }
  };

  // Operation: Complete
  const handleCompleteToken = async () => {
    if (!activeServingToken) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.completeToken(activeServingToken.id);
      onQueueUpdated();
      setSuccessMsg(res.message);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to complete token.');
    } finally {
      setLoading(false);
    }
  };

  // Operation: No Show
  const handleMarkNoShow = async () => {
    if (!activeServingToken) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.markNoShow(activeServingToken.id);
      onQueueUpdated();
      setSuccessMsg(res.message);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to mark no show.');
    } finally {
      setLoading(false);
    }
  };

  // Operation: Recall / Re-announce
  const handleRecallToken = async () => {
    if (!activeServingToken) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.recallToken(activeServingToken.id);
      setSuccessMsg(res.message);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to recall token.');
    } finally {
      setLoading(false);
    }
  };

  // Operation: Skip
  const handleSkipToken = async () => {
    if (!activeServingToken) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.skipToken(activeServingToken.id);
      onQueueUpdated();
      setSuccessMsg(res.message);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to skip token.');
    } finally {
      setLoading(false);
    }
  };

  // Operation: Reset queue (Admin/Officer role)
  const handleResetQueue = async () => {
    if (!window.confirm('CRITICAL ACTION: Are you sure you want to clear and reset the current queue for this service and session? This will remove all active waiting tickets.')) {
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.resetQueue({
        serviceName: selectedService,
        sessionName: selectedSession
      });
      onQueueUpdated();
      setSuccessMsg(res.message);
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to reset queue.');
    } finally {
      setLoading(false);
    }
  };

  // Filter Tokens for local queues
  const todayStr = new Date().toISOString().split('T')[0];
  const activeDayTokens = allTokens.filter(t => 
    t.bookingTime.startsWith(todayStr) && 
    t.serviceName === selectedService && 
    t.sessionName === selectedSession
  );

  const waitingQueue = activeDayTokens.filter(t => t.status === 'Waiting').sort((a, b) => new Date(a.bookingTime).getTime() - new Date(b.bookingTime).getTime());
  const completedQueue = activeDayTokens.filter(t => t.status === 'Completed').sort((a, b) => new Date(b.completedTime || b.bookingTime).getTime() - new Date(a.completedTime || a.bookingTime).getTime());
  const noShowQueue = activeDayTokens.filter(t => t.status === 'No Show').sort((a, b) => new Date(b.bookingTime).getTime() - new Date(a.bookingTime).getTime());

  // Mask government ID
  const maskId = (id: string) => id.replace(/\d(?=\d{4})/g, 'X');

  // Format booking times
  const formatTime = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  return (
    <div className="mx-auto max-w-7xl p-6 space-y-6">
      
      {/* SUCCESS / ERROR TOASTS */}
      {successMsg && (
        <div className="rounded-lg bg-green-950/80 border border-green-800 p-4 text-sm text-green-400 shadow-xl" id="officer-success-toast">
          <span className="font-bold">System Status: </span>{successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-lg bg-red-950/80 border border-red-800 p-4 text-sm text-red-400 shadow-xl" id="officer-error-toast">
          <span className="font-bold">Operational Halt: </span>{errorMsg}
        </div>
      )}

      {/* FLOW 1: AUTHENTICATION */}
      {!officer ? (
        <div className="mx-auto max-w-md">
          {isRegistering ? (
            /* REGISTER OPTION */
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl space-y-5">
              <div className="text-center">
                <h2 className="text-2xl font-extrabold text-slate-50 font-display">Create Operator</h2>
                <p className="mt-1 text-xs text-slate-400">Register new public service officer credentials</p>
              </div>

              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Username</label>
                  <input
                    id="officer-reg-username"
                    type="text"
                    required
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="Enter username"
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs text-slate-200 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Password</label>
                  <input
                    id="officer-reg-password"
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs text-slate-200 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Role Type</label>
                    <select
                      id="officer-reg-role"
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value as any)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
                    >
                      <option value="Officer">Officer</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Assign Counter</label>
                    <select
                      id="officer-reg-counter"
                      value={regCounter}
                      onChange={(e) => setRegCounter(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
                    >
                      <option value={1}>Counter 1</option>
                      <option value={2}>Counter 2</option>
                      <option value={3}>Counter 3</option>
                    </select>
                  </div>
                </div>

                <button
                  id="officer-register-submit"
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 text-xs font-extrabold text-slate-50 hover:bg-blue-500 cursor-pointer uppercase tracking-widest"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Register Counter Operator'}
                </button>

                <div className="text-center pt-2">
                  <button
                    id="back-to-login-btn"
                    type="button"
                    onClick={() => setIsRegistering(false)}
                    className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer transition font-bold"
                  >
                    Back to Officer Login
                  </button>
                </div>
              </form>
            </div>
          ) : (
            /* STANDARD LOGIN */
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl space-y-5">
              <div className="text-center">
                <h2 className="text-2xl font-extrabold text-slate-50 font-display">Officer Portal</h2>
                <p className="mt-1 text-xs text-slate-400">Terminal Authentication & Counter Assignment</p>
              </div>

              <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3 text-center text-xs text-blue-400">
                <p className="font-extrabold">Demo Logins Available:</p>
                <p className="mt-0.5">Username: <span className="font-mono text-slate-50 font-bold">officer1</span> / Password: <span className="font-mono text-slate-50 font-bold">officer123</span></p>
                <p>Username: <span className="font-mono text-slate-50 font-bold">admin</span> / Password: <span className="font-mono text-slate-50 font-bold">admin123</span></p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Username</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                      <Briefcase className="h-3.5 w-3.5" />
                    </span>
                    <input
                      id="officer-login-username"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter officer username"
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2.5 pl-9 pr-3 text-xs text-slate-200 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Password</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                      <Lock className="h-3.5 w-3.5" />
                    </span>
                    <input
                      id="officer-login-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2.5 pl-9 pr-3 text-xs text-slate-200 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <button
                  id="officer-login-submit"
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 text-xs font-extrabold text-slate-50 hover:bg-blue-500 cursor-pointer uppercase tracking-widest"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Log In to Terminal'}
                </button>

                <div className="text-center pt-2">
                  <button
                    id="toggle-register-btn"
                    type="button"
                    onClick={() => setIsRegistering(true)}
                    className="flex items-center justify-center gap-1 mx-auto text-xs text-slate-400 hover:text-slate-200 cursor-pointer font-bold"
                  >
                    <UserPlus className="h-3.5 w-3.5 text-blue-400" />
                    Create New Operator Account
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      ) : (
        /* FLOW 2: FULL OFFICER DASHBOARD */
        <div className="space-y-6">
          
          {/* HEADER BAR AND PARAMETERS SELECTOR */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-slate-800 pb-4 gap-4">
              <div>
                <span className="text-[10px] font-black tracking-widest text-blue-400 uppercase">OFFICER TERMINAL DASHBOARD</span>
                <h3 className="text-lg font-black text-slate-100 flex items-center gap-2 mt-0.5">
                  <UserCheck className="h-5 w-5 text-emerald-400" />
                  Operator: {officer.username.toUpperCase()} ({officer.role.toUpperCase()})
                </h3>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  id="officer-logout-btn-dashboard"
                  onClick={handleLogout}
                  className="rounded-lg border border-slate-850 px-4 py-2 text-xs font-bold text-slate-400 hover:bg-red-950/20 hover:text-red-400 hover:border-red-900 transition cursor-pointer"
                >
                  Exit Operator Session
                </button>
              </div>
            </div>

            {/* DYNAMIC SETTING CHANNELS (Service / Session / Counter number) */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Department Service</label>
                <select
                  id="officer-select-service"
                  value={selectedService}
                  onChange={(e) => {
                    setSelectedService(e.target.value as any);
                    setSettingsSaved(true);
                    setTimeout(() => setSettingsSaved(false), 2000);
                  }}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2.5 text-xs font-semibold text-slate-200 focus:border-blue-500 focus:outline-none"
                >
                  <option value="Driving License">Driving License Queue</option>
                  <option value="Aadhaar Verification">Aadhaar Verification Queue</option>
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Shift Session</label>
                <select
                  id="officer-select-session"
                  value={selectedSession}
                  onChange={(e) => {
                    setSelectedSession(e.target.value as any);
                    setSettingsSaved(true);
                    setTimeout(() => setSettingsSaved(false), 2000);
                  }}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2.5 text-xs font-semibold text-slate-200 focus:border-blue-500 focus:outline-none"
                >
                  <option value="Morning">Morning Queue (9 AM – 1 PM)</option>
                  <option value="Evening">Evening Queue (2 PM – 5 PM)</option>
                </select>
              </div>

              <div>
                <label className="block text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Assigned Counter No.</label>
                <select
                  id="officer-select-counter"
                  value={counterNumber}
                  onChange={(e) => {
                    const nextVal = Number(e.target.value);
                    setCounterNumber(nextVal);
                    // Update officer settings in state
                    const updated = { ...officer, counter: nextVal };
                    setOfficer(updated);
                    setSavedOfficer(updated);
                    setSettingsSaved(true);
                    setTimeout(() => setSettingsSaved(false), 2000);
                  }}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 p-2.5 text-xs font-semibold text-slate-200 focus:border-blue-500 focus:outline-none"
                >
                  <option value={1}>Counter 1 Station</option>
                  <option value={2}>Counter 2 Station</option>
                  <option value={3}>Counter 3 Station</option>
                </select>
              </div>
            </div>

            {settingsSaved && (
              <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                <Settings className="h-3 w-3 animate-spin" />
                Assigned Channel configuration synchronized successfully.
              </span>
            )}
          </div>

          {/* ACTIVE QUEUE CALL STATION GRID */}
          <div className="grid gap-6 lg:grid-cols-3">
            
            {/* CALL CONTROLLER CARD */}
            <div className="lg:col-span-1 rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl flex flex-col justify-between h-fit relative overflow-hidden">
              <div className="absolute top-0 right-0 left-0 h-1.5 bg-blue-500 shadow-[0_2px_10px_rgba(37,99,235,0.5)]"></div>
              
              <div className="space-y-4">
                <span className="text-[9px] font-bold uppercase tracking-widest text-blue-400 block">CALL TERMINATION BOX</span>
                
                {/* Active Serving block */}
                <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950 p-5 text-center space-y-2">
                  {activeServingToken ? (
                    <div>
                      <span className="text-[9px] uppercase font-bold tracking-widest text-slate-500">Currently Calling / Serving</span>
                      <h2 className="text-4xl font-black font-mono text-blue-500 led-glow-blue mt-1">{activeServingToken.tokenNumber}</h2>
                      <p className="text-xs text-slate-200 font-bold mt-2 truncate">{activeServingToken.citizenName}</p>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">Govt ID: {maskId(activeServingToken.govId)}</p>
                    </div>
                  ) : (
                    <div className="py-6 text-slate-600">
                      <Briefcase className="h-7 w-7 mx-auto stroke-1 text-slate-600" />
                      <p className="text-xs font-bold uppercase mt-2 text-slate-500">Counter Idle</p>
                      <p className="text-[10px] text-slate-500">No citizen currently called</p>
                    </div>
                  )}
                </div>

                {/* Operations Buttons Grid */}
                <div className="space-y-2.5">
                  <button
                    id="officer-call-next-btn"
                    onClick={handleCallNext}
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-xs font-black text-white hover:bg-blue-500 transition disabled:opacity-50 cursor-pointer uppercase tracking-wider"
                  >
                    <Play className="h-4 w-4" />
                    Call Next in Queue (FIFO)
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      id="officer-complete-btn"
                      onClick={handleCompleteToken}
                      disabled={loading || !activeServingToken}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-800 bg-emerald-950/10 py-2.5 text-xs font-bold text-emerald-400 hover:bg-emerald-950/30 hover:border-emerald-700 transition disabled:opacity-30 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Complete
                    </button>

                    <button
                      id="officer-noshow-btn"
                      onClick={handleMarkNoShow}
                      disabled={loading || !activeServingToken}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-rose-900 bg-rose-950/10 py-2.5 text-xs font-bold text-rose-400 hover:bg-rose-950/30 hover:border-rose-800 transition disabled:opacity-30 cursor-pointer"
                    >
                      <UserX className="h-3.5 w-3.5" />
                      No Show
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      id="officer-recall-btn"
                      onClick={handleRecallToken}
                      disabled={loading || !activeServingToken}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 py-2.5 text-xs font-bold text-slate-400 hover:text-slate-100 hover:bg-slate-900 transition disabled:opacity-30 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-blue-400" />
                      Recall (Audio)
                    </button>

                    <button
                      id="officer-skip-btn"
                      onClick={handleSkipToken}
                      disabled={loading || !activeServingToken}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 py-2.5 text-xs font-bold text-slate-400 hover:text-slate-100 hover:bg-slate-900 transition disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowRight className="h-3.5 w-3.5 text-amber-500" />
                      Skip Token
                    </button>
                  </div>
                </div>
              </div>

              {/* Reset operations footer */}
              <div className="border-t border-slate-800/50 pt-4 mt-6">
                <button
                  id="officer-reset-btn"
                  onClick={handleResetQueue}
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-950/40 bg-rose-950/5 py-2 text-xs font-bold text-rose-400 hover:bg-rose-950/20 transition disabled:opacity-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Reset Selected Queue
                </button>
              </div>

            </div>

            {/* QUEUE TABLES */}
            <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl flex flex-col gap-6">
              
              {/* WAITING QUEUE TABLE */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                    <Users className="h-4 w-4 text-blue-400 animate-pulse" />
                    Waiting Queue (FIFO Order)
                  </h4>
                  <span className="rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[10px] font-black text-blue-400 border border-blue-500/20 font-mono">
                    {waitingQueue.length} WAITING
                  </span>
                </div>

                <div className="overflow-x-auto">
                  {waitingQueue.length > 0 ? (
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-500 font-bold uppercase tracking-wider">
                          <th className="py-2">Token</th>
                          <th className="py-2">Citizen Name</th>
                          <th className="py-2">Government ID</th>
                          <th className="py-2">Booked Time</th>
                          <th className="py-2 text-center">Wait Pos</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {waitingQueue.map((t, idx) => (
                          <tr key={t.id} className="font-semibold text-slate-400 hover:bg-slate-800/20 transition">
                            <td className="py-2.5 font-mono font-bold text-blue-400 led-glow-blue">{t.tokenNumber}</td>
                            <td className="py-2.5 text-slate-300 truncate max-w-[120px]">{t.citizenName}</td>
                            <td className="py-2.5 font-mono text-[11px] text-slate-500">{maskId(t.govId)}</td>
                            <td className="py-2.5 font-mono text-xs text-slate-400">{formatTime(t.bookingTime)}</td>
                            <td className="py-2.5 text-center">
                              <span className="rounded bg-blue-500/10 px-2 py-0.5 border border-blue-500/20 text-blue-400 font-bold font-mono">
                                #{idx + 1}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="py-6 text-center text-xs text-slate-500 font-medium">
                      No citizen tickets in waiting queue
                    </div>
                  )}
                </div>
              </div>

              {/* COMPLETED QUEUE TABLE */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    Completed Today
                  </h4>
                  <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-black text-emerald-400 border border-emerald-500/20 font-mono">
                    {completedQueue.length} SUCCESS
                  </span>
                </div>

                <div className="overflow-x-auto max-h-48 overflow-y-auto">
                  {completedQueue.length > 0 ? (
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-500 font-bold uppercase tracking-wider">
                          <th className="py-2">Token</th>
                          <th className="py-2">Citizen Name</th>
                          <th className="py-2 text-center">Counter Served</th>
                          <th className="py-2 text-right">Completion Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {completedQueue.map((t) => (
                          <tr key={t.id} className="font-semibold text-slate-500">
                            <td className="py-2 font-mono font-bold text-slate-400">{t.tokenNumber}</td>
                            <td className="py-2 text-slate-400 truncate max-w-[120px]">{t.citizenName}</td>
                            <td className="py-2 text-center">
                              <span className="rounded bg-slate-950 border border-slate-800 px-2 py-0.5 font-mono text-slate-400">
                                Counter {t.counterNumber}
                              </span>
                            </td>
                            <td className="py-2 text-right font-mono text-slate-400">
                              {t.completedTime ? formatTime(t.completedTime) : '--'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="py-6 text-center text-xs text-slate-500 font-medium">
                      No tickets completed today
                    </div>
                  )}
                </div>
              </div>

              {/* NO SHOW QUEUE TABLE */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                    <UserX className="h-4 w-4 text-rose-500" />
                    No-Show / Missed Today
                  </h4>
                  <span className="rounded-full bg-rose-500/10 px-2.5 py-0.5 text-[10px] font-black text-rose-400 border border-rose-500/20 font-mono">
                    {noShowQueue.length} NO SHOW
                  </span>
                </div>

                <div className="overflow-x-auto max-h-40 overflow-y-auto">
                  {noShowQueue.length > 0 ? (
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-500 font-bold uppercase tracking-wider">
                          <th className="py-2">Token</th>
                          <th className="py-2">Citizen Name</th>
                          <th className="py-2">Reason</th>
                          <th className="py-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {noShowQueue.map((t) => (
                          <tr key={t.id} className="font-semibold text-slate-500">
                            <td className="py-2 font-mono font-bold text-rose-400">{t.tokenNumber}</td>
                            <td className="py-2 truncate max-w-[120px] text-slate-400">{t.citizenName}</td>
                            <td className="py-2 italic text-rose-500/70 text-[10px]">Unresponsive at Counter {t.counterNumber}</td>
                            <td className="py-2 text-right">
                              {/* Option to call them back to Waiting queue */}
                              <button
                                onClick={async () => {
                                  if (!window.confirm(`Recall ${t.tokenNumber} back to Waiting queue?`)) return;
                                  try {
                                    setLoading(true);
                                    await api.bookToken({
                                      serviceName: t.serviceName,
                                      sessionName: t.sessionName,
                                      name: t.citizenName,
                                      govId: t.govId,
                                      mobile: t.mobile
                                    });
                                    // Remove old token? In this case reset and create new waiting ticket
                                    onQueueUpdated();
                                  } catch (e: any) {
                                    setErrorMsg(e.message);
                                  } finally {
                                    setLoading(false);
                                  }
                                }}
                                className="text-[10px] text-blue-400 hover:underline hover:text-blue-300 font-bold uppercase cursor-pointer"
                              >
                                Re-Book
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="py-4 text-center text-xs text-slate-500 font-medium">
                      No no-shows logged today
                    </div>
                  )}
                </div>
              </div>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}
