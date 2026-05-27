/**
 * Main Application Envelope coordinating Auth, Routing and Sockets Alert broadcasts.
 */

import React, { useState, useEffect } from 'react';
import { User } from './types';
import AuthPage from './components/AuthPage';
import Sidebar from './components/Sidebar';
import ForumSection from './components/ForumSection';
import ChatSection from './components/ChatSection';
import AiAssistant from './components/AiAssistant';
import ModPanel from './components/ModPanel';
import DocumentationWorkspace from './components/DocumentationWorkspace';
import { Sparkles, Terminal, Bell } from 'lucide-react';

export default function App() {
  // Session storage keys
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('discussion');
  const [notificationCount, setNotificationCount] = useState(0);
  const [recentNotification, setRecentNotification] = useState<{ title: string; content: string } | null>(null);

  // Phase 1: On mount, load session storage tokens
  useEffect(() => {
    const rawToken = localStorage.getItem('collab_token');
    const rawUser = localStorage.getItem('collab_user');

    if (rawToken && rawUser) {
      setToken(rawToken);
      setCurrentUser(JSON.parse(rawUser));
    }
  }, []);

  // Phase 2: Check unread system notifications
  useEffect(() => {
    if (!token) return;

    // Direct interval polling for background thread comment counts alerts
    const checkAlerts = () => {
      fetch('/api/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => {
          if (!res.ok) throw new Error();
          return res.json();
        })
        .then(data => {
          const unread = data.filter((n: any) => !n.seen);
          setNotificationCount(unread.length);
        })
        .catch(() => {});
    };

    checkAlerts();
    const interval = setInterval(checkAlerts, 10000); // Poll notifications every 10 seconds

    return () => clearInterval(interval);
  }, [token, activeTab]);

  const handleAuthSuccess = (newToken: string, newUser: User) => {
    localStorage.setItem('collab_token', newToken);
    localStorage.setItem('collab_user', JSON.stringify(newUser));
    setToken(newToken);
    setCurrentUser(newUser);
    setActiveTab('discussion');
  };

  const handleLogout = () => {
    localStorage.removeItem('collab_token');
    localStorage.removeItem('collab_user');
    setToken(null);
    setCurrentUser(null);
    setActiveTab('discussion');
    setNotificationCount(0);
  };

  // If user session is not verified, show login/registers
  if (!token || !currentUser) {
    return <AuthPage onSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 dark:bg-slate-950 font-sans relative">
      
      {/* Toast Alert Popups for socket message notifications */}
      {recentNotification && (
        <div className="absolute top-4 right-4 bg-slate-900 border border-indigo-500/30 text-white p-3.5 rounded-xl shadow-2xl z-55 max-w-xs animate-bounce flex items-start gap-2.5">
          <Bell className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold font-mono tracking-tight">{recentNotification.title}</h4>
            <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{recentNotification.content}</p>
          </div>
          <button 
            onClick={() => setRecentNotification(null)}
            className="text-slate-400 hover:text-white text-xs font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* Side Navigation Rail */}
      <Sidebar 
        currentUser={currentUser} 
        activeTab={activeTab} 
        onTabChange={(tab) => {
          setActiveTab(tab);
          // If switching to chat workspace, dismiss unread notification badges
          if (tab === 'chat') {
            fetch('/api/notifications/read', {
              method: 'POST',
              headers: { 'Authorization': `Bearer ${token}` }
            })
              .then(() => setNotificationCount(0))
              .catch(() => {});
          }
        }} 
        onLogout={handleLogout}
        notificationCount={notificationCount}
      />

      {/* Main Right Content Panel Viewports */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {activeTab === 'discussion' && <ForumSection currentUser={currentUser} token={token} />}
        {activeTab === 'chat' && <ChatSection currentUser={currentUser} token={token} />}
        {activeTab === 'ai' && <AiAssistant currentUser={currentUser} />}
        {activeTab === 'moderation' && <ModPanel currentUser={currentUser} token={token} />}
        {activeTab === 'docs' && <DocumentationWorkspace />}
      </div>

    </div>
  );
}
