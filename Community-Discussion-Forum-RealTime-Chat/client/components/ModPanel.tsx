import React, { useState, useEffect } from 'react';
import { User, Flag } from '../src/types';
import { Shield, Check, Trash2, AlertOctagon, Sparkles, RefreshCw, Eye } from 'lucide-react';

interface ModPanelProps {
  currentUser: User;
  token: string;
}

export default function ModPanel({ currentUser, token }: ModPanelProps) {
  const [flags, setFlags] = useState<Flag[]>([]);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<{ text: string; error: boolean } | null>(null);

  // Gemini Toxicity playground states
  const [testToxicityText, setTestToxicityText] = useState('');
  const [toxicityLoading, setToxicityLoading] = useState(false);
  const [toxicityResult, setToxicityResult] = useState<{ verdict: string; score: number; reason: string } | null>(null);

  useEffect(() => {
    loadFlagsList();
  }, []);

  const loadFlagsList = () => {
    setLoading(true);
    fetch('/api/moderation/flags', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) throw new Error('Failed to load moderation logs');
        return res.json();
      })
      .then(setFlags)
      .catch((err) => {
        setAlert({ text: err.message, error: true });
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const handleResolveFlag = (flagId: string, status: 'APPROVED' | 'REJECTED') => {
    fetch(`/api/moderation/resolve/${flagId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ status })
    })
      .then(res => {
        if (!res.ok) throw new Error('Resolution action failed.');
        setFlags(flags.map(f => f.id === flagId ? { ...f, status } : f));
        setAlert({ 
          text: status === 'APPROVED' 
            ? 'Violation Approved. Bad content has been purged from database!' 
            : 'Ticket Dismissed. Keep content.', 
          error: false 
        });
        setTimeout(() => setAlert(null), 3500);
      })
      .catch(err => {
        setAlert({ text: err.message, error: true });
      });
  };

  // Run arbitrary text toxicity scan on demand
  const handleTestToxicityScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testToxicityText.trim() || toxicityLoading) return;

    setToxicityLoading(true);
    setToxicityResult(null);

    fetch('/api/ai/moderator', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ targetContent: testToxicityText })
    })
      .then(async r => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error);
        return data;
      })
      .then(setToxicityResult)
      .catch((err) => {
        alert('Toxicity model lookup failed: ' + err.message);
      })
      .finally(() => {
        setToxicityLoading(false);
      });
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-slate-50 dark:bg-slate-900 font-sans">
      
      {/* Moderation header */}
      <div className="bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-6 py-4 shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              Staff Triage & Toxicity Center
            </h2>
            <p className="text-[10px] text-slate-400 tracking-wide leading-none mt-0.5 font-sans">
              Secure reports dispatcher and real-time LLM validation controls.
            </p>
          </div>
        </div>

        <button 
          onClick={loadFlagsList}
          className="p-2 bg-slate-50 border border-slate-200 dark:bg-slate-800 dark:border-slate-700 hover:bg-slate-105 rounded-lg text-slate-500 text-xs font-semibold select-none flex items-center gap-1 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Reload Feed</span>
        </button>
      </div>

      {/* Main scrolling panels */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
        
        {alert && (
          <div className={`p-4 border rounded-xl text-xs flex items-center gap-2 ${
            alert.error 
              ? 'bg-red-50 border-red-200 text-red-800 dark:bg-red-950/20 dark:border-red-900/40 dark:text-red-400' 
              : 'bg-emerald-50 border-emerald-250 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-900/40 dark:text-emerald-400'
          }`}>
            <AlertOctagon className="w-4 h-4 shrink-0" />
            <span>{alert.text}</span>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          
          {/* Flagged Item Tickets (col-span-8) */}
          <div className="lg:col-span-8 space-y-4">
            <h3 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest">
              Report Logs Dispatcher ({flags.length} active)
            </h3>

            {loading ? (
              <p className="text-xs text-slate-400 italic font-sans animate-pulse">Processing logs, please wait...</p>
            ) : flags.length === 0 ? (
              <div className="bg-white dark:bg-slate-950 p-10 border border-slate-200 dark:border-slate-800 rounded-2xl text-center">
                <Check className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Pristine Workspace!</p>
                <p className="text-xs text-slate-400 mt-1 font-sans">There are no flagged items awaiting moderation decisions.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {flags.map(fl => {
                  const isPending = fl.status === 'PENDING';
                  return (
                    <div 
                      key={fl.id}
                      className={`p-4 border rounded-xl bg-white dark:bg-slate-950 shadow-sm relative transition ${
                        isPending 
                          ? 'border-amber-300 ring-1 ring-amber-500/10' 
                          : fl.status === 'APPROVED' 
                            ? 'border-red-205 opacity-60' 
                            : 'border-slate-200 opacity-60'
                      }`}
                    >
                      {/* Ticket stats */}
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 dark:text-slate-400">
                          ID: {fl.id}
                        </span>
                        
                        <span className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${
                          fl.status === 'PENDING' 
                            ? 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-955/20' 
                            : fl.status === 'APPROVED'
                              ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-955/20'
                              : 'bg-slate-100 border-slate-300 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}>
                          {fl.status}
                        </span>
                      </div>

                      {/* Flag Details Description */}
                      <h4 className="text-xs font-bold font-sans text-slate-900 dark:text-slate-200 leading-snug">
                        Type: {fl.targetType} Flagged
                      </h4>
                      
                      <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 font-sans">
                        <b>Reporter:</b> {fl.reporterName} ({fl.reporterId})
                      </div>

                      <div className="mt-1 text-[11px] text-slate-505 dark:text-slate-400 font-sans">
                        <b>Report Reason:</b> {fl.reason}
                      </div>

                      {/* Content block */}
                      <div className="my-3 p-3 bg-slate-50 dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-lg text-xs italic font-mono text-slate-605 dark:text-slate-400 line-clamp-3">
                        {fl.targetContent}
                      </div>

                      {/* Staff choice buttons */}
                      {isPending && (
                        <div className="flex items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <button
                            onClick={() => handleResolveFlag(fl.id, 'APPROVED')}
                            className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded text-[10px] font-semibold flex items-center gap-1 cursor-pointer transition shadow-sm"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Purge Content</span>
                          </button>

                          <button
                            onClick={() => handleResolveFlag(fl.id, 'REJECTED')}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 rounded text-[10px] font-semibold cursor-pointer transition shadow-sm"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Dismiss Report</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Gemini Content Safety Screen (col-span-4) */}
          <div className="lg:col-span-4 bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm">
            <div className="flex items-center gap-1.5 text-indigo-900 dark:text-indigo-300">
              <Sparkles className="w-4.5 h-4.5 text-indigo-600 animate-pulse" />
              <h3 className="text-xs font-bold">
                Gemini Toxicity Evaluator
              </h3>
            </div>

            <p className="text-[10px] text-slate-500 leading-normal font-sans">
              Test dynamic server proxy toxicity check. This feature reads strings and requests Google Gemini API to return automated safety scores.
            </p>

            <form onSubmit={handleTestToxicityScan} className="space-y-3">
              <textarea 
                rows={3}
                required
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
                placeholder="Type dummy bad links or harsh texts to evaluate auto flags..."
                value={testToxicityText}
                onChange={(e) => setTestToxicityText(e.target.value)}
              />

              <button 
                type="submit"
                disabled={toxicityLoading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-1.5 rounded text-xs font-semibold transition flex items-center justify-center gap-1 cursor-pointer"
              >
                {toxicityLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : 'Execute Auto-Scan'}
              </button>
            </form>

            {toxicityResult && (
              <div className="p-3.5 rounded-xl border border-indigo-100/50 bg-slate-50 dark:bg-slate-900 text-[11px] font-sans space-y-2">
                <div className="flex items-center justify-between font-sans">
                  <span>Verdict Classification:</span>
                  <span className={`font-bold px-1.5 py-0.5 rounded ${
                    toxicityResult.verdict === 'SAFE' 
                      ? 'bg-emerald-50 text-emerald-800' 
                      : 'bg-red-50 text-red-800'
                  }`}>
                    {toxicityResult.verdict}
                  </span>
                </div>
                <div>
                  Toxicity Index: <b className="font-mono">{Math.round(toxicityResult.score * 100)}%</b>
                </div>
                <div className="border-t border-slate-200/50 pt-2 text-[10px] text-slate-500 leading-normal font-sans">
                  <b>AI Justification:</b> {toxicityResult.reason}
                </div>
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
