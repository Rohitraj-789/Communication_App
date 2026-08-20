# ConnectPulse - Real-Time Video Conferencing & Collaboration App 🚀

![Node.js](https://img.shields.io/badge/Node.js-v24.x-green.svg)
![Express](https://img.shields.io/badge/Express-v4.21.2-blue.svg)
![Socket.io](https://img.shields.io/badge/Socket.io-v4.8.1-black.svg)
![WebRTC](https://img.shields.io/badge/WebRTC-DTLS--SRTP-orange.svg)
![Database](https://img.shields.io/badge/SQLite-WAL--Mode-lightblue.svg)
![Security](https://img.shields.io/badge/Security-JWT%20%2B%20Bcrypt-red.svg)
![License](https://img.shields.io/badge/License-ISC-brightgreen.svg)

**ConnectPulse** is an end-to-end encrypted, full-stack real-time collaboration application combining HD multi-user WebRTC video conferencing, collaborative interactive whiteboard drawing, drag-and-drop file sharing, instant messaging, live emoji reactions, and JWT user authentication.

---

## 🌟 Core Features

### 1. 🎥 Multi-User Video Conferencing & Media Streaming
- **WebRTC Mesh Topology**: Peer-to-peer HD video & crystal-clear audio media streams using DTLS-SRTP encryption.
- **Active Speaker Visualizer**: Real-time audio volume analyzer highlighting speaking participants with glowing neon aura borders.
- **Screen Sharing**: One-click screen display sharing with video track swapping across active room peers.
- **Pre-Call Media Check**: Device test suite in the lobby to inspect camera, microphone levels, and preview video prior to joining call.
- **Avatar Fallback System**: Displays colored initial avatar badges when a participant turns off their camera.

### 2. 🎨 Collaborative Interactive Whiteboard
- **Live Canvas Synchronization**: Multi-user drawing board powered by HTML5 Canvas and real-time Socket.io events.
- **Tool Palette**: Pen tool, eraser, preset color swatches (`#000000`, `#6366f1`, `#ec4899`, `#10b981`, `#f59e0b`), stroke size controls.
- **Late-Joiner History Buffer**: In-memory stroke buffer automatically syncs canvas state to new participants when joining.
- **Snapshot Export**: One-click download button to save whiteboard artwork as PNG files.

### 3. 📁 Encrypted File Sharing
- **Drag-and-Drop Dropzone**: Upload images, documents, archives, and code files directly during meetings.
- **Server Storage & Metadata Record**: Uploads handled via `multer` and indexed in SQLite (`file_size`, `file_type`, `uploaded_by`, `room_code`).
- **Instant Socket Notifications**: Real-time alert notifications broadcasted to room members with instant direct download links.

### 4. 💬 Real-Time Instant Messaging & Live Reactions
- **Ephemeral Room Chat**: Encrypted room messaging with timestamps and initial avatar badges.
- **Unread Counter Badges**: Badges track unread chat and file counts when side panels are collapsed.
- **Floating Emoji Reactions**: Live floating reaction bubbles (`👏`, `❤️`, `👍`, `🎉`, `🔥`) animated on screen.
- **Raise Hand Feature**: Raise hand status toggle for organized Q&A sessions.

### 5. 🛡️ Security & Authentication
- **Peer-to-Peer Encryption**: Native WebRTC DTLS-SRTP protocols guarantee media stream confidentiality.
- **User Authentication**: User registration and login using SHA-256 password hashing (`bcryptjs`) and signed JSON Web Tokens (`jsonwebtoken`).
- **Security Modal**: Interactive security architecture breakdown detailing HTTPS/WSS transport and session data ephemerality.

---

## 🏗️ System Architecture

```
                                ┌───────────────────────────────────────────────┐
                                │             Browser Client (SPA)              │
                                │   HTML5 / Glassmorphic CSS3 / ES6 JS Modules   │
                                └──────┬────────────────────────────────┬───────┘
                                       │                                │
                       WebRTC Peer-to-Peer Media                Socket.io WSS & REST API
                       (DTLS-SRTP Encrypted Audio/Video)         (Signaling, Chat, Whiteboard)
                                       │                                │
                                       ▼                                ▼
                                ┌──────────────┐         ┌──────────────────────────────┐
                                │ Remote Peers │         │  Node.js / Express Server    │
                                └──────────────┘         └──────────────┬───────────────┘
                                                                        │
                                                        ┌───────────────┴───────────────┐
                                                        ▼                               ▼
                                             ┌─────────────────────┐         ┌─────────────────────┐
                                             │  SQLite Database    │         │ Multer File Storage │
                                             │  (WAL Mode Tables)  │         │  (Uploads Directory)│
                                             └─────────────────────┘         └─────────────────────┘
```

---

## 📁 Complete File Architecture & Component Directory

```
Communication_App/
├── package.json                 # Project manifest, scripts (npm start), and dependencies
├── package-lock.json            # Locked dependency tree
├── README.md                    # Comprehensive documentation and project guide
├── start_localhost.bat          # Double-clickable Windows Batch launcher for localhost:5000
├── start_localhost.ps1          # PowerShell script launcher for localhost:5000
├── .gitignore                   # Excludes node_modules, database files, and uploaded assets
├── connect_pulse.db             # SQLite database file (auto-created on server start)
│
├── server/                      # BACKEND SOURCE CODE
│   ├── index.js                 # Express app setup, Socket.io initialization, static fallback
│   ├── config.js                # Port (5000), JWT secret, and upload directory settings
│   ├── database.js              # SQLite WAL initialization and table creation queries
│   ├── middleware/
│   │   └── auth.js              # JWT authentication verification middleware
│   ├── routes/
│   │   ├── auth.js              # User authentication API (/register, /login, /me)
│   │   └── files.js             # File upload and download API (/upload, /room, /download)
│   └── socket/
│       └── roomHandler.js       # Real-time WebRTC signaling, chat, whiteboard, and reactions
│
├── public/                      # FRONTEND SOURCE CODE (SPA)
│   ├── index.html               # Main Single Page Application structure and modal containers
│   ├── assets/
│   │   └── logo.png             # Application brand logo
│   ├── css/
│   │   └── style.css            # Dark mode Glassmorphism design system & micro-animations
│   └── js/
│       ├── app.js               # Main frontend coordinator and view switcher
│       ├── auth.js              # User profile state and authentication modal handling
│       ├── webrtc.js            # WebRTC PeerConnection mesh topology & media stream controls
│       ├── whiteboard.js        # HTML5 Canvas drawing engine and Socket sync
│       ├── chat.js              # Instant messaging, history rendering, and unread badges
│       ├── files.js             # Drag-and-drop file upload zone and list manager
│       └── room.js              # Call timer, drawer navigation, emoji reactions & hand raise
│
└── uploads/                     # SECURE SHARED FILE STORAGE
    └── .gitkeep                 # Git placeholder file for uploads directory
```

### 📄 Detailed File Descriptions

#### Backend Layer (`server/`)
- `server/index.js`: Initializes Express, attaches Socket.io HTTP server, mounts CORS, registers `/api/auth` and `/api/files` routes, serves static assets from `public/`, and handles SPA catch-all routing.
- `server/config.js`: Central configuration file managing `PORT` (default `5000`), `JWT_SECRET`, database file path, and upload directories.
- `server/database.js`: Connects SQLite via `better-sqlite3`, enables WAL mode, and auto-executes DDL statements for `users`, `meetings`, `messages`, and `files` tables.
- `server/middleware/auth.js`: Verifies `Bearer` JWT tokens in incoming HTTP request headers.
- `server/routes/auth.js`: Handles user registration with `bcryptjs` password hashing (10 salt rounds), login authentication, and user profile retrieval (`/api/auth/me`).
- `server/routes/files.js`: Uses `multer` disk storage to handle file uploads up to 50MB, indexes metadata into SQLite, and provides file streaming download routes.
- `server/socket/roomHandler.js`: Handles Socket.io events for room join/leave tracking, WebRTC signaling (`signal-offer`, `signal-answer`, `signal-ice-candidate`), chat message broadcasting, canvas stroke buffers, and floating reactions.

#### Frontend Layer (`public/`)
- `public/index.html`: Contains SPA layout views (Lobby View, Device Preview, Active Meeting Room View, Side Drawer Tabs, Auth Modal, Security Modal).
- `public/css/style.css`: Modern Dark Mode CSS styling using CSS variables (`--primary: #6366f1`, `--bg-dark: #07090e`), glassmorphic panels (`backdrop-filter: blur(16px)`), responsive video tiles, and keyframe animations.
- `public/js/app.js`: Connects Socket.io client, handles lobby room code generation, URL query param parsing (`?room=XXXXXX`), device pre-check, and call lifecycle.
- `public/js/auth.js`: Manages client-side JWT token storage (`localStorage`), modal form submission, and user avatar pill rendering in the header.
- `public/js/webrtc.js`: Manages local stream acquisition (`getUserMedia`), device toggles (camera/microphone), display media screen sharing (`getDisplayMedia`), multi-user mesh `RTCPeerConnection` instances, and AudioContext volume analysis.
- `public/js/whiteboard.js`: Controls canvas drawing strokes, tool selection (Pen vs. Eraser), color swatches, clear actions, stroke history sync, and PNG image export.
- `public/js/chat.js`: Handles chat form submission, message bubble rendering, timestamp formatting, auto-scrolling, and unread notification badge counters.
- `public/js/files.js`: Implements drag-and-drop dropzone listeners, AJAX file upload execution, list item rendering, and live file broadcast updates.
- `public/js/room.js`: Manages call duration timer (`00:00:00`), side drawer tab switching (`Chat`, `Board`, `Files`, `Users`), room code copy-to-clipboard, and floating reaction bubble animations.

---

## 🗄️ Database Schema

```sql
-- Users Table
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  avatar_color TEXT NOT NULL DEFAULT '#6366f1',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Meetings / Rooms Table
CREATE TABLE meetings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  host_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(host_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Chat Messages Table
CREATE TABLE messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_code TEXT NOT NULL,
  user_id INTEGER,
  sender_name TEXT NOT NULL,
  message TEXT NOT NULL,
  is_encrypted INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Shared Files Table
CREATE TABLE files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_code TEXT NOT NULL,
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  file_type TEXT NOT NULL,
  uploaded_by TEXT NOT NULL,
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

## 🔄 Socket.io Real-Time Event Protocol

| Event Name | Direction | Payload | Purpose |
| :--- | :--- | :--- | :--- |
| `join-room` | Client ➔ Server | `{ roomCode, user }` | Join room and trigger peer discovery |
| `user-joined` | Server ➔ Client | `{ socketId, user }` | Notify existing peers of new connection |
| `room-users` | Server ➔ Client | `{ users, whiteboardHistory }` | Send active user list & whiteboard state to new user |
| `signal-offer` | Client ⇄ Server ⇄ Client | `{ targetSocketId, offer, user }` | WebRTC SDP offer exchange |
| `signal-answer` | Client ⇄ Server ⇄ Client | `{ targetSocketId, answer }` | WebRTC SDP answer exchange |
| `signal-ice-candidate` | Client ⇄ Server ⇄ Client | `{ targetSocketId, candidate }` | WebRTC ICE candidate exchange |
| `update-media-state` | Client ➔ Server ➔ Client | `{ isAudioMuted, isVideoOff, isScreenSharing, isHandRaised }` | Broadcast media control status |
| `send-chat-message` | Client ➔ Server | `{ message }` | Send instant chat message |
| `chat-message` | Server ➔ Client | `{ senderSocketId, senderName, avatarColor, message, created_at }` | Broadcast chat message to room |
| `whiteboard-draw` | Client ⇄ Server ⇄ Client | `{ fromX, fromY, toX, toY, color, size }` | Broadcast whiteboard stroke coordinates |
| `whiteboard-clear` | Client ⇄ Server ⇄ Client | - | Clear room whiteboard canvas |
| `file-shared-notification` | Client ⇄ Server ⇄ Client | `{ fileRecord }` | Notify room members of newly shared file |
| `send-reaction` | Client ➔ Server ➔ Client | `{ emoji }` | Broadcast floating reaction emoji |

---

## ⚡ Quick Start & Deployment

### 1. Prerequisites
- Node.js (v16.0+ required, tested on Node v24.13.1)
- npm (v8.0+)

### 2. Installation
```bash
# Navigate to project directory
cd Communication_App

# Install npm dependencies
npm install
```

### 3. Running the App
```bash
# Start server on default port 5000
npm start
```
Access the application in your browser at: **`http://localhost:5000`**

### 4. One-Click Windows Launchers
Double-click **`start_localhost.bat`** or run **`start_localhost.ps1`** to automatically start the Node server and open your default browser.

---

## 📡 REST API Documentation

### Authentication Endpoints (`/api/auth`)

#### 1. Register User
- **POST** `/api/auth/register`
- **Body**:
  ```json
  {
    "name": "Alex Morgan",
    "email": "alex@example.com",
    "password": "password123"
  }
  ```
- **Response (201 Created)**:
  ```json
  {
    "message": "Account created successfully",
    "token": "eyJhbGciOiJIUzI1...",
    "user": { "id": 1, "name": "Alex Morgan", "email": "alex@example.com", "avatar_color": "#6366f1" }
  }
  ```

#### 2. Login User
- **POST** `/api/auth/login`
- **Body**:
  ```json
  {
    "email": "alex@example.com",
    "password": "password123"
  }
  ```

#### 3. Get User Profile
- **GET** `/api/auth/me`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`

### File Management Endpoints (`/api/files`)

#### 1. Upload File
- **POST** `/api/files/upload`
- **Form Data**: `file` (File binary), `roomCode` (String)

#### 2. Get Room Shared Files
- **GET** `/api/files/room/:roomCode`

#### 3. Download Shared File
- **GET** `/api/files/download/:id`

---

## 📄 License
This project is licensed under the **ISC License**. Developed as part of TASK 4 Real-Time Communication App.
