import React, { useState } from 'react';
import { User } from '../src/types';
import { LogIn, UserPlus, Mail, Lock, User as UserIcon, BookOpen, AlertCircle, RefreshCw } from 'lucide-react';

interface AuthPageProps {
  onSuccess: (token: string, user: User) => void;
}

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80'
];

export default function AuthPage({ onSuccess }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(PRESET_AVATARS[0]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Student Quick Login Assist
  const handleQuickLogin = (role: 'ADMIN' | 'MOD' | 'ALICE' | 'BOB') => {
    let emailInput = '';
    let passInput = '';
    
    if (role === 'ADMIN') { emailInput = 'admin@community.com'; passInput = 'admin123'; }
    else if (role === 'MOD') { emailInput = 'mod@community.com'; passInput = 'mod123'; }
    else if (role === 'ALICE') { emailInput = 'alice@community.com'; passInput = 'alice123'; }
    else if (role === 'BOB') { emailInput = 'bob@community.com'; passInput = 'bob123'; }

    setError(null);
    setLoading(true);

    fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailInput, password: passInput })
    })
      .then(res => {
        if (!res.ok) throw new Error('Invalid seed credentials');
        return res.json();
      })
      .then(data => {
        onSuccess(data.token, data.user);
      })
      .catch(err => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password || (!isLogin && !name)) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const bodyArgs = isLogin 
      ? { email, password } 
      : { email, password, name, bio, avatarUrl };

    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyArgs)
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Authentication action failed');
        }
        return data;
      })
      .then(data => {
        onSuccess(data.token, data.user);
      })
      .catch((err: any) => {
        setError(err.message || 'Server connection error');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-5xl bg-white dark:bg-slate-900 rounded-2xl shadow-xl overflow-hidden border border-slate-200 dark:border-slate-800 grid md:grid-cols-12">
        
        {/* Left Grid Panel: Brand & Presentation Info */}
        <div className="md:col-span-5 bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 p-8 flex flex-col justify-between text-white font-sans">
          <div>
            <div className="inline-flex items-center gap-2 bg-indigo-600/50 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-semibold tracking-wider uppercase mb-6">
              <BookOpen className="w-3.5 h-3.5" /> Fullstack Course Project
            </div>
            <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight mb-3">
              Community Forum & Live Chat
            </h1>
            <p className="text-sm text-indigo-100 leading-relaxed mb-6">
              A high-fidelity industry prototype showcasing real-time bidirectional communication, threaded asynchronous discussions, automated content screening, and persistent student portfolios.
            </p>
            
            <div className="space-y-4 text-xs font-mono">
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center shrink-0">1</span>
                <span><b>Database State</b>: Robust JSON-backed transactional filesystem.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center shrink-0">2</span>
                <span><b>Real-Time Chat</b>: Full-duplex WebSocket rooms with Socket.IO.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center shrink-0">3</span>
                <span><b>Moderation Gate</b>: Automated text toxicity scans via Google Gemini API.</span>
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-indigo-600/40 pt-6">
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-200 mb-3 block">
              💡 Student Quick Login Guides:
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleQuickLogin('ALICE')}
                id="btn-fast-alice"
                className="w-full text-left px-2.5 py-1.5 bg-indigo-900/40 hover:bg-indigo-900/70 border border-indigo-600/30 rounded text-slate-100 transition text-[11px] font-mono truncate cursor-pointer"
              >
                👤 Alice (Member)
              </button>
              <button
                onClick={() => handleQuickLogin('BOB')}
                id="btn-fast-bob"
                className="w-full text-left px-2.5 py-1.5 bg-indigo-900/40 hover:bg-indigo-900/70 border border-indigo-600/30 rounded text-slate-100 transition text-[11px] font-mono truncate cursor-pointer"
              >
                👤 Bob (Designer)
              </button>
              <button
                onClick={() => handleQuickLogin('MOD')}
                id="btn-fast-mod"
                className="w-full text-left px-2.5 py-1.5 bg-amber-900/30 hover:bg-amber-900/50 border border-amber-600/30 rounded text-amber-200 transition text-[11px] font-mono truncate cursor-pointer"
              >
                🛡️ Marcus (Mod)
              </button>
              <button
                onClick={() => handleQuickLogin('ADMIN')}
                id="btn-fast-admin"
                className="w-full text-left px-2.5 py-1.5 bg-emerald-900/30 hover:bg-emerald-900/50 border border-emerald-600/30 rounded text-emerald-200 transition text-[11px] font-mono truncate cursor-pointer"
              >
                ⚙️ Sarah (Admin)
              </button>
            </div>
            <div className="text-[10px] text-indigo-300 mt-2 font-sans0">
              Tip: Click any profile above to instantly skip register pages and login!
            </div>
          </div>
        </div>

        {/* Right Grid Panel: Registration and Login Forms */}
        <div className="md:col-span-7 p-8 md:p-12 flex flex-col justify-center">
          <div className="mb-8">
            <h2 className="text-xl font-bold font-sans text-slate-900 dark:text-slate-100">
              {isLogin ? 'Sign-In to Community' : 'Create Student Profile'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-sans">
              {isLogin ? 'Access your threads, channels and direct messages.' : 'Generate a brand new member identity to participate.'}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-lg text-red-700 dark:text-red-400 text-xs flex items-center gap-2" id="auth-error-msg">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Your Name *
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                    <input
                      type="text"
                      className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:text-slate-100"
                      placeholder="Jane Doe"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Profile Bio (Optional)
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:text-slate-100"
                    placeholder="Fullstack Engineer..."
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="email"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:text-slate-100"
                  placeholder="name@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Secure Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="password"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600 dark:text-slate-100"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            {!isLogin && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Select Profile Avatar
                </label>
                <div className="flex flex-wrap gap-2.5 items-center">
                  {PRESET_AVATARS.map((url, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setAvatarUrl(url)}
                      className={`relative w-11 h-11 rounded-full overflow-hidden border-2 transition cursor-pointer ${
                        avatarUrl === url ? 'border-indigo-600 scale-105' : 'border-transparent hover:scale-105'
                      }`}
                    >
                      <img src={url} alt={`Avatar ${i}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              id="submit-auth-btn"
              className="w-full mt-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-lg text-sm font-semibold transition flex items-center justify-center gap-2 focus:outline-none disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : isLogin ? (
                <>
                  <LogIn className="w-4 h-4" /> Sign In To Account
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" /> Register For Free
                </>
              )}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-150 dark:border-slate-800 pt-6 text-center">
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError(null);
              }}
              id="btn-toggle-auth-mode"
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-semibold cursor-pointer"
            >
              {isLogin ? "Don't have an account? Register profile here" : "Already have a profile active? Sign in here"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
