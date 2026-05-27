import React, { useState } from 'react';
import { User } from '../types';
import { Sparkles, Send, RefreshCw, Bot, Code, Cpu, BookOpen } from 'lucide-react';

interface AiAssistantProps {
  currentUser: User;
}

export default function AiAssistant({ currentUser }: AiAssistantProps) {
  const [prompt, setPrompt] = useState('');
  const [chatHistory, setChatHistory] = useState<{ query: string; answer: string }[]>([
    {
      query: 'Hello Gemini! What architecture is CollabHub built on?',
      answer: `Welcome **${currentUser.name}**! 

I am your Gemini Technical Companion. CollabHub is currently running on an **Express + Node.js** full-stack proxy environment:
- **Client**: Single-Page Application compiling React with Vite 6.0 and Tailwind CSS v4.
- **Server**: Express back-end serving secure controllers on Port 3000.
- **WebSockets**: Live full-duplex room communication powered by Socket.IO.
- **State System**: Flat-file JSON database (\`data/db.json\`) to allow easy offline testing and container stability without external setups.

Click any of the preset prompts below or type your own question to explore architectural advice, code recipes, or prepare for engineering reviews!`
    }
  ]);
  const [loading, setLoading] = useState(false);

  // Quick preset helper questions
  const PRESET_PROMPTS = [
    { label: 'WebSocket Handshake Security', text: 'Explain how we secure Socket.IO handshakes with JWT authentication in the server-side code.' },
    { label: 'Relational Prisma vs Mongoose', text: 'Contrast Mongoose mongoose.Schema definitions (MongoDB) against the normalized relational database structures of prisma.schema.' },
    { label: 'Node Microservice Optimization', text: 'Provide three core strategies for horizontal scaling of Express APIs handling heavy Socket.io broadcasts.' }
  ];

  const handlePresetTrigger = (text: string) => {
    setPrompt(text);
  };

  const handleQuerySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;

    setLoading(true);
    const sentPrompt = prompt;
    setPrompt('');

    fetch('/api/ai/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: sentPrompt })
    })
      .then(async r => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error);
        return data;
      })
      .then(data => {
        setChatHistory(prev => [...prev, { query: sentPrompt, answer: data.reply }]);
      })
      .catch(err => {
        setChatHistory(prev => [...prev, { 
          query: sentPrompt, 
          answer: `⚠️ Failed to fetch Gemini recommendation: ${err.message}. To unlock dynamic AI responses, make sure you configure your **GEMINI_API_KEY** secret inside the Settings panel!` 
        }]);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-slate-50 dark:bg-slate-900 font-sans">
      
      {/* Upper header */}
      <div className="bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-6 py-4 shrink-0 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-indigo-700 flex items-center justify-center text-white shrink-0">
          <Bot className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            Gemini Technical Advisor
          </h2>
          <p className="text-[10px] text-slate-400 tracking-wide font-sans leading-none mt-0.5">
            Dynamic code auditor, architectural assistant, and technical interview reviewer.
          </p>
        </div>
      </div>

      {/* Main chat history space */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        {chatHistory.map((item, idx) => (
          <div key={idx} className="space-y-3">
            
            {/* User Request Bubble */}
            <div className="flex items-start gap-2.5 max-w-[80%] ml-auto flex-row-reverse">
              <span className="w-6 h-6 rounded-full bg-slate-250 dark:bg-slate-800 text-[10px] flex items-center justify-center font-bold text-slate-700 dark:text-slate-300">
                ME
              </span>
              <div className="bg-indigo-650 text-white rounded-2xl rounded-tr-none px-3.5 py-2 text-xs font-sans shadow-xs">
                {item.query}
              </div>
            </div>

            {/* AI Response Balloon */}
            <div className="flex items-start gap-2.5 max-w-[85%]">
              <div className="w-6 h-6 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-[10px] flex items-center justify-center text-indigo-600 shrink-0 border border-indigo-100 dark:border-indigo-900">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <div className="bg-white dark:bg-slate-950 border border-slate-200/60 dark:border-slate-850 px-4 py-3.5 rounded-2xl rounded-tl-none text-xs text-slate-800 dark:text-slate-350 leading-relaxed font-sans shadow-xs space-y-2 whitespace-pre-wrap">
                {item.answer}
              </div>
            </div>

          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2.5 max-w-[85%] pl-1">
            <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-850 flex items-center justify-center shrink-0">
              <RefreshCw className="w-3.5 h-3.5 text-indigo-500 animate-spin" />
            </div>
            <span className="text-[10px] text-slate-400 italic">Gemini is compiling recommendations, please wait...</span>
          </div>
        )}
      </div>

      {/* Bottom Preset Recommendations and Form Controls */}
      <div className="bg-white dark:bg-slate-950 p-4 border-t border-slate-200 dark:border-slate-850 shrink-0 space-y-3">
        
        {/* Preset list */}
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-[10px] font-bold text-slate-405 flex items-center gap-1 font-mono uppercase mr-1">
            <BookOpen className="w-3 h-3" /> Quick presets:
          </span>
          {PRESET_PROMPTS.map((prs, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handlePresetTrigger(prs.text)}
              className="px-2.5 py-1 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-slate-900 dark:hover:bg-slate-850 dark:hover:text-indigo-400 border border-slate-200 dark:border-slate-800 rounded-md text-[10px] font-semibold text-slate-500 transition cursor-pointer"
            >
              {prs.label}
            </button>
          ))}
        </div>

        {/* Form box */}
        <form onSubmit={handleQuerySubmit} className="flex gap-2.5">
          <input 
            type="text"
            required
            className="flex-1 px-4 py-2 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 text-xs text-slate-805 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-indigo-650 placeholder-slate-400"
            placeholder="Ask Gemini technical questions about Express routing, WebSockets, or scaling MERN apps..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <button 
            type="submit"
            disabled={loading}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Consult Advisor</span>
          </button>
        </form>
      </div>

    </div>
  );
}
