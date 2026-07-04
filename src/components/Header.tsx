import React from 'react';
import { Landmark, Tv, Users, Briefcase, BarChart3, Radio } from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  socketConnected: boolean;
  isAdmin: boolean;
  isOfficer: boolean;
  onLogout: () => void;
}

export default function Header({
  activeTab,
  setActiveTab,
  socketConnected,
  isAdmin,
  isOfficer,
  onLogout
}: HeaderProps) {
  const [time, setTime] = React.useState(new Date());

  React.useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = time.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });

  return (
    <header className="border border-slate-800 bg-slate-900/90 backdrop-blur-md px-6 py-4 shadow-2xl rounded-xl mx-auto max-w-7xl mt-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        
        {/* Government Emblem and Title */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center font-black text-2xl text-slate-50 shadow-[0_0_20px_rgba(37,99,235,0.45)]">
            <Landmark className="h-6 w-6 text-slate-50" id="gov-emblem-icon" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black tracking-widest text-blue-500 uppercase">National Informatics Center</span>
              <span className="h-1 w-1 rounded-full bg-slate-700"></span>
              <span className="text-[10px] font-bold tracking-wider text-green-400 uppercase">Government of India</span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-50 uppercase font-display">
              Public Service Center
            </h1>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
              Token Management System • Active Counters C1-C3
            </p>
          </div>
        </div>

        {/* Dynamic Status Badges, Clock, and Navigation */}
        <div className="flex flex-wrap items-center gap-6 justify-between md:justify-end">
          {/* Live Clock */}
          <div className="text-left md:text-right">
            <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Current Local Time</div>
            <div className="text-lg font-mono font-bold text-slate-200 tracking-wide">{formattedTime}</div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Socket Connection Badge */}
            <span className={`px-3 py-1 text-xs font-bold rounded-full border flex items-center gap-1.5 uppercase ${
              socketConnected 
                ? 'bg-green-950/40 text-green-400 border-green-800/60 animate-pulse' 
                : 'bg-red-950/40 text-red-400 border-red-900/60'
            }`}>
              <span className={`h-1.5 w-1.5 rounded-full ${socketConnected ? 'bg-green-400' : 'bg-red-400'}`}></span>
              {socketConnected ? 'System Live' : 'Offline'}
            </span>

            {/* User Role Indicator */}
            {(isOfficer || isAdmin) && (
              <div className="flex items-center gap-2 rounded-full bg-slate-800 border border-slate-700 px-3 py-1 text-xs font-semibold">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400"></span>
                <span className="text-slate-300">
                  {isAdmin ? 'ADMINISTRATOR' : 'OFFICER MODE'}
                </span>
                <button 
                  onClick={onLogout} 
                  className="ml-1 text-[10px] text-red-400 hover:text-red-300 hover:underline border-l border-slate-700 pl-2 font-black cursor-pointer"
                >
                  LOGOUT
                </button>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Main Tabs switcher */}
      <div className="mx-auto mt-4 max-w-7xl">
        <nav className="flex flex-wrap gap-1 border-t border-slate-800/50 pt-3">
          <button
            id="tab-led-btn"
            onClick={() => setActiveTab('led')}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-all duration-150 cursor-pointer ${
              activeTab === 'led'
                ? 'bg-blue-600 text-slate-50 shadow-lg shadow-blue-600/10'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <Tv className="h-4 w-4" />
            Live LED Board
          </button>

          <button
            id="tab-citizen-btn"
            onClick={() => setActiveTab('citizen')}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-all duration-150 cursor-pointer ${
              activeTab === 'citizen'
                ? 'bg-blue-600 text-slate-50 shadow-lg shadow-blue-600/10'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <Users className="h-4 w-4" />
            Citizen Bookings
          </button>

          <button
            id="tab-officer-btn"
            onClick={() => setActiveTab('officer')}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-all duration-150 cursor-pointer ${
              activeTab === 'officer'
                ? 'bg-blue-600 text-slate-50 shadow-lg shadow-blue-600/10'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <Briefcase className="h-4 w-4" />
            Officer Terminal
          </button>

          <button
            id="tab-reports-btn"
            onClick={() => setActiveTab('reports')}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-all duration-150 cursor-pointer ${
              activeTab === 'reports'
                ? 'bg-blue-600 text-slate-50 shadow-lg shadow-blue-600/10'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            Admin Reports
          </button>
        </nav>
      </div>
    </header>
  );
}
