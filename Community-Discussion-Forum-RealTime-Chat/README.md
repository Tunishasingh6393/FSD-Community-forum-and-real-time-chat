# Community Discussion Forum with Real-Time Chat

A modern, full-stack, industry-oriented community collaboration and learning platform. This codebase integrates nested, tag-filtered **Discussion Forums (Posts & Upvoting)** with high-concurrency **Real-Time WebSockets Chat (Public Rooms, Direct Messaging, Typing Indicators, & Presence Maps)**, fortified by an automated **AI Moderator and Senior Tech Assistant (Gemini API)**.

This repository is structured according to professional enterprise standards, serving as an exceptional portfolio project (**Proof of Work**) for GitHub.

---

## 🎨 System Architecture Overview

Below is the conceptual structure showing how clients, the Express API routes, the Socket.IO cluster, and the AI scanning layers integrate.

```
+---------------------------------------------------------------------------------+
|                                 CLIENT VIEWPORT                                 |
|                       (React, Tailwind CSS v4, Lucide Icons)                     |
+---------------------------------------------------------------------------------+
         |                                                       ^
         | HTTP REST Requests                                    | WebSocket Duplex Pipelines
         | (JWT Auth Headers)                                    | (handshake, presence, typing)
         v                                                       v
+-------------------------------+                       +-------------------------------+
|       EXPRESS WEB SERVER      |                       |       SOCKET.IO ENGINE        |
|  - authRoutes & forumRoutes   |                       |  - activeUsers Map            |
|  - chatRoutes & aiRoutes      |                       |  - typingTracker Set          |
+-------------------------------+                       +-------------------------------+
         |                                                       |
         | Read/Write                                            | Send live alerts
         +--------------------------+----------------------------+
                                    |
                                    v
                        +-----------------------+
                        |  IN-MEMORY DB SERVER  |
                        |      (Seed JSON)      |
                        +-----------------------+
                                    |
                        +-----------------------+           +-----------------------+
                        |   AI SERVICES CELL    | <=======> |   GEMINI FLASH API    |
                        |  - Toxicity Verdicts  |           | (Google GenAI SDK v2) |
                        |  - Tech Coding Coach  |           +-----------------------+
                        +-----------------------+
```

---

## 📂 Project Directory Structure & Folder Taxonomy

```
Community-Discussion-Forum-RealTime-Chat/
├── client/                               # React Single Page Application (Vite compiler)
│   ├── src/
│   │   ├── App.tsx                       # App Shell: Coordinates Session Storage & Workspace Tabs
│   │   ├── main.tsx                      # SPA DOM mounting entrance
│   │   ├── index.css                     # Global Inter font bindings and Tailwind v4 imports
│   │   └── types.ts                      # Strict TypeScript Contract Typings
│   ├── components/
│   │   ├── AuthPage.tsx                  # Login and register pages with quick-seed credentials
│   │   ├── Sidebar.tsx                   # Elegant sidebar controller and notification badges
│   │   ├── ForumSection.tsx              # CRUD Threads: Markdown posts, recursive comments, votes
│   │   ├── ChatSection.tsx               # Websockets chat: typing events, presence grids, image links
│   │   ├── AiAssistant.tsx               # Senior Technical Copilot Chat Workspace interface
│   │   ├── ModPanel.tsx                  # Staff Dashboard: pending flag queues, AI scan reviews
│   │   └── DocumentationWorkspace.tsx    # Interactive command tutorials and interview preparation
│   └── package.json                      # Client package configurations
│
├── server/                               # Scalable CommonJS/TS Modular Express Application
│   ├── config/
│   │   └── db.ts                         # In-memory transactional file system database layer
│   ├── middleware/
│   │   └── auth.ts                       # JWT symmetric middleware protecting REST controllers
│   ├── controllers/
│   │   ├── authController.ts             # Authorization routines, registries, and token signers
│   │   ├── forumController.ts            # Topic indices, votes tally, and threaded comment chains
│   │   ├── chatController.ts             # Room management, DMs allocation, and abuse logs
│   │   └── aiController.ts               # Gemini smart pipelines (Assistant & Automated Mod)
│   ├── routes/
│   │   ├── authRoutes.ts                 # Map registration and session check gates
│   │   ├── forumRoutes.ts                # Map threads, voting, and commentaries REST paths
│   │   ├── chatRoutes.ts                 # Map channels, direct messages query, and notifications
│   │   └── aiRoutes.ts                   # Map copilot chats and toxic evaluation routes
│   ├── sockets/
│   │   └── chatSockets.ts                # Sockets.IO central event loop (messages, typers, presencia)
│   ├── server.ts                         # Unified server start-up file (merges Express & Sockets)
│   └── package.json                      # Server script configurations
│
├── README.md                             # Repository Master Documentation
└── docs/                                 # Architectural blueprint documentation and diagrams
```

### Folder Explanations

1. **`client/`**: Holds all the frontend application code. Build configurations run inside browser scope.
2. **`client/components/`**: Standard, reusable layouts separated using Single Responsibility principles. No monolithic blockages.
3. **`server/`**: Robust Node.js API server configured cleanly with structured controllers, avoiding spaghetti files.
4. **`server/config/`**: Sets up DB wrappers. Perfect for quick mock database swaps (Postgres, MongoDB, etc.) with zero modification to upper middleware logic.
5. **`server/middleware/`**: Request filters (such as JWT decrypters) to block unauthenticated requests.
6. **`server/controllers/`**: Coordinates pure route outputs, separating application logic from URL path setups.
7. **`server/routes/`**: Simple mapping definitions linking router verbs (`GET`, `POST`, `DELETE`, etc.) to controller endpoints.
8. **`server/sockets/`**: Independent subscription node isolating raw WebSocket protocols from other traditional HTTP REST handlers.

---

## ⚡ Real-Time WebSocket Handshake & Life-cycle

When a user logs in, they initiate a persistent stateful upgrade. The visual flow below shows this process:

```
[ Client SPA ]                                               [ Sockets.IO Server ]
      |                                                                |
      | ------ 1. Upgraded Handshake (Auth: JWT in Headers) ---------> |
      |                                                                |
      | <----- 2. Verifies Token Signature (JWT_SECRET) -------------- |
      |                                                                |
      | <----- 3. Connection Approved (Socket ID allocated) ---------- |
      |                                                                |
      | -- 4. "room:join" (joins channel or DM space) ---------------> |
      | -- 5. "typing:update" (isTyping: true) ----------------------> |
      |                                                                |
      | <----- 6. Broadcasts list of typers to room ------------------ |
      |                                                                |
      | -- 7. "message:send" (text payload & attributes) ------------> |
      |                                                                |
      | <----- 8. Dispatches "message:new" to all room socket members  |
```

---

## 💎 Features Checklist

- **Strict JWT Protection**: Seamless access validation with immediate redirection if a session expires or is missing.
- **Bento & Slate Visual Themes**: A high-contrast design paired with a soft background layout that minimizes eye strain.
- **Recursive / Nested Comments**: Enables discussions with upvote calculations, similar to platforms like Reddit.
- **WebSocket DM and Room Chat**: Real-time communication with active subscriber tracking.
- **Double-verification Typing Indicators**: Features server-side debounced indicators to prevent performance issues.
- **AI-Driven Moderator**: Integrated automatic text scanning that returns toxicity scores and detailed reasoning before flags are processed.
- **AI Senior Tech Copilot**: Provides helpful chat answers for complex subjects like Data Structures & Algorithms, React Hooks, and backend routing.

---

## 🚀 Local Installation & Execution Guide

### Prerequisites

- [Node.js](https://nodejs.org/en/) (v18.x or subsequent recommended)
- `npm` or `yarn`

### Setup Instructions

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/your-username/Community-Discussion-Forum-RealTime-Chat.git
   cd Community-Discussion-Forum-RealTime-Chat
   ```

2. **Configure Environment Secret Keys**:
   Create a `.env` file inside the root workspace folder:
   ```env
   PORT=3000
   JWT_SECRET=my_custom_super_secure_jwt_secret_token_key_here
   GEMINI_API_KEY=AIzaSyB_your_actual_google_gemini_key
   ```

3. **Install Dependencies & Start Server**:
   ```bash
   # Build & run server
   cd server
   npm install
   npm run dev
   
   # Build & run client (in a separate terminal)
   cd ../client
   npm install
   npm run dev
   ```

---

## 🎓 Viva & Technical Interview Preparation

To make sure this project is an asset for technical interviews, here are some typical technical questions and detailed study guides based on the code base:

### Q1: Why use WebSockets over traditional Polling?
> **Answer**: Polling forces clients to make HTTP requests at set intervals (e.g., every 3 seconds), which loads headers onto server routes and creates a high volume of requests. WebSockets start with an standard HTTP upgrade handshake, which is then replaced by low-overhead, persistent bidirectional TCP frames. This allows the server to send data to clients instantly without waiting for a request, reducing server overhead.

### Q2: How does the typing indicator system avoid performance issues?
> **Answer**: If every keystroke triggered a WebSocket packet, the system would create excessive network traffic. To prevent this, the client uses a local typing status tracker that debounces changes. It emits a `typing:true` socket event on the first keystroke, and then waits for the user to pause. If no key is pressed for 3 seconds, a timeout executes to send a `typing:false` event, keeping performance smooth.

### Q3: Why is database password hashing salt important on Node servers?
> **Answer**: Simple hashing (like MD5 or SHA256) outputs the same hash for the same password, which makes it vulnerable to rainbow table dictionary attacks. Our DB helper uses `salt` (`crypto.createHash('sha255').update(password + salt)`) to make sure that even if users have the same password, their hashes will differ. Secure modern systems also use algorithms like `bcrypt` or `argon2`, which include a slow adaptive work factor to delay brute-force calculations.
