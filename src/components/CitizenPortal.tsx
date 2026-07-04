import React, { useState, useEffect } from 'react';
import { 
  Fingerprint, 
  Car, 
  Printer, 
  Smartphone, 
  ArrowLeft, 
  CheckCircle2, 
  Clock, 
  Users, 
  User as UserIcon, 
  CreditCard, 
  PhoneCall,
  Loader2 
} from 'lucide-react';
import { api, getSavedCitizen, setSavedCitizen } from '../services/api';
import { generateTokenPDF } from '../services/pdf';
import { Token } from '../types';

interface CitizenPortalProps {
  onQueueUpdated: () => void;
}

export default function CitizenPortal({ onQueueUpdated }: CitizenPortalProps) {
  // Authentication states
  const [citizen, setCitizen] = useState<any | null>(null);
  const [loginName, setLoginName] = useState('');
  const [loginGovId, setLoginGovId] = useState('');
  const [loginMobile, setLoginMobile] = useState('');

  // Booking states
  const [selectedService, setSelectedService] = useState<'Driving License' | 'Aadhaar Verification' | null>(null);
  const [selectedSession, setSelectedSession] = useState<'Morning' | 'Evening' | null>(null);
  const [bookingMobile, setBookingMobile] = useState('');
  
  // Post-booking success state
  const [activeToken, setActiveToken] = useState<(Token & { qrCode: string; queuePosition: number; estimatedTime: string }) | null>(null);

  // Status/Control states
  const [loading, setLoading] = useState(false);
  const [smsStatus, setSmsStatus] = useState<{ sent: boolean; message?: string; text?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = getSavedCitizen();
    if (saved) {
      setCitizen(saved);
      setBookingMobile(saved.mobile || '');
    }
  }, []);

  // Handle citizen login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginName.trim() || !loginGovId.trim()) {
      setError('Please fill in your Name and Government ID number.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await api.loginCitizen({
        name: loginName,
        govId: loginGovId,
        mobile: loginMobile
      });
      setCitizen(response.citizen);
      setSavedCitizen(response.citizen);
      setBookingMobile(response.citizen.mobile || '');
      setLoginName('');
      setLoginGovId('');
      setLoginMobile('');
    } catch (err: any) {
      setError(err.message || 'Citizen login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle citizen logout
  const handleLogout = () => {
    setCitizen(null);
    setSavedCitizen(null);
    setActiveToken(null);
    setSelectedService(null);
    setSelectedSession(null);
    setSmsStatus(null);
    setError(null);
  };

  // Handle token booking submission
  const handleBookToken = async () => {
    if (!selectedService || !selectedSession) {
      setError('Please select both a Service and a Session to proceed.');
      return;
    }

    setLoading(true);
    setError(null);
    setSmsStatus(null);
    try {
      const response = await api.bookToken({
        serviceName: selectedService,
        sessionName: selectedSession,
        name: citizen.name,
        govId: citizen.govId,
        mobile: bookingMobile || citizen.mobile
      });

      setActiveToken(response.token);
      onQueueUpdated();
    } catch (err: any) {
      setError(err.message || 'Token generation failed.');
    } finally {
      setLoading(false);
    }
  };

  // Handle simulated SMS notification trigger
  const handleSendSms = async () => {
    if (!activeToken) return;

    setLoading(true);
    setError(null);
    try {
      const mobileToSend = bookingMobile || citizen.mobile || '9876543210';
      const response = await api.sendSmsNotification({
        tokenNumber: activeToken.tokenNumber,
        mobile: mobileToSend,
        estimatedWaitTime: activeToken.estimatedTime,
        queueStatus: `Position #${activeToken.queuePosition} in Waiting Queue`
      });

      setSmsStatus({
        sent: true,
        message: `Successfully sent to +91 ${mobileToSend}`,
        text: response.smsBody
      });
    } catch (err: any) {
      setError('Failed to dispatch SMS notification: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Format booking time
  const formatTime = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  return (
    <div className="mx-auto max-w-4xl p-6">
      
      {/* ERROR MSG TOAST */}
      {error && (
        <div className="mb-4 rounded-lg bg-red-950/80 border border-red-800 p-4 text-sm text-red-400 shadow-xl" id="citizen-error-toast">
          <p className="font-bold">Execution Error</p>
          <p>{error}</p>
        </div>
      )}

      {/* FLOW 1: AUTHENTICATION */}
      {!citizen ? (
        <div className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
          <div className="mb-6 text-center">
            <h2 className="text-2xl font-extrabold text-slate-50 font-display">Citizen Portal</h2>
            <p className="mt-1 text-xs text-slate-400">
              Generate official queue token receipt
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <UserIcon className="h-4 w-4" />
                </span>
                <input
                  id="citizen-login-name-input"
                  type="text"
                  required
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  placeholder="Enter full name"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Government ID Number
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <CreditCard className="h-4 w-4" />
                </span>
                <input
                  id="citizen-login-gov-id"
                  type="text"
                  required
                  value={loginGovId}
                  onChange={(e) => setLoginGovId(e.target.value)}
                  placeholder="e.g. 1234-5678-9012"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Mobile Number (Optional)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <Smartphone className="h-4 w-4" />
                </span>
                <input
                  id="citizen-login-mobile"
                  type="tel"
                  value={loginMobile}
                  onChange={(e) => setLoginMobile(e.target.value)}
                  placeholder="Enter 10-digit phone"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <button
              id="citizen-login-submit"
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 text-sm font-bold text-slate-50 shadow-lg hover:bg-blue-500 transition duration-150 cursor-pointer disabled:opacity-50 uppercase tracking-wider"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Access Citizen Portal'}
            </button>
          </form>
        </div>
      ) : !activeToken ? (
        /* FLOW 2: SERVICES & SESSION BOOKING */
        <div className="space-y-6">
          <div className="flex items-center justify-between rounded-xl bg-slate-900/60 p-4 border border-slate-800">
            <div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Citizen Profile</p>
              <h3 className="text-base font-extrabold text-slate-100">{citizen.name}</h3>
              <p className="text-xs text-slate-500 font-mono">Gov ID: {citizen.govId.replace(/\d(?=\d{4})/g, 'X')}</p>
            </div>
            <button
              id="citizen-logout-btn"
              onClick={handleLogout}
              className="rounded-lg border border-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-400 hover:bg-slate-850 hover:text-white cursor-pointer transition"
            >
              Change Profile
            </button>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            
            {/* SERVICES SELECT */}
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-4 flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded bg-blue-600/10 text-blue-400 text-xs font-bold">1</span>
                Select Department Service
              </h3>
              
              <div className="space-y-3">
                <button
                  id="select-dl-service"
                  onClick={() => setSelectedService('Driving License')}
                  className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left transition-all duration-150 cursor-pointer ${
                    selectedService === 'Driving License'
                      ? 'border-blue-500 bg-blue-950/20 text-slate-50 shadow-lg shadow-blue-950/30'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className={`rounded-lg p-2.5 ${selectedService === 'Driving License' ? 'bg-blue-600 text-slate-50 shadow-[0_0_12px_rgba(37,99,235,0.4)]' : 'bg-slate-900 text-slate-400'}`}>
                    <Car className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">Driving License Department</h4>
                    <p className="text-xs mt-0.5 text-slate-500">DL renewals, learners, tests, and permits</p>
                  </div>
                </button>

                <button
                  id="select-av-service"
                  onClick={() => setSelectedService('Aadhaar Verification')}
                  className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left transition-all duration-150 cursor-pointer ${
                    selectedService === 'Aadhaar Verification'
                      ? 'border-blue-500 bg-blue-950/20 text-slate-50 shadow-lg shadow-blue-950/30'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <div className={`rounded-lg p-2.5 ${selectedService === 'Aadhaar Verification' ? 'bg-blue-600 text-slate-50 shadow-[0_0_12px_rgba(37,99,235,0.4)]' : 'bg-slate-900 text-slate-400'}`}>
                    <Fingerprint className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">Aadhaar Biometric Verification</h4>
                    <p className="text-xs mt-0.5 text-slate-500">Demographic updates, enrollments, fingerprints</p>
                  </div>
                </button>
              </div>
            </div>

            {/* SESSION SELECT */}
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-4 flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded bg-blue-600/10 text-blue-400 text-xs font-bold">2</span>
                Select Queue Session
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  id="select-morning-session"
                  onClick={() => setSelectedSession('Morning')}
                  className={`flex flex-col items-center justify-center rounded-xl border p-5 text-center transition-all duration-150 cursor-pointer ${
                    selectedSession === 'Morning'
                      ? 'border-blue-500 bg-blue-950/20 text-slate-50 shadow-lg shadow-blue-950/30'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <Clock className={`h-6 w-6 mb-2 ${selectedSession === 'Morning' ? 'text-blue-400' : 'text-slate-500'}`} />
                  <h4 className="font-bold text-sm">Morning Session</h4>
                  <p className="text-xs text-slate-500 mt-1 font-semibold">9:00 AM – 1:00 PM</p>
                </button>

                <button
                  id="select-evening-session"
                  onClick={() => setSelectedSession('Evening')}
                  className={`flex flex-col items-center justify-center rounded-xl border p-5 text-center transition-all duration-150 cursor-pointer ${
                    selectedSession === 'Evening'
                      ? 'border-blue-500 bg-blue-950/20 text-slate-50 shadow-lg shadow-blue-950/30'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  <Clock className={`h-6 w-6 mb-2 ${selectedSession === 'Evening' ? 'text-blue-400' : 'text-slate-500'}`} />
                  <h4 className="font-bold text-sm">Evening Session</h4>
                  <p className="text-xs text-slate-500 mt-1 font-semibold">2:00 PM – 5:00 PM</p>
                </button>
              </div>

              {/* Extra mobile entry option */}
              <div className="mt-5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Update Mobile for SMS Updates
                </label>
                <input
                  id="citizen-booking-mobile"
                  type="tel"
                  value={bookingMobile}
                  onChange={(e) => setBookingMobile(e.target.value)}
                  placeholder="Enter 10 digit mobile number"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 placeholder-slate-700 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

          </div>

          {/* BOOK TOKEN ACTION */}
          <div className="flex justify-end pt-2">
            <button
              id="citizen-book-token-submit"
              onClick={handleBookToken}
              disabled={loading || !selectedService || !selectedSession}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-8 py-4 font-extrabold text-sm text-slate-50 shadow-lg shadow-blue-600/15 hover:bg-blue-500 cursor-pointer transition disabled:opacity-40 uppercase tracking-widest"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirm Token Booking'}
            </button>
          </div>
        </div>
      ) : (
        /* FLOW 3: BOOKING SUCCESS TICKET PRINT RECEIPT SCREEN */
        <div className="mx-auto max-w-md space-y-6 animate-fade-in">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl text-center relative overflow-hidden">
            {/* Success check bg circle */}
            <div className="absolute top-0 right-0 left-0 bg-gradient-to-b from-emerald-500/10 to-transparent h-24"></div>

            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 mb-4 border border-emerald-500/20">
              <CheckCircle2 className="h-6 w-6" />
            </div>

            <h2 className="text-lg font-black text-slate-50 uppercase tracking-wide">Token Booked Successfully</h2>
            <p className="text-xs text-slate-400 mt-1">Please keep this ticket with you at the counter</p>

            {/* Simulated Printed Ticket Card with dotted tear-off */}
            <div className="mt-6 rounded-xl border border-dashed border-slate-800 bg-slate-950 p-6 text-left relative">
              {/* Receipt left side cut-out circle */}
              <div className="absolute left-[-6px] top-1/2 -mt-1.5 h-3 w-3 rounded-full bg-slate-900"></div>
              {/* Receipt right side cut-out circle */}
              <div className="absolute right-[-6px] top-1/2 -mt-1.5 h-3 w-3 rounded-full bg-slate-900"></div>

              <div className="text-center border-b border-slate-900 pb-3 mb-4">
                <span className="text-[10px] font-black tracking-widest text-blue-400 uppercase">Government Bureau</span>
                <h4 className="text-xs font-black text-slate-400 mt-0.5 uppercase tracking-wide">{activeToken.serviceName}</h4>
                <p className="text-[10px] text-slate-500 font-bold mt-0.5">Session: {activeToken.sessionName} Session</p>
              </div>

              {/* Huge token number */}
              <div className="text-center my-4">
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-600 block">Token Number</span>
                <span className="text-4xl font-black tracking-widest text-blue-400 font-mono led-glow-blue select-all mt-1 block">
                  {activeToken.tokenNumber}
                </span>
              </div>

              {/* QR Code and Queue Metrics Grid */}
              <div className="grid grid-cols-2 gap-4 border-t border-slate-900 pt-4 mt-2">
                <div className="space-y-2.5 text-xs">
                  <div>
                    <span className="text-[9px] text-slate-500 uppercase font-black tracking-wider">Citizen</span>
                    <p className="font-bold text-slate-200">{activeToken.citizenName}</p>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 uppercase font-black tracking-wider">Queue Position</span>
                    <p className="font-black text-slate-50 text-sm">#{activeToken.queuePosition}</p>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 uppercase font-black tracking-wider">Est. Wait Time</span>
                    <p className="font-bold text-blue-400 text-sm flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {activeToken.estimatedTime}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-center">
                  {activeToken.qrCode && (
                    <img
                      src={activeToken.qrCode}
                      alt="Token QR Code"
                      className="h-24 w-24 rounded border border-slate-800 bg-white p-1"
                    />
                  )}
                  <span className="text-[9px] text-slate-500 mt-1 font-mono tracking-widest">SCAN TO VERIFY</span>
                </div>
              </div>

              {/* Footer details */}
              <div className="mt-4 border-t border-slate-900/50 pt-3 text-center text-[9px] text-slate-500 space-y-0.5">
                <p>Booked: {new Date(activeToken.bookingTime).toLocaleDateString('en-IN')} at {formatTime(activeToken.bookingTime)}</p>
                <p className="font-extrabold text-blue-400 mt-1 uppercase tracking-wider">PLEASE WAIT IN THE RECEPTION AREA</p>
              </div>
            </div>

            {/* Action buttons */}
            <div className="mt-6 space-y-3">
              <button
                id="print-pdf-btn"
                onClick={() => generateTokenPDF(activeToken)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-extrabold text-slate-50 shadow-md hover:bg-blue-500 transition cursor-pointer uppercase tracking-wider"
              >
                <Printer className="h-4 w-4" />
                Print Token Receipt (PDF)
              </button>

              <button
                id="send-sms-btn"
                onClick={handleSendSms}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-950 py-3 text-sm font-bold text-slate-300 hover:text-white hover:bg-slate-900 hover:border-slate-700 transition cursor-pointer"
              >
                <Smartphone className="h-4 w-4 text-blue-400" />
                Get Real-Time SMS Updates
              </button>

              <button
                id="book-another-btn"
                onClick={() => {
                  setActiveToken(null);
                  setSelectedService(null);
                  setSelectedSession(null);
                  setSmsStatus(null);
                }}
                className="flex w-full items-center justify-center gap-2 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 transition cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Book Another Token
              </button>
            </div>
          </div>

          {/* SMS Toast Display if sent */}
          {smsStatus?.sent && (
            <div className="rounded-xl border border-emerald-850 bg-emerald-950/40 p-4 text-emerald-300 space-y-2 shadow-xl" id="sms-simulated-toast">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                <Smartphone className="h-4 w-4 text-emerald-400 animate-bounce" />
                SMS Integration Alert (Simulated)
              </div>
              <p className="text-xs font-semibold">{smsStatus.message}</p>
              <div className="rounded bg-slate-950 p-2.5 font-mono text-[10px] text-slate-300 border border-slate-900">
                {smsStatus.text}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
