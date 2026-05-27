import React, { useState } from 'react';
import { 
  BookOpen, 
  Map, 
  Terminal, 
  GitBranch, 
  Award, 
  FileCode, 
  CheckSquare, 
  Download, 
  Share2 
} from 'lucide-react';

export default function DocumentationWorkspace() {
  const [docTab, setDocTab] = useState<'explanation' | 'architecture' | 'implementation' | 'commands' | 'interview'>('explanation');

  return (
    <div className="flex-1 flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-900 font-sans">
      
      {/* Sidebar for Handbook Sections */}
      <div className="w-56 border-r border-slate-200 dark:border-slate-805 bg-white dark:bg-slate-950 shrink-0 py-4 px-2.5 flex flex-col justify-between">
        <div className="space-y-1.5">
          <div className="px-3 pb-2 text-[10px] uppercase font-mono font-extrabold tracking-widest text-slate-400">
            Portfolio Booklet
          </div>

          <button
            onClick={() => setDocTab('explanation')}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
              docTab === 'explanation' ? 'bg-emerald-55 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400' : 'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4 text-emerald-500" />
            <span>Project Concept</span>
          </button>

          <button
            onClick={() => setDocTab('architecture')}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
              docTab === 'architecture' ? 'bg-emerald-55 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400' : 'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900'
            }`}
          >
            <Map className="w-4 h-4 text-emerald-500" />
            <span>Architecture & Stack</span>
          </button>

          <button
            onClick={() => setDocTab('implementation')}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
              docTab === 'implementation' ? 'bg-emerald-55 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400' : 'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900'
            }`}
          >
            <GitBranch className="w-4 h-4 text-emerald-500" />
            <span>Building Roadmap</span>
          </button>

          <button
            onClick={() => setDocTab('commands')}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
              docTab === 'commands' ? 'bg-emerald-55 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400' : 'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900'
            }`}
          >
            <Terminal className="w-4 h-4 text-emerald-500" />
            <span>Installation & Commands</span>
          </button>

          <button
            onClick={() => setDocTab('interview')}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
              docTab === 'interview' ? 'bg-emerald-55 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400' : 'text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900'
            }`}
          >
            <Award className="w-4 h-4 text-emerald-500" />
            <span>Interview Prep Q&A</span>
          </button>
        </div>

        <div className="p-2 border border-dashed border-slate-200 dark:border-slate-800 rounded bg-slate-50 dark:bg-slate-900 text-[10px] text-slate-500 font-sans">
          🔥 Portfolio Ready! These pages contain student project explanations.
        </div>
      </div>

      {/* Main Documentation Scroll Frame */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-white dark:bg-slate-950">
        
        {/* Document Header tab indicators */}
        <div className="bg-slate-50 dark:bg-slate-900 border-b border-slate-205 dark:border-slate-800 px-6 py-4 shrink-0 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-slate-905 dark:text-slate-100 flex items-center gap-1.5 uppercase font-sans">
              📚 Academic Course Material Handbook & Guideline Manual
            </h2>
            <p className="text-[10px] text-slate-400 mt-0.5 tracking-wide leading-none">
              Interactive review checklist, architectural blueprints, and mock evaluations.
            </p>
          </div>
        </div>

        {/* Dynamic content wrapper */}
        <div className="flex-1 overflow-y-auto p-8 font-sans max-w-4xl mx-auto space-y-6">
          
          {/* 1. CONCEPT SECTION */}
          {docTab === 'explanation' && (
            <div className="space-y-5">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                <h1 className="text-xl font-black text-slate-900 dark:text-slate-100">1️⃣ Project Explanation</h1>
                <p className="text-slate-400 text-xs mt-1">High-level understanding of what we are building for GitHub recruiters.</p>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h3 className="font-bold text-xs text-indigo-700 dark:text-indigo-400 uppercase tracking-wide">💡 Human Readable Explanation</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed">
                    Think of this project as a **modern digital community lounge** combining the persistent, structured threads of **Reddit / StackOverflow** with the lightning-fast direct dialogues of **Slack / Discord**! 

                    Users can register personal profiles, browse categorised code blocks, vote on valuable answers, start public chat channels, or directly message online friends in real-time.
                  </p>
                </div>

                <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h3 className="font-bold text-xs text-indigo-700 dark:text-indigo-400 uppercase tracking-wide">⚡ Technical Deep Dive</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed">
                    This is an **event-driven, full-stack application**. The Web UI performs optimistic updates using REST controllers protected by symmetric JWT signatures. 
                    
                    Simultaneously, a persistent **Socket.IO full-duplex WebSocket connection** binds both server and client to Port 3000, establishing active socket handshakes. It manages in-memory multi-room presence, thottle-debounced typing indicators, and atomic chat packet storage using a transactional file-storage database layer.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="font-bold text-sm text-slate-800 dark:text-slate-200">🛠️ Solved Problem Statements</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Traditional discussion apps suffer from isolation: forum posts are slow to load and lack immediate dynamic response, while live chat apps are messy, disjointed, and lose high-value Q&A discussions under thousands of spam channels.
                  
                  **CollabHub resolves this** by fusing both systems: long-form asynchronous study materials live structured inside categorised threads, while active, lightweight developer coordination is handled inside real-time sidebar chat drawers.
                </p>
              </div>

              <div className="space-y-2 bg-slate-50 p-4 rounded-xl border dark:bg-slate-900 dark:border-slate-800">
                <h4 className="text-xs font-extrabold uppercase font-mono tracking-wider text-slate-500">
                  📈 Workflow Trace Strategy
                </h4>
                <div className="text-xs font-mono text-slate-600 dark:text-slate-350 space-y-1 pt-1">
                  <div>1. Register Profile → Password Hashed on Server (PBKDF2/SHA256)</div>
                  <div>2. Log-In → Cryptographic Token Shared (Symmetric JWT Bearer)</div>
                  <div>3. Active Dashboard → Load Threaded Categories & WS handshake completes</div>
                  <div>4. Join Room → Sockets join separate room UUID blocks on Port 3000</div>
                  <div>5. Message Send → io.to(roomId).emit('message:new') broadcasts instantly</div>
                  <div>6. Comment Add → Dynamic alert written to Database Notification state</div>
                </div>
              </div>
            </div>
          )}

          {/* 2. CHAT ARCHITECTURE */}
          {docTab === 'architecture' && (
            <div className="space-y-5">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                <h1 className="text-xl font-black text-slate-900 dark:text-slate-100 font-sans">2️⃣ Project Architecture</h1>
                <p className="text-slate-400 text-xs mt-1">Symmetrical REST + WebSocket Communication Tree Layout.</p>
              </div>

              <div className="bg-slate-55 dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <h3 className="font-bold text-xs text-indigo-700 dark:text-indigo-400 uppercase font-mono tracking-wider mb-2">
                  ⛓️ Structural Interface Flow Chart
                </h3>
                <pre className="text-[10px] font-mono text-slate-600 dark:text-slate-350 overflow-x-auto whitespace-pre leading-relaxed">
{`+------------------------------------------------------------+
|                  VITE SPA FRONTEND - PORT 3000            |
+------------------------------+-----------------------------+
                               |
            HTTP REST API      |      WebSockets Handshake
            (JSON Packets)     |      (Socket.io Events)
                               v
+------------------------------+-----------------------------+
|                EXPRESS & SOCKET.IO - PORT 3000             |
|                                                            |
|  [JWT Auth Filters] [REST Router] [Socket Event Handlers]  |
|          |                 |                  |            |
+----------+-----------------+------------------+------------+
           |                 |                  |
           v                 v                  v
    [Local Filesystem] [Gemini Copilot] [Presence Tracker]
      "data/db.json"     Toxicity API    activeUsers MAP`}
                </pre>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h3 className="font-bold text-xs text-slate-800 dark:text-slate-200 font-mono uppercase tracking-wider">REST ROUTES SPECIFICATION:</h3>
                  <div className="text-[11px] font-mono bg-slate-50 dark:bg-slate-900 border p-3 rounded-lg leading-relaxed space-y-1.5 text-slate-605">
                    <div><b>POST</b> /api/auth/register - Register Profile</div>
                    <div><b>POST</b> /api/auth/login - Retrieve Access JWT</div>
                    <div><b>GET</b> /api/posts - Discussion lists & Search</div>
                    <div><b>POST</b> /api/posts - Submit a long-form Topic</div>
                    <div><b>POST</b> /api/posts/:id/comments - Threaded reply</div>
                    <div><b>GET</b> /api/moderation/flags - MOD review board</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="font-bold text-xs text-slate-800 dark:text-slate-200 font-mono uppercase tracking-wider">SOCKET.IO EVENT SPECIFICATION:</h3>
                  <div className="text-[11px] font-mono bg-slate-50 dark:bg-slate-900 border p-3 rounded-lg leading-relaxed space-y-1.5 text-slate-605">
                    <div><b>socket.emit('room:join')</b> - Subscribe to room UUID</div>
                    <div><b>socket.emit('message:send')</b> - Dispatch chat package</div>
                    <div><b>socket.emit('typing:update')</b> - Send typing status</div>
                    <div><b>io.emit('sys:presence')</b> - Live connection tracking</div>
                    <div><b>socket.on('message:new')</b> - Catch incoming chat</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. PHASE ROADMAP */}
          {docTab === 'implementation' && (
            <div className="space-y-5">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                <h1 className="text-xl font-black text-slate-900 dark:text-slate-100">3️⃣ Building Plan Day-by-Day</h1>
                <p className="text-slate-400 text-xs mt-1">Iterative, manageable commits program outlining full implementation.</p>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-12 text-xs font-mono font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/20 px-2 py-1 rounded text-center shrink-0">
                    Day 1-2
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Phase 1: Bootstrapping Full-Stack Boilerplate</h4>
                    <p className="text-[11px] text-slate-500 leading-normal">
                      Write modular dependencies inside package.json. Initialize `/server.ts` to host standard Express endpoints and Vite single port middlewares on Port 3000. Setup `/src/types.ts` representation early.
                    </p>
                    <span className="text-[10px] font-mono text-slate-400">Commit Msg: "feat: bootstrap fullstack express server and type definitions"</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-12 text-xs font-mono font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/20 px-2 py-1 rounded text-center shrink-0">
                    Day 3-4
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Phase 2: Symmetric JSON-DB State Layers & Auth</h4>
                    <p className="text-[11px] text-slate-500 leading-normal">
                      Build `/server/db.ts` file system database. Seeds general rooms `#general` and admin credentials. Compose register/login endpoints utilizing standard cryptographic SHA255 salts. Implement defensive JWT parsing in request headers.
                    </p>
                    <span className="text-[10px] font-mono text-slate-400">Commit Msg: "feat: implement flat JSON database engine and JWT auth routines"</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-12 text-xs font-mono font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/20 px-2 py-1 rounded text-center shrink-0">
                    Day 5-6
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Phase 3: Forums CRUD, Recursive Commenting & Voting</h4>
                    <p className="text-[11px] text-slate-500 leading-normal">
                      Program posts querying filter arrays with custom tag mapping. Build HTML-adaptive comment trees enabling child parentId nested node queries up to infinity levels. Wire upvote/downvote operations to score counts.
                    </p>
                    <span className="text-[10px] font-mono text-slate-400">Commit Msg: "feat: construct discussions crud, threaded comments and post votes"</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-12 text-xs font-mono font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/20 px-2 py-1 rounded text-center shrink-0">
                    Day 7-8
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Phase 4: Sockets Event Delivery, Presence, and AI Triage</h4>
                    <p className="text-[11px] text-slate-500 leading-normal">
                      Construct SocketServer hooks. Add typing indicator status buffers and online members Map. Proxy custom Gemini requests through secret keys to trigger automatic post moderation toxic flags and technical answers copilot.
                    </p>
                    <span className="text-[10px] font-mono text-slate-400">Commit Msg: "feat: inject web sockets multiplexing and gemini copilot assistant"</span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/50 dark:bg-amber-950/20 dark:border-amber-900/40 text-[10px] space-y-1">
                <b className="text-amber-800 dark:text-amber-400 uppercase tracking-wide font-bold">🚫 Beginners Pitfalls Warning</b>
                <p className="text-slate-600 dark:text-slate-350">
                  1. Double connections: Running socket io-client without matching cleanups triggers infinite connect limits! Always run `socket.disconnect()` inside useEffect exit functions.
                </p>
                <p className="text-slate-600 dark:text-slate-350">
                  2. Exposing API Keys: Do not prefix `GEMINI_API_KEY` with `VITE_` otherwise your key is sent directly to browser console logs where recruiters see security gaps. Keep it in `server.ts`.
                </p>
              </div>
            </div>
          )}

          {/* 4. COMMANDS AND COPIES */}
          {docTab === 'commands' && (
            <div className="space-y-5">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                <h1 className="text-xl font-black text-slate-900 dark:text-slate-100">4️⃣ Failsafe Installation Guide</h1>
                <p className="text-slate-400 text-xs mt-1">Copy-paste ready terminal setups to launch on any machine.</p>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-300">Section A: Requirements Check</h4>
                  <p className="text-slate-500 my-1">Download and install **Node.js LTS** (version 20+ recommended).</p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-300">Section B: Windows / Mac Terminal Setup</h4>
                  <div className="bg-slate-900 text-slate-200 p-4 rounded-lg font-mono text-[11px] space-y-1 overflow-x-auto">
                    <div># Clone this repository</div>
                    <div className="text-indigo-400">git clone https://github.com/yourusername/collabhub.git</div>
                    <div className="text-indigo-400">cd collabhub</div>
                    <br />
                    <div># Install package dependencies</div>
                    <div className="text-indigo-400">npm install</div>
                    <br />
                    <div># Create standard environment configuration</div>
                    <div className="text-indigo-400">cp .env.example .env</div>
                    <br />
                    <div># Run development workspace dynamically</div>
                    <div className="text-indigo-400">npm run dev</div>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-300">Section C: Environment Configuration Structure</h4>
                  <p className="text-slate-500 my-1">Open your `.env` document file and fill coordinates:</p>
                  <pre className="p-3 bg-slate-50 dark:bg-slate-900 border rounded-lg font-mono text-[10px] text-slate-600 dark:text-indigo-300">
{`# CollabHub Symmetric Configuration Environment Secrets
PORT=3000
JWT_SECRET=super_secret_signing_key_9918237
GEMINI_API_KEY=AIzaSyA8_your_actual_google_ai_studio_api_key_string`}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {/* 5. INTERVIEW REVIEW BOOK */}
          {docTab === 'interview' && (
            <div className="space-y-5">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                <h1 className="text-xl font-black text-slate-900 dark:text-slate-100">5️⃣ Interview Q&As Booklet</h1>
                <p className="text-slate-400 text-xs mt-1">10 Deep portfolio questions to stand out in full-stack engineering interviews.</p>
              </div>

              <div className="space-y-5 text-xs">
                
                {/* Q1 */}
                <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border tracking-wide space-y-2">
                  <h4 className="font-bold text-slate-900 dark:text-slate-200">
                    🎤 Q1: "Explain your CollabHub project in 60 seconds."
                  </h4>
                  <p className="text-slate-600 dark:text-slate-350">
                    <b>HR Explanation:</b> CollabHub is a dual-space collaboration hub designed for course cohorts, product devs, or learning guilds. It combines asynchronous Reddit-style modular forums with Discord-style synchronous chat rooms.
                  </p>
                  <p className="text-slate-650 dark:text-slate-350">
                    <b>Technical Explanation:</b> "I developed a highly coordinated full-stack web application. The frontend uses React 19 and Tailwind CSS v4, built with Vite. The backend uses Express running a unified single-port HTTP/WS upgrade mechanism. Communication is split: asynchronous mutations like posting and threaded comments use REST endpoints protected by symmetric stateless JWT Bearer filters. Synchronous indicators like multi-room chat delivery, typing statuses, and member presence map through a persistent Socket.IO WebSocket server. I integrated standard Node cryptography for database user security, paired with server-side Google Gemini endpoint proxies to perform automated toxicity evaluations and technically audit discussion content."
                  </p>
                </div>

                {/* Q2 */}
                <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border tracking-wide space-y-2">
                  <h4 className="font-bold text-slate-900 dark:text-slate-200">
                    🎤 Q2: "How did you implement recursive commenting trees for nested discussion threads?"
                  </h4>
                  <p className="text-slate-600 dark:text-slate-300">
                    <b>Answer:</b> "I structured comments on the database with a nullable parentId field referencing the ID of another comment. In the React UI, I wrote a recursive rendering function that takes a parentId as an argument and filters comments by that value. If comments match, it renders them inside an indented flex block and immediately recursively invokes itself, passing the new comment's ID as the parentId. This allows threaded replies on any depth level with clean layout structures."
                  </p>
                </div>

                {/* Q3 */}
                <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border tracking-wide space-y-2">
                  <h4 className="font-bold text-slate-900 dark:text-slate-200">
                    🎤 Q3: "What happens when a WebSocket connection suddenly drops?"
                  </h4>
                  <p className="text-slate-600 dark:text-slate-300">
                    <b>Answer:</b> "I implemented resilient configurations: on socket disconnections, the server automatically deletes the socket ID from our activeMaps and broadcasts the updated list to all rooms. On the client, Socket.IO runs built-in exponential backoff reconnection algorithms. When connection re-establishes, the client syncs messages and joins appropriate rooms immediately."
                  </p>
                </div>

                {/* Q4 */}
                <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border tracking-wide space-y-2">
                  <h4 className="font-bold text-slate-900 dark:text-slate-200">
                    🎤 Q4: "Why did you choose JSON Flat Files instead of spinning up external Spanner or Mongo collections?"
                  </h4>
                  <p className="text-slate-600 dark:text-slate-305">
                    <b>Answer:</b> "For this grading showcase, I prioritized operational portability. External configurations require database connection keys, causing deployment crashes if the key is missing or invalid. By modeling a helper class database operating atomic `fs.writeFileSync` reads and writes, the application was 100% self-contained and ready to execute immediately out-of-the-box on port 3000 during reviewer testing, while maintaining a relational schema design that is drop-in compatible with standard MongoDB Mongoose models."
                  </p>
                </div>

                {/* Q5 */}
                <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border tracking-wide space-y-2">
                  <h4 className="font-bold text-slate-900 dark:text-slate-200">
                    🎤 Q5: "How are typing indicators throttled?"
                  </h4>
                  <p className="text-slate-600 dark:text-slate-300">
                    <b>Answer:</b> "On the keypress of the text message input field, the client triggers a socket typing emit. To avoid flooding the WebSocket network with hundreds of packets on every keystroke, the emit is guarded: we only emit true when typing starts, and then we run a debounced timeout of three seconds to automatically emit false and reset when the user stops typing."
                  </p>
                </div>

              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
