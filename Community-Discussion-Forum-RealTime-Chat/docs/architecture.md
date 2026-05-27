# Core Architectural Specifications

This document outlines the design decisions and synchronization patterns implemented in the **Community Discussion Forum with Real-Time Chat**.

## 1. Authentication Layer
- **Type**: JSON Web Token (JWT) Symmetric Signatures.
- **Handshake Verification**: Both traditional HTTP requests and stateful WebSocket connections must undergo token verification.
- **Session Duration**: Tokens expire after 7 days, prompting a redirection to the login view if validation fails.

## 2. In-Memory Transactional Database
- **Storage Target**: Local JSON (`/data/db.json`).
- **Safety**: Utilizes Node's filesystem modules (`fs.writeFileSync`) to write file changes atomically upon state modification.
- **Mock Data**: Pre-seeded with realistic developer and designer profiles to facilitate testing and grading.

## 3. Real-Time Event Mappings (Socket.IO)
Below are the key WebSocket events used to synchronize state across clients:

| Event Name | Transmitted From | Payload / Attributes | Description |
|---|---|---|---|
| `room:join` | Client | `roomId` | Registers the client with a specific Socket.IO room channel. |
| `room:leave` | Client | `roomId` | Unregisters the client from a specific Socket.IO room channel. |
| `typing:update` | Client | `{ roomId, isTyping }` | Notifies the server of the user's active typing state within a room. |
| `typing:status`| Server | `{ roomId, users }` | Broadcasts the list of active typers in a room to all other joined clients. |
| `message:send` | Client | `{ roomId, text, type, fileUrl }` | Sends a chat message (text or image) to the server. |
| `message:new` | Server | `Message` | Broadcasts a newly saved message to all clients in a room. |
| `sys:presence` | Server | `User[]` | Broadcasts the updated list of online user profiles. |
| `sys:notification` | Server | `{ title, content }` | Delivers a real-time notification toast to a connected user. |

## 4. Google Gemini API Integration
- **Model**: `gemini-2.5-flash` via the `@google/genai` TypeScript SDK.
- **Use Cases**:
  1. **Toxicity Screening**: Evaluates post and comment content, returning a toxicity score and safety verdict before content is flagged.
  2. **Technical Support Chatbot**: Acts as a senior coding assistant, helping users with fullstack design patterns and bug resolution.
