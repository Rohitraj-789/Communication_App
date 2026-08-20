# ConnectPulse - Real-Time Video Conferencing & Collaboration App 🚀

**ConnectPulse** is a feature-packed, high-performance, real-time communication platform built using **WebRTC**, **Socket.io**, **Node.js/Express**, and **SQLite**. It offers end-to-end encrypted multi-user video calling, collaborative whiteboard drawing, drag-and-drop file sharing, instant messaging, and secure user authentication.

---

## 🌟 Core Features

### 1. 🎥 Multi-User Video Conferencing & Media Streaming
- **WebRTC Mesh Topology**: Peer-to-peer audio and HD video streaming directly between participants using DTLS-SRTP encryption.
- **Active Speaker Visualizer**: Real-time audio volume meter highlighting active speakers with a glowing aura border.
- **Screen Sharing**: One-click screen display sharing with seamless video track replacement across active peers.
- **Pre-Call Media Check**: Device test suite in the lobby to check camera, microphone level, and toggle background options before joining.
- **Custom Avatar Fallbacks**: Avatar badge displays when a participant disables their camera.

### 2. 🎨 Collaborative Interactive Whiteboard
- **Live Canvas Synchronization**: Multi-user drawing tool powered by HTML5 Canvas and Socket.io signaling.
- **Drawing Tools**: Pen stroke with color swatches, eraser tool, line thickness adjustments.
- **Canvas State Sync**: Late-joining participants receive stroke history automatically.
- **Export**: One-click export to download whiteboard snapshot images (PNG).

### 3. 📁 Encrypted File Sharing
- **Drag-and-Drop Zone**: Upload documents, images, zip files, and code files directly during meetings.
- **Server & Database Record**: Uploaded files stored securely via `multer` and saved with SQLite metadata (`file_size`, `uploaded_by`, `room_code`).
- **Real-Time Notification**: Instant socket alerts to room members with direct download links.

### 4. 💬 Real-Time Instant Messaging & Reactions
- **Ephemeral Room Chat**: Encrypted room messaging with timestamps and sender avatar badges.
- **Unread Notification Badges**: Badges track unread chat and file counts when side panels are collapsed.
- **Floating Emoji Reactions**: Live floating reactions (`👏`, `❤️`, `👍`, `🎉`, `🔥`) animated on-screen.
- **Raise Hand Feature**: Raise hand status toggle for organized Q&A sessions.

### 5. 🛡️ Data Encryption & User Authentication
- **Media Stream Encryption**: Native WebRTC DTLS-SRTP protocol guarantees media is encrypted peer-to-peer.
- **User Authentication**: Secure Sign-Up and Login with SHA-256 password hashing (`bcryptjs`) and signed JSON Web Tokens (JWT).
- **Security Badge & Modal**: Transparent security architecture details for users.

---

## 🏗️ Architecture & Technology Stack

```
[ Frontend: HTML5 / CSS3 Glassmorphism / ES6 JS ]
                      │
        ┌─────────────┴─────────────┐
        ▼                           ▼
[ WebRTC Media Streams ]     [ Socket.io Real-Time ]
  (Peer-to-Peer Mesh)        (Signaling, Chat, Whiteboard)
        │                           │
        └─────────────┬─────────────┘
                      ▼
[ Backend: Express.js HTTP Server ]
                      │
        ┌─────────────┴─────────────┐
        ▼                           ▼
[ SQLite Database ]         [ File Storage ]
(WAL Mode Persistence)     (Multer Directory)
```

- **Frontend**: HTML5, Vanilla CSS3 (Glassmorphism, CSS Variables, Responsive Grid), Vanilla JavaScript ES6 modules, Remix Icons.
- **Backend**: Node.js, Express.js HTTP Server, Socket.io Engine, Multer file middleware.
- **Database**: `better-sqlite3` (SQLite 3 with Write-Ahead Logging for high concurrency).
- **Security**: `bcryptjs` for password hashing, `jsonwebtoken` (JWT) for authentication tokens.

---

## 🛠️ Project Structure

```
Communication_App/
├── package.json               # Node.js dependencies and startup scripts
├── server/
│   ├── index.js               # Main Express + Socket.io server entry point
│   ├── config.js              # Environment & application constants
│   ├── database.js            # SQLite database initialization & tables schema
│   ├── middleware/
│   │   └── auth.js            # JWT verification middleware
│   ├── routes/
│   │   ├── auth.js            # /api/auth/register, /login, /me routes
│   │   └── files.js           # /api/files/upload, /room, /download routes
│   └── socket/
│       └── roomHandler.js     # WebRTC signaling, chat, whiteboard, & user room events
├── public/
│   ├── index.html             # Main SPA single-page HTML application layout
│   ├── css/
│   │   └── style.css          # Glassmorphism dark mode theme and responsive grid
│   ├── js/
│   │   ├── app.js             # Main application coordinator
│   │   ├── auth.js            # Authentication modal & JWT state manager
│   │   ├── webrtc.js          # WebRTC PeerConnection mesh & media streaming
│   │   ├── whiteboard.js      # Collaborative canvas drawing engine
│   │   ├── chat.js            # Socket messaging & unread badge counter
│   │   ├── files.js           # File upload dropzone & download UI
│   │   └── room.js            # Room timer, drawer tabs, & emoji reactions
│   └── assets/
│       └── logo.png           # ConnectPulse application logo
└── uploads/                   # Secure storage for shared room files
```

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js (v16+ recommended, tested on v24.x)
- npm (v8+)

### 2. Installation
Clone or navigate to the project directory and install dependencies:
```bash
npm install
```

### 3. Start Application Server
Run the application server locally:
```bash
npm start
```

Open your browser and navigate to:
```
http://localhost:3000
```

---

## 📡 API Endpoints

### Authentication Routes (`/api/auth`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| **POST** | `/api/auth/register` | Register new user (body: `name`, `email`, `password`) |
| **POST** | `/api/auth/login` | Authenticate user & return JWT token (body: `email`, `password`) |
| **GET** | `/api/auth/me` | Return authenticated user details (Headers: `Authorization: Bearer <token>`) |

### File Routes (`/api/files`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| **POST** | `/api/files/upload` | Upload shared file (Form data: `file`, `roomCode`) |
| **GET** | `/api/files/room/:roomCode` | Retrieve list of files shared in a room |
| **GET** | `/api/files/download/:id` | Download/stream uploaded file by ID |

---

## 🔒 Security Specifications

1. **Media Stream Encryption**: WebRTC uses Mandatory Datagram Transport Layer Security (DTLS) and Secure Real-time Transport Protocol (SRTP).
2. **Authentication Security**: Passwords are salted and hashed using `bcryptjs` (10 rounds). Tokens are signed via secret key with a 7-day expiration window.
3. **Prepared Statements**: All database operations use SQLite prepared statements to prevent SQL injection vulnerabilities.

---

## 📄 License
This project is licensed under the ISC License.
