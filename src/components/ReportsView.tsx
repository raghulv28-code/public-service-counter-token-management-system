import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Download, 
  FileSpreadsheet, 
  Clock, 
  CheckCircle2, 
  UserX, 
  Users, 
  ShieldAlert,
  Loader2,
  Calendar,
  Layers
} from 'lucide-react';
import { api, getSavedOfficer } from '../services/api';
import { ReportStats, AuditLog, Token } from '../types';

export default function ReportsView() {
  const [reportType, setReportType] = useState<'daily' | 'monthly'>('daily');
  const [stats, setStats] = useState<ReportStats | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const officer = getSavedOfficer();
  const isAdmin = officer?.role === 'Admin';

  // Fetch report data
  const fetchReportData = async () => {
    // We only fetch if authenticated
    const token = localStorage.getItem('officer_jwt_token');
    if (!token) {
      setError('Operator Authentication Required. Please login to the Officer Terminal first to unlock analytical reports.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = reportType === 'daily' 
        ? await api.getDailyReport() 
        : await api.getMonthlyReport();
      
      setStats(response);

      if (isAdmin) {
        const logs = await api.getAuditLogs();
        setAuditLogs(logs);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch analytical reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportData();
  }, [reportType]);

  // Export data helper
  const exportToCSV = (data: any[], filename: string) => {
    if (data.length === 0) {
      alert('No records available to export.');
      return;
    }
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map(row => 
      Object.values(row).map(val => {
        if (typeof val === 'string') {
          return `"${val.replace(/"/g, '""')}"`;
        }
        if (val === null || val === undefined) {
          return '""';
        }
        return val;
      }).join(',')
    );
    const csvContent = "data:text/csv;charset=utf-8," + encodeURIComponent([headers, ...rows].join('\n'));
    const link = document.createElement("a");
    link.setAttribute("href", csvContent);
    link.setAttribute("download", `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportTokens = () => {
    if (!stats || !stats.tokens) return;
    
    // Map tokens to standard flat report format
    const flatData = stats.tokens.map(t => ({
      TokenNumber: t.tokenNumber,
      Service: t.serviceName,
      Session: t.sessionName,
      CitizenName: t.citizenName,
      GovernmentID: t.govId,
      Status: t.status,
      CounterServed: t.counterNumber || 'N/A',
      BookingTime: t.bookingTime,
      CalledTime: t.calledTime || 'N/A',
      CompletedTime: t.completedTime || 'N/A'
    }));

    exportToCSV(flatData, `${reportType}_token_report`);
  };

  const handleExportLogs = () => {
    if (auditLogs.length === 0) return;
    
    const flatLogs = auditLogs.map(l => ({
      Timestamp: l.timestamp,
      Action: l.action,
      Operator: l.username || 'SYSTEM',
      Details: l.details
    }));

    exportToCSV(flatLogs, 'system_audit_logs');
  };

  // Mask ID
  const maskId = (id: string) => id.replace(/\d(?=\d{4})/g, 'X');

  return (
    <div className="mx-auto max-w-7xl p-6 space-y-6">
      
      {/* ERROR GATEKEEPER DISPLAY */}
      {error ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center max-w-md mx-auto space-y-4 shadow-2xl">
          <ShieldAlert className="h-10 w-10 text-rose-500 mx-auto stroke-1" />
          <h3 className="text-base font-extrabold text-slate-100 uppercase font-display tracking-wider">Authentication Restrained</h3>
          <p className="text-xs text-slate-400">
            {error}
          </p>
          <div className="rounded bg-blue-500/5 border border-blue-500/10 p-3 text-[10px] text-blue-400">
            * Quick fix: Go to the "Officer Terminal" tab, sign in as <span className="font-mono text-slate-50 font-bold">admin</span> (password <span className="font-mono text-slate-50 font-bold">admin123</span>), then return to this page.
          </div>
        </div>
      ) : !stats ? (
        <div className="flex flex-col justify-center items-center h-64 text-slate-500 gap-2">
          <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
          <p className="text-xs font-semibold">Compiling statistical records...</p>
        </div>
      ) : (
        <div className="space-y-6">
          
          {/* HEADER PARAM CONTROLS */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="text-[10px] font-black tracking-widest text-blue-400 uppercase">DECISION SUPPORT ANALYTICS</span>
              <h2 className="text-xl font-black text-slate-100 flex items-center gap-2 mt-0.5 font-display">
                <BarChart3 className="h-5 w-5 text-blue-500" />
                Public Queue Administration Reports
              </h2>
            </div>

            {/* Daily/Monthly Filter */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">Period:</span>
              <div className="rounded-lg bg-slate-950 p-1 border border-slate-800 flex">
                <button
                  id="report-daily-btn"
                  onClick={() => setReportType('daily')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    reportType === 'daily'
                      ? 'bg-blue-600 text-slate-50'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Daily Report
                </button>
                <button
                  id="report-monthly-btn"
                  onClick={() => setReportType('monthly')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    reportType === 'monthly'
                      ? 'bg-blue-600 text-slate-50'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Monthly Report
                </button>
              </div>

              {/* Refresh */}
              <button 
                onClick={fetchReportData} 
                className="rounded-lg border border-slate-800 p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-900 cursor-pointer transition"
                title="Refresh Analytics"
              >
                <RotateCw className="h-4 w-4 text-blue-400" />
              </button>
            </div>
          </div>

          {/* METRIC SUMMARIES */}
          <div className="grid gap-4 sm:grid-cols-4">
            
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 shadow-lg relative overflow-hidden">
              <div className="absolute right-3 top-3 rounded-lg bg-blue-600/5 p-2 text-blue-400 border border-blue-500/10">
                <Layers className="h-5 w-5" />
              </div>
              <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Total Booked</span>
              <h2 className="text-3xl font-black text-slate-100 font-mono mt-1">{stats.totalTokens}</h2>
              <p className="text-[9px] text-slate-500 mt-2 font-bold uppercase">Issued tokens in period</p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 shadow-lg relative overflow-hidden">
              <div className="absolute right-3 top-3 rounded-lg bg-emerald-600/5 p-2 text-emerald-400 border border-emerald-500/10">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Total Completed</span>
              <h2 className="text-3xl font-black text-slate-100 font-mono mt-1">{stats.completed}</h2>
              <p className="text-[9px] text-emerald-400 mt-2 font-bold uppercase">
                {stats.totalTokens > 0 ? Math.round((stats.completed / stats.totalTokens) * 100) : 0}% Success rate
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 shadow-lg relative overflow-hidden">
              <div className="absolute right-3 top-3 rounded-lg bg-rose-600/5 p-2 text-rose-400 border border-rose-500/10">
                <UserX className="h-5 w-5" />
              </div>
              <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">No Show Rate</span>
              <h2 className="text-3xl font-black text-slate-100 font-mono mt-1">{stats.noShow}</h2>
              <p className="text-[9px] text-rose-400 mt-2 font-bold uppercase">
                {stats.totalTokens > 0 ? Math.round((stats.noShow / stats.totalTokens) * 100) : 0}% Missed bookings
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900 p-5 shadow-lg relative overflow-hidden">
              <div className="absolute right-3 top-3 rounded-lg bg-indigo-600/5 p-2 text-indigo-400 border border-indigo-500/10">
                <Clock className="h-5 w-5" />
              </div>
              <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Avg Waiting Time</span>
              <h2 className="text-3xl font-black text-slate-100 font-mono mt-1">{stats.avgWaitingTimeMinutes}m</h2>
              <p className="text-[9px] text-indigo-400 mt-2 font-bold uppercase">Booking to call duration</p>
            </div>

          </div>

          {/* VISUAL CHARTS BENTO-GRID */}
          <div className="grid gap-6 md:grid-cols-2">
            
            {/* BUSY HOURS CHART */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl flex flex-col">
              <div className="border-b border-slate-800 pb-3 mb-4 flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  Busy Traffic Hours distribution
                </h3>
                <span className="text-[9px] font-bold text-slate-500 uppercase">Volume density</span>
              </div>

              {stats.busyHours && stats.busyHours.length > 0 ? (
                <div className="space-y-4 flex-1 flex flex-col justify-center">
                  {stats.busyHours.slice(0, 5).map((bh, idx) => {
                    const maxCount = Math.max(...stats.busyHours.map(b => b.count));
                    const percentage = maxCount > 0 ? (bh.count / maxCount) * 100 : 0;
                    return (
                      <div key={bh.hour} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-slate-400 font-mono">{bh.hour} Shift</span>
                          <span className="text-slate-200 font-mono">{bh.count} bookings</span>
                        </div>
                        <div className="h-3 w-full rounded bg-slate-950 overflow-hidden border border-slate-850">
                          <div 
                            className={`h-full rounded transition-all duration-500 ${
                              idx === 0 ? 'bg-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.4)]' : idx === 1 ? 'bg-blue-500/80' : 'bg-blue-500/40'
                            }`}
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-slate-500 font-semibold">
                  Insufficient traffic logs to compute busy hours.
                </div>
              )}
            </div>

            {/* TOKEN DETAILS GRID TABLE & EXPORTER */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl flex flex-col">
              <div className="border-b border-slate-800 pb-3 mb-4 flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  Data Records in Period
                </h3>
                <button
                  id="export-tokens-csv-btn"
                  onClick={handleExportTokens}
                  className="flex items-center gap-1 text-[10px] rounded-md bg-slate-950 px-2 py-1 text-slate-300 border border-slate-800 hover:text-slate-100 hover:bg-slate-850 cursor-pointer font-bold transition"
                >
                  <Download className="h-3 w-3 text-blue-400" />
                  EXPORT TO CSV
                </button>
              </div>

              <div className="overflow-y-auto max-h-56 flex-1">
                {stats.tokens && stats.tokens.length > 0 ? (
                  <table className="w-full text-left text-xs font-semibold">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-500 uppercase tracking-wider text-[10px] font-black">
                        <th className="py-2">Token</th>
                        <th className="py-2">Service</th>
                        <th className="py-2">Citizen</th>
                        <th className="py-2 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/30">
                      {stats.tokens.slice(0, 15).map(t => (
                        <tr key={t.id} className="text-slate-400 hover:bg-slate-800/15">
                          <td className="py-2 font-mono font-bold text-blue-400 led-glow-blue">{t.tokenNumber}</td>
                          <td className="py-2 text-xs truncate max-w-[100px] text-slate-300">{t.serviceName}</td>
                          <td className="py-2 truncate max-w-[80px] text-slate-400">{t.citizenName}</td>
                          <td className="py-2 text-right">
                            <span className={`rounded-full px-2 py-0.5 text-[9px] font-black border uppercase font-mono ${
                              t.status === 'Completed' 
                                ? 'bg-emerald-950/20 text-emerald-400 border-emerald-900' 
                                : t.status === 'No Show'
                                ? 'bg-slate-950 text-slate-500 border-slate-800'
                                : 'bg-blue-950/20 text-blue-400 border-blue-900'
                            }`}>
                              {t.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="py-12 text-center text-xs text-slate-500 font-semibold">
                    No token data in selected period
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* SECURE AUDIT LOGGING VIEW (ADMIN ONLY) */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl flex flex-col">
            <div className="border-b border-slate-800 pb-3 mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-blue-400" />
                  Government Audit Trails (ISO-27001 Compliant)
                </h3>
                <p className="text-[10px] text-slate-500 font-semibold mt-0.5">Secure system events logging</p>
              </div>

              {isAdmin && auditLogs.length > 0 && (
                <button
                  id="export-audit-logs-btn"
                  onClick={handleExportLogs}
                  className="flex items-center gap-1 text-[10px] rounded-md bg-slate-950 px-2 py-1 text-slate-300 border border-slate-800 hover:text-slate-100 hover:bg-slate-850 cursor-pointer font-bold transition"
                >
                  <FileSpreadsheet className="h-3 w-3 text-blue-400" />
                  EXPORT AUDITS (CSV)
                </button>
              )}
            </div>

            {isAdmin ? (
              <div className="overflow-y-auto max-h-64">
                {auditLogs.length > 0 ? (
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-500 font-bold uppercase tracking-wider">
                        <th className="py-2.5">Timestamp</th>
                        <th className="py-2.5">Action Code</th>
                        <th className="py-2.5">Officer/Account</th>
                        <th className="py-2.5 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40">
                      {auditLogs.map((log) => (
                        <tr key={log.id} className="font-semibold text-slate-400 hover:bg-slate-800/20 transition">
                          <td className="py-2.5 font-mono text-[10px] text-slate-500">
                            {new Date(log.timestamp).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                              hour12: true
                            })}
                          </td>
                          <td className="py-2.5">
                            <span className="rounded bg-blue-950/20 px-2 py-0.5 border border-blue-900/30 text-blue-400 font-bold font-mono text-[10px]">
                              {log.action}
                            </span>
                          </td>
                          <td className="py-2.5 text-slate-300 font-mono text-xs">{log.username || 'SYSTEM'}</td>
                          <td className="py-2.5 text-right text-xs text-slate-400 truncate max-w-[280px]" title={log.details}>
                            {log.details}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="py-8 text-center text-xs text-slate-500 font-semibold">
                    No secure events logged.
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-6 text-center space-y-2">
                <ShieldAlert className="h-6 w-6 text-amber-500 mx-auto stroke-1" />
                <h4 className="text-xs font-bold text-slate-300 uppercase">Restricted Logging Panel</h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Only administrators holding certified credentials can audit system actions. Please login as the <span className="font-mono text-slate-50 font-bold">admin</span> user to view complete logs.
                </p>
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
}

interface RotateCwProps {
  className?: string;
}
function RotateCw({ className }: RotateCwProps) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" /><path d="M16 16h5v5" /></svg>
  );
}
