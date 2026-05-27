import React from 'react';
import { User, Role } from '../types';
import { 
  MessageSquare, 
  MessageCircle, 
  Sparkles, 
  ShieldAlert, 
  GraduationCap, 
  LogOut, 
  Terminal,
  Clock,
  User as UserIcon
} from 'lucide-react';

interface SidebarProps {
  currentUser: User;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onLogout: () => void;
  notificationCount: number;
}

export default function Sidebar({ currentUser, activeTab, onTabChange, onLogout, notificationCount }: SidebarProps) {
  
  const menuItems = [
    { id: 'discussion', label: 'Discussion Forums', icon: MessageSquare, badge: 0 },
    { id: 'chat', label: 'Channels & Live Chat', icon: MessageCircle, badge: notificationCount },
    { id: 'ai', label: 'AI Copilot Assistant', icon: Sparkles, badge: 0 },
  ];

  // Staff Moderation tab
  const canModerate = currentUser.role === 'ADMIN' || currentUser.role === 'MOD';

  return (
    <div className="w-64 bg-slate-900 border-r border-slate-805 text-white flex flex-col shrink-0 h-screen justify-between font-sans">
      
      {/* Top section: Brand Info */}
      <div className="p-5 border-b border-slate-800">
        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-lg text-white">
            C
          </div>
          <div>
            <h1 className="font-bold tracking-tight text-sm text-slate-100 uppercase">
              CollabHub v1.0
            </h1>
            <span className="text-[10px] text-indigo-400 font-mono flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Sockets Active
            </span>
          </div>
        </div>
      </div>

      {/* Mid section: Menu Lists */}
      <div className="flex-1 py-4 overflow-y-auto px-3 space-y-1">
        <span className="px-3 text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-2 font-mono">
          Community Workspace
        </span>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              id={`tab-btn-${item.id}`}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition ${
                isActive 
                  ? 'bg-indigo-600 text-white' 
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </div>
              {item.badge > 0 && (
                <span className="bg-red-500 text-white px-2 py-0.5 rounded-full text-[9px] font-bold">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Staff controls */}
        {canModerate && (
          <div className="pt-4 border-t border-slate-800 mt-4 space-y-1">
            <span className="px-3 text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-2 font-mono">
              Staff Moderation
            </span>
            <button
              onClick={() => onTabChange('moderation')}
              id="tab-btn-moderation"
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition ${
                activeTab === 'moderation' 
                  ? 'bg-amber-600 text-white' 
                  : 'text-amber-400/80 hover:bg-slate-800/80 hover:text-amber-300'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-4 h-4" />
                <span>Triage Queue</span>
              </div>
              <span className="text-[10px] bg-slate-800 text-amber-200 px-2 py-0.5 rounded border border-amber-600/20 font-mono">
                {currentUser.role}
              </span>
            </button>
          </div>
        )}

        {/* Portfolio documentation space */}
        <div className="pt-4 border-t border-slate-800 mt-4">
          <span className="px-3 text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-2 font-mono">
            Portfolio Work
          </span>
          <button
            onClick={() => onTabChange('docs')}
            id="tab-btn-docs"
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition ${
              activeTab === 'docs' 
                ? 'bg-emerald-600 text-white' 
                : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-4 h-4" />
              <span>Project Handbook</span>
            </div>
          </button>
        </div>
      </div>

      {/* Bottom section: Logged in profile */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/60">
        <div className="flex items-center gap-2.5 mb-3">
          <div className="relative shrink-0">
            <img 
              src={currentUser.avatarUrl} 
              alt={currentUser.name} 
              className="w-10 h-10 rounded-full object-cover border border-slate-700"
              referrerPolicy="no-referrer"
            />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border border-slate-950 rounded-full"></span>
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-100 truncate">{currentUser.name}</div>
            <div className="text-[10px] text-slate-400 font-mono translate-y-[-1px] flex items-center gap-1">
              <Terminal className="w-3 h-3 text-indigo-400" />
              {currentUser.role.toLowerCase()}
            </div>
          </div>
        </div>

        <button
          onClick={onLogout}
          id="btn-logout"
          className="w-full flex items-center justify-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-red-950/40 hover:text-red-400 border border-slate-700/60 rounded text-xs text-slate-300 font-semibold transition focus:outline-none"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Exit Workspace</span>
        </button>
      </div>

    </div>
  );
}
