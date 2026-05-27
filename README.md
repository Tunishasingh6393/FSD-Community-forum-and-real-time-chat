# CollabHub: Community Discussion Forum with Real-Time Chat

A high-performance, industry-oriented full-stack student showcase project combining structured asynchronous thread discussions (Reddit/StackOverflow style) with lightning-fast, bi-directional real-time communication channels and direct messages (Discord/Slack style).

Integrated server-side assistant mechanisms utilize safe proxy connections to **Google Gemini AI Models** to answer forum technical questions and execute automated text toxicity evaluations.

---

## 🚀 Key Project Capabilities & Features
1. **Asynchronous Forums**: Browse, search, filter, and create discussion topics. Toggle categories and distinct hashtags with customized colors.
2. **Dynamic Voting System**: Upvote or downvote posts and comments dynamically, calculating aggregate scores instantly using atomic server operations.
3. **N-Depth Recursive Comment Trees**: Enable infinite threaded reply nesting. Comment responses query and append child branches cleanly with indents.
4. **Real-Time WebSocket Rooms**: Direct messaging lanes and public chat channels powered by Socket.IO attached right to the Express routing layer on Port 3000.
5. **Presence Awareness Indicators**: Server tracking logs active socket connections and renders user visual bubbles indicating who is currently online.
6. **Debounced Typing Awareness**: Transmits typing states from clients with custom timeout delays to prevent network packet flooding.
7. **Gemini AI Technical Advisor**: Prompts Gemini models server-side to review discussion title contexts and suggest best coding practices instantly.
8. **Staff Triage & Toxicity Scan**: Flags bad content feeds to dynamic Moderation tables. Reviewers can purge contents or test strings on the Gemini Content Safety analyzer.

---

## 🏛️ System Architecture Tree

```
                     +---------------------------------------+
                     |         Vite + React Frontend         |
                     |             (Port 3000)               |
                     +---+-------------------------------+---+
                         |                               |
          HTTP REST API  |                               | WebSockets Handshake
         (JWT Protected) |                               | (Bearer Token Guard)
                         v                               v
                     +---+-------------------------------+---+
                     |         Express & Socket.IO           |
                     |         (Single Port 3000)            |
                     +---+---------------+---------------+---+
                         |               |               |
                         v               v               v
                +--------+---+   +-------+----+   +------+------+
                |  Flat-File |   | Server-Side|   |  Dynamic    |
                |  JSON-DB   |   | Gemini API |   |  Presence   |
                | (db.json)  |   | (Copilot)  |   |  Tracker    |
                +------------+   +------------+   +-------------+
```

---

## 📁 Repository Directory Structure
```
collabhub/
│
├── data/                       # Local flat-file database
│   └── db.json                 # Core persistent data store
│
├── server/                     # Modular backend services
│   └── db.ts                   # JSON Database schemas and seeds
│
├── src/                        # Client SPA views
│   ├── components/             # Sub-components and modular drawers
│   │   ├── AuthPage.tsx        # Register & Login forms with pre-sets
│   │   ├── Sidebar.tsx         # Left navigation bar
│   │   ├── ForumSection.tsx    # Topics listing, details, voting, replies
│   │   ├── ChatSection.tsx     # Channel selector, online indicator, chat bubbles
│   │   ├── AiAssistant.tsx     # Gemini Technical Advisor workspace
│   │   ├── ModPanel.tsx        # Staff flag reviewer & content safety playground
│   │   └── DocumentationWorkspace.tsx # Interactive presentation guidelines
│   │
│   ├── types.ts                # TypeScript shared schemas
│   ├── main.tsx                # Client entrypoint
│   └── App.tsx                 # Layout envelope and polling managers
│
├── server.ts                   # Express server config, JWT filters, WS routes
├── package.json                # Project dependencies and script compilers
├── vite.config.ts              # Vite configurations
└── README.md                   # Core product documentation
```

---

## 🛠️ REST API Specification

### Authentication Endpoint
* **POST** `/api/auth/register` - Creates a new user profile using PBKDF2 hashing.
* **POST** `/api/auth/login` - Validates credentials and returns a stateless JWT.
* **GET** `/api/auth/me` - Verifies bearer token signature and returns user detail.

### Discussions & Comments
* **GET** `/api/posts` - Queries post arrays. Supports categoryId, tag, and search queries.
* **POST** `/api/posts` - Submits a long-form topic.
* **POST** `/api/posts/:id/vote` - Upvotes/Downvotes discussions.
* **DELETE** `/api/posts/:id` - Deletes post (Staff or Author only).
* **POST** `/api/posts/:postId/comments` - Inserts nested comments using parentId references.

### Chatrooms, Notifications & Moderation
* **GET** `/api/rooms` - Loads accessible DM rooms or public channels.
* **POST** `/api/rooms` - Instantiates new public channels or private DM lists.
* **GET** `/api/notifications` - Lists unread reply alerts.
* **POST** `/api/notifications/read` - Flags notifications as read.
* **GET** `/api/moderation/flags` - Displays triage queues (Requires ADMIN/MOD).
* **POST** `/api/moderation/resolve/:id` - Approves purges or dismisses flagged tickets.

---

## ⚡ WebSocket Socket.IO Events

| Event Trigger | Direction | Execution Details |
|---|---|---|
| `room:join` | Client -> Server | Directs socket to subscribe to a target room ID. |
| `room:leave` | Client -> Server | Unsubscribes client from target room ID. |
| `message:send` | Client -> Server | Dispatches chat text/image metadata package. |
| `typing:update` | Client -> Server | Announces whether user holds active focal inputs. |
| `sys:presence` | Server -> Client | Broadcast list of active online users to all. |
| `message:new` | Server -> Client | Broadcasts newly stored chat packets in appropriate rooms. |
| `typing:status` | Server -> Client | Sends updated list of typing names in target rooms. |

---

## 🔧 Installation & Manual Setup

### 1. Requirements Check
Download and install Node.js LTS (v20+ recommended).

### 2. Manual Commands Action (macOS / Windows / Linux)
```bash
# Clone repository
git clone https://github.com/your-username/collabhub.git
cd collabhub

# Install required dependencies
npm install

# Write variables config
cp .env.example .env
```

### 3. Open `.env` and enter credentials:
```env
PORT=3000
JWT_SECRET=super_secret_signing_key_9918237
GEMINI_API_KEY=AIzaSyA8_your_actual_google_ai_studio_api_key_string
```

### 4. Direct Compilers run
```bash
# Start development server
npm run dev

# Compile production bundles
npm run build

# Start production server
npm start
```
Go to `http://localhost:3000` to preview in your browser!

---

## 🎨 Professional Portfolio Showcase Guidance
Reviewers and recruiters can skip manual logins by clicking any of the **Preset Student Profiles** in the login panel (Alice, Bob, Sarah, Marcus). 

To demonstrate real-time WebSocket interactions to recruiters, open `http://localhost:3000` in **two separate browser windows** side-by-side:
1. Log in as **Alice** on Window A.
2. Log in as **Bob** on Window B.
3. Open the **Channels & Live Chat** tab in both windows.
4. Click `#general` or start a direct DM.
5. Code typing in Window A will immediately display a typing bubble in Window B! Send a chat message or upvote threads; changes render on opposite screens without a page refresh!
