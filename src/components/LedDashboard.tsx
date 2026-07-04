import React, { useState, useEffect } from 'react';
import { 
  Tv, 
  Users, 
  CheckCircle2, 
  UserX, 
  Volume2, 
  Clock, 
  Grid,
  BellRing
} from 'lucide-react';
import { DashboardState } from '../types';

interface LedDashboardProps {
  queueData: DashboardState;
  activeAnnouncement: { text: string; tokenNumber: string; counterNumber: number; serviceName: string } | null;
}

export default function LedDashboard({ queueData, activeAnnouncement }: LedDashboardProps) {
  const [tickerOffset, setTickerOffset] = useState(0);

  // Simple marquee ticker text effect animation
  useEffect(() => {
    const interval = setInterval(() => {
      setTickerOffset((prev) => (prev > 100 ? 0 : prev + 1));
    }, 150);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="mx-auto max-w-7xl p-6 space-y-6">
      
      {/* 1. PUBLIC ANNOUNCEMENT POPUP BANNER */}
      {activeAnnouncement && (
        <div 
          className="animate-bounce rounded-2xl bg-blue-600 border border-blue-500 p-5 shadow-[0_0_25px_rgba(37,99,235,0.4)] text-slate-50 flex items-center justify-between gap-4"
          id="active-announcement-banner"
        >
          <div className="flex items-center gap-4">
            <div className="rounded-xl bg-black/25 p-3 animate-pulse">
              <BellRing className="h-8 w-8 text-yellow-300" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-blue-200">NOW CALLING</p>
              <h3 className="text-xl md:text-2xl font-black font-mono">
                TOKEN <span className="underline decoration-yellow-400">{activeAnnouncement.tokenNumber}</span>
              </h3>
              <p className="text-sm font-semibold text-blue-500">
                Please proceed immediately to <span className="font-extrabold text-yellow-300 underline">COUNTER {activeAnnouncement.counterNumber}</span> for {activeAnnouncement.serviceName}
              </p>
            </div>
          </div>
          <div className="flex flex-col items-center gap-1.5 rounded-xl bg-black/20 px-4 py-2 border border-white/10 hidden sm:flex">
            <Volume2 className="h-5 w-5 text-slate-50 animate-pulse" />
            <span className="text-[8px] font-bold tracking-wider">SPEAKING AUDIO</span>
          </div>
        </div>
      )}

      {/* 2. LED COUNTER TOKEN GRID */}
      <div className="grid gap-6 md:grid-cols-3">
        
        {/* COUNTER 1 */}
        <div className="rounded-2xl border-2 border-slate-800 bg-slate-950 p-6 flex flex-col items-center justify-between shadow-[0_0_25px_rgba(251,191,36,0.05)] relative overflow-hidden group">
          <div className="absolute top-0 right-0 left-0 h-1.5 bg-amber-500 shadow-[0_2px_10px_rgba(251,191,36,0.5)]"></div>
          <div className="w-full flex justify-between items-center mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Counter 1 Station</span>
            <span className="rounded bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 text-[9px] font-black text-amber-400 uppercase tracking-wider">ACTIVE</span>
          </div>

          {queueData.counterStatuses[1] ? (
            <div className="text-center py-4 space-y-2">
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 block">Serving Token</span>
              <h2 className="text-6xl font-black font-mono text-amber-400 led-glow-amber select-all tracking-wider leading-none">
                {queueData.counterStatuses[1]?.tokenNumber}
              </h2>
              <span className="text-[10px] uppercase font-extrabold bg-amber-950/40 text-amber-300 border border-amber-900/40 px-3 py-1 rounded-md inline-block mt-3 tracking-wide">
                {queueData.counterStatuses[1]?.serviceName === 'Driving License' ? 'Driving License' : 'Aadhaar'}
              </span>
              <p className="text-xs text-slate-300 font-bold mt-2 truncate max-w-[180px] tracking-wide">
                {queueData.counterStatuses[1]?.citizenName}
              </p>
            </div>
          ) : (
            <div className="text-center py-10 space-y-2 text-slate-600">
              <Grid className="h-8 w-8 mx-auto stroke-1" />
              <p className="text-xs font-black uppercase tracking-widest">Counter Idle</p>
              <p className="text-[10px]">Awaiting next token call</p>
            </div>
          )}
          <div className="w-full border-t border-slate-900 pt-3 mt-4 text-center">
            <span className="text-[9px] font-black tracking-widest text-slate-500 uppercase">OFFICER TERMINAL ONLINE</span>
          </div>
        </div>

        {/* COUNTER 2 */}
        <div className="rounded-2xl border-2 border-slate-800 bg-slate-950 p-6 flex flex-col items-center justify-between shadow-[0_0_25px_rgba(34,197,94,0.05)] relative overflow-hidden group">
          <div className="absolute top-0 right-0 left-0 h-1.5 bg-green-500 shadow-[0_2px_10px_rgba(34,197,94,0.5)]"></div>
          <div className="w-full flex justify-between items-center mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Counter 2 Station</span>
            <span className="rounded bg-green-500/10 border border-green-500/20 px-2 py-0.5 text-[9px] font-black text-green-400 uppercase tracking-wider">ACTIVE</span>
          </div>

          {queueData.counterStatuses[2] ? (
            <div className="text-center py-4 space-y-2">
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 block">Serving Token</span>
              <h2 className="text-6xl font-black font-mono text-green-400 led-glow-green select-all tracking-wider leading-none">
                {queueData.counterStatuses[2]?.tokenNumber}
              </h2>
              <span className="text-[10px] uppercase font-extrabold bg-green-950/40 text-green-300 border border-green-900/40 px-3 py-1 rounded-md inline-block mt-3 tracking-wide">
                {queueData.counterStatuses[2]?.serviceName === 'Driving License' ? 'Driving License' : 'Aadhaar'}
              </span>
              <p className="text-xs text-slate-300 font-bold mt-2 truncate max-w-[180px] tracking-wide">
                {queueData.counterStatuses[2]?.citizenName}
              </p>
            </div>
          ) : (
            <div className="text-center py-10 space-y-2 text-slate-600">
              <Grid className="h-8 w-8 mx-auto stroke-1" />
              <p className="text-xs font-black uppercase tracking-widest">Counter Idle</p>
              <p className="text-[10px]">Awaiting next token call</p>
            </div>
          )}
          <div className="w-full border-t border-slate-900 pt-3 mt-4 text-center">
            <span className="text-[9px] font-black tracking-widest text-slate-500 uppercase">OFFICER TERMINAL ONLINE</span>
          </div>
        </div>

        {/* COUNTER 3 */}
        <div className="rounded-2xl border-2 border-slate-800 bg-slate-950 p-6 flex flex-col items-center justify-between shadow-[0_0_25px_rgba(59,130,246,0.05)] relative overflow-hidden group">
          <div className="absolute top-0 right-0 left-0 h-1.5 bg-blue-500 shadow-[0_2px_10px_rgba(59,130,246,0.5)]"></div>
          <div className="w-full flex justify-between items-center mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Counter 3 Station</span>
            <span className="rounded bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 text-[9px] font-black text-blue-400 uppercase tracking-wider">ACTIVE</span>
          </div>

          {queueData.counterStatuses[3] ? (
            <div className="text-center py-4 space-y-2">
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 block">Serving Token</span>
              <h2 className="text-6xl font-black font-mono text-blue-400 led-glow-blue select-all tracking-wider leading-none">
                {queueData.counterStatuses[3]?.tokenNumber}
              </h2>
              <span className="text-[10px] uppercase font-extrabold bg-blue-950/40 text-blue-300 border border-blue-900/40 px-3 py-1 rounded-md inline-block mt-3 tracking-wide">
                {queueData.counterStatuses[3]?.serviceName === 'Driving License' ? 'Driving License' : 'Aadhaar'}
              </span>
              <p className="text-xs text-slate-300 font-bold mt-2 truncate max-w-[180px] tracking-wide">
                {queueData.counterStatuses[3]?.citizenName}
              </p>
            </div>
          ) : (
            <div className="text-center py-10 space-y-2 text-slate-600">
              <Grid className="h-8 w-8 mx-auto stroke-1" />
              <p className="text-xs font-black uppercase tracking-widest">Counter Idle</p>
              <p className="text-[10px]">Awaiting next token call</p>
            </div>
          )}
          <div className="w-full border-t border-slate-900 pt-3 mt-4 text-center">
            <span className="text-[9px] font-black tracking-widest text-slate-500 uppercase">OFFICER TERMINAL ONLINE</span>
          </div>
        </div>

      </div>

      {/* 3. MIDDLE PANEL: REALTIME QUEUE STATISTICS AND RECENTLY CALLED */}
      <div className="grid gap-6 lg:grid-cols-4">
        
        {/* STATS HIGHLIGHT COLUMN */}
        <div className="lg:col-span-1 grid grid-cols-2 lg:grid-cols-1 gap-4">
          
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 shadow-lg text-center">
            <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">Waiting Count</span>
            <div className="flex justify-center items-baseline gap-1 mt-1 text-blue-400">
              <Users className="h-4 w-4" />
              <span className="text-2xl font-black font-mono">{queueData.waitingCount}</span>
            </div>
            <p className="text-[9px] text-slate-500 mt-1 uppercase font-semibold">Active queue</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 shadow-lg text-center">
            <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">Tokens Today</span>
            <div className="flex justify-center items-baseline gap-1 mt-1 text-blue-500">
              <Tv className="h-4 w-4" />
              <span className="text-2xl font-black font-mono">{queueData.totalTokensIssuedToday}</span>
            </div>
            <p className="text-[9px] text-slate-500 mt-1 uppercase font-semibold">Total bookings</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 shadow-lg text-center">
            <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">Completed</span>
            <div className="flex justify-center items-baseline gap-1 mt-1 text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              <span className="text-2xl font-black font-mono">{queueData.completedTokens}</span>
            </div>
            <p className="text-[9px] text-slate-500 mt-1 uppercase font-semibold">Processed successfully</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 shadow-lg text-center">
            <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">No-Show</span>
            <div className="flex justify-center items-baseline gap-1 mt-1 text-rose-400">
              <UserX className="h-4 w-4" />
              <span className="text-2xl font-black font-mono">{queueData.noShowTokens}</span>
            </div>
            <p className="text-[9px] text-slate-500 mt-1 uppercase font-semibold">Missed calls</p>
          </div>

        </div>

        {/* HISTORIC LOG OF RECENTLY CALLED TOKENS */}
        <div className="lg:col-span-3 rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-400" />
              Recently Called Tickets History
            </h3>
            <span className="text-[10px] font-bold text-slate-500 uppercase">Live Display logs</span>
          </div>

          <div className="flex-1 overflow-x-auto">
            {queueData.recentCalls.length > 0 ? (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500 font-bold uppercase tracking-wider">
                    <th className="py-2.5">Token Number</th>
                    <th className="py-2.5">Department Service</th>
                    <th className="py-2.5">Citizen Name</th>
                    <th className="py-2.5 text-center">Counter</th>
                    <th className="py-2.5 text-right">Called Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40">
                  {queueData.recentCalls.map((t, idx) => (
                    <tr 
                      key={t.id} 
                      className={`font-semibold hover:bg-slate-800/30 transition ${idx === 0 ? 'bg-blue-600/5 text-slate-100 border-l-2 border-blue-500 pl-2 font-black' : 'text-slate-400'}`}
                    >
                      <td className="py-3 font-mono font-bold text-blue-400 led-glow-blue">{t.tokenNumber}</td>
                      <td className="py-3 text-slate-300">{t.serviceName}</td>
                      <td className="py-3 font-medium truncate max-w-[120px] text-slate-400">{t.citizenName}</td>
                      <td className="py-3 text-center">
                        <span className="rounded bg-slate-950 px-2 py-0.5 border border-slate-800 font-bold font-mono text-slate-200">
                          {t.counterNumber}
                        </span>
                      </td>
                      <td className="py-3 text-right font-mono text-xs text-slate-500">
                        {t.calledTime ? new Date(t.calledTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) : '--'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="h-full flex flex-col justify-center items-center text-center py-12 text-gray-500 gap-2">
                <Tv className="h-8 w-8 stroke-1 text-gray-600" />
                <p className="text-xs font-bold uppercase tracking-wider">No Calls Logged Yet</p>
                <p className="text-[10px]">When an officer calls a citizen, it appears here instantly.</p>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* 4. SCROLLING TICKER MARQUEE EFFECT */}
      <div className="rounded-xl bg-slate-950 border border-slate-850 p-3 shadow-md overflow-hidden flex items-center gap-3 relative">
        <div className="rounded bg-blue-600 px-3 py-1 text-[10px] font-black uppercase text-slate-50 shadow-lg tracking-widest shrink-0 z-10">
          NOTICE
        </div>
        <div className="w-full overflow-hidden relative">
          <div 
            className="whitespace-nowrap text-xs font-semibold text-slate-400 font-mono inline-block animate-pulse"
            style={{ 
              transform: `translateX(max(0px, ${100 - tickerOffset}%))` 
            }}
          >
            ✦ Welcome to National Informatics Center Digital counter portal. ✦ Please obtain your printable token at the Citizen Portal tab. ✦ Keep your documents ready for Driving License or Aadhaar biometric verifications. ✦ Maintain public decorum and proceed to the designated counter once announced.
          </div>
        </div>
      </div>

    </div>
  );
}
