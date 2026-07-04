import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

import Header from './components/Header';
import LedDashboard from './components/LedDashboard';
import CitizenPortal from './components/CitizenPortal';
import OfficerDashboard from './components/OfficerDashboard';
import ReportsView from './components/ReportsView';

import { api, getSavedOfficer, setAuthToken, setSavedOfficer } from './services/api';
import { DashboardState, Token } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('led');
  const [socketConnected, setSocketConnected] = useState<boolean>(false);
  const [allTokens, setAllTokens] = useState<Token[]>([]);

  // Live LED board state
  const [queueData, setQueueData] = useState<DashboardState>({
    nowServing: null,
    counterStatuses: { 1: null, 2: null, 3: null },
    waitingCount: 0,
    totalTokensIssuedToday: 0,
    completedTokens: 0,
    noShowTokens: 0,
    recentCalls: []
  });

  // Announcement state
  const [activeAnnouncement, setActiveAnnouncement] = useState<{
    text: string;
    tokenNumber: string;
    counterNumber: number;
    serviceName: string;
  } | null>(null);

  // Active officer session state
  const [officer, setOfficer] = useState<any | null>(null);

  const announcementTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Helper: Verbal announcement speaker
  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.92;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    } else {
      console.warn('SpeechSynthesis is not supported in this browser.');
    }
  };

  // 1. Establish Socket.IO real-time connection
  useEffect(() => {
    const socket = io();

    socket.on('connect', () => {
      setSocketConnected(true);
      console.log('Socket.IO connection established.');
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
      console.log('Socket.IO connection severed.');
    });

    socket.on('queue_updated', (data: DashboardState) => {
      setQueueData(data);
    });

    socket.on('voice_announcement', (announcement: any) => {
      setActiveAnnouncement(announcement);
      speak(announcement.text);

      // Dismiss live notification banner after 8 seconds
      if (announcementTimeoutRef.current) {
        clearTimeout(announcementTimeoutRef.current);
      }
      announcementTimeoutRef.current = setTimeout(() => {
        setActiveAnnouncement(null);
      }, 8000);
    });

    return () => {
      socket.disconnect();
      if (announcementTimeoutRef.current) {
        clearTimeout(announcementTimeoutRef.current);
      }
    };
  }, []);

  // 2. Fetch all tokens list for local officer filters
  const fetchAllTokens = async () => {
    // Only query backend if authorized or if displaying citizen queue
    try {
      const state = await api.getLiveQueue();
      setQueueData(state);

      // In a real system, officers fetch all tokens from backend. Let's pull tokens from daily report if logged in.
      const isLogged = localStorage.getItem('officer_jwt_token');
      if (isLogged) {
        const response = await api.getDailyReport();
        setAllTokens(response.tokens);
      }
    } catch (e) {
      console.error('Error synchronizing local queue tokens', e);
    }
  };

  useEffect(() => {
    fetchAllTokens();
    const interval = setInterval(fetchAllTokens, 15000); // safety fallback refetch
    return () => clearInterval(interval);
  }, [activeTab]);

  // Sync auth states on load
  useEffect(() => {
    const saved = getSavedOfficer();
    if (saved) {
      setOfficer(saved);
    }
  }, []);

  // Handle Logout
  const handleLogout = () => {
    setAuthToken(null);
    setOfficer(null);
    setSavedOfficer(null);
    setAllTokens([]);
    setActiveTab('led');
  };

  // Sync and update states when terminal changes
  const handleQueueUpdated = () => {
    fetchAllTokens();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100" id="main-application-container">
      
      {/* 1. MASTER HEADER & NAVIGATION */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        socketConnected={socketConnected}
        isAdmin={officer?.role === 'Admin'}
        isOfficer={officer !== null}
        onLogout={handleLogout}
      />

      {/* 2. TABBED PORTAL SCREEN RENDERERS */}
      <main className="py-6">
        {activeTab === 'led' && (
          <LedDashboard 
            queueData={queueData} 
            activeAnnouncement={activeAnnouncement} 
          />
        )}

        {activeTab === 'citizen' && (
          <CitizenPortal 
            onQueueUpdated={handleQueueUpdated} 
          />
        )}

        {activeTab === 'officer' && (
          <OfficerDashboard
            onQueueUpdated={handleQueueUpdated}
            allTokens={allTokens}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView />
        )}
      </main>

    </div>
  );
}
