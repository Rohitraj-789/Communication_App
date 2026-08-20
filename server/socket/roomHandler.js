const db = require('../database');

// Keep in-memory state for whiteboard sync & active participants
const roomWhiteboards = new Map(); // roomCode -> Array of draw paths/actions
const roomParticipants = new Map(); // roomCode -> Map(socketId -> userData)

module.exports = function setupSocketHandlers(io) {
  io.on('connection', (socket) => {
    console.log(`[Socket] New connection: ${socket.id}`);

    let currentRoom = null;
    let currentUser = null;

    // Join Room Event
    socket.on('join-room', ({ roomCode, user }) => {
      currentRoom = roomCode;
      currentUser = {
        socketId: socket.id,
        id: user?.id || socket.id,
        name: user?.name || `Guest_${socket.id.substring(0, 4)}`,
        avatar_color: user?.avatar_color || '#6366f1',
        isAudioMuted: false,
        isVideoOff: false,
        isScreenSharing: false,
        isHandRaised: false
      };

      socket.join(roomCode);

      // Track participants
      if (!roomParticipants.has(roomCode)) {
        roomParticipants.set(roomCode, new Map());
      }
      const participants = roomParticipants.get(roomCode);
      participants.set(socket.id, currentUser);

      // Notify existing users in the room
      socket.to(roomCode).emit('user-joined', {
        socketId: socket.id,
        user: currentUser
      });

      // Send existing participants list to new user
      const existingParticipants = Array.from(participants.values()).filter(p => p.socketId !== socket.id);
      socket.emit('room-users', {
        users: existingParticipants,
        whiteboardHistory: roomWhiteboards.get(roomCode) || []
      });

      // Send room chat history from DB
      try {
        const history = db.prepare(
          'SELECT id, sender_name, message, created_at FROM messages WHERE room_code = ? ORDER BY id ASC LIMIT 100'
        ).all(roomCode);
        socket.emit('chat-history', history);
      } catch (err) {
        console.error('Error loading chat history:', err);
      }

      console.log(`[Socket] User ${currentUser.name} (${socket.id}) joined room ${roomCode}`);
    });

    // WebRTC Signaling: Offer
    socket.on('signal-offer', ({ targetSocketId, offer }) => {
      io.to(targetSocketId).emit('signal-offer', {
        senderSocketId: socket.id,
        offer,
        user: currentUser
      });
    });

    // WebRTC Signaling: Answer
    socket.on('signal-answer', ({ targetSocketId, answer }) => {
      io.to(targetSocketId).emit('signal-answer', {
        senderSocketId: socket.id,
        answer
      });
    });

    // WebRTC Signaling: ICE Candidate
    socket.on('signal-ice-candidate', ({ targetSocketId, candidate }) => {
      io.to(targetSocketId).emit('signal-ice-candidate', {
        senderSocketId: socket.id,
        candidate
      });
    });

    // User Media State Update (Audio Mute, Video Toggle, Screen Share, Hand Raise)
    socket.on('update-media-state', (mediaState) => {
      if (!currentRoom || !currentUser) return;

      Object.assign(currentUser, mediaState);
      const participants = roomParticipants.get(currentRoom);
      if (participants) {
        participants.set(socket.id, currentUser);
      }

      socket.to(currentRoom).emit('user-media-state-changed', {
        socketId: socket.id,
        mediaState: currentUser
      });
    });

    // Reaction Emojis
    socket.on('send-reaction', ({ emoji }) => {
      if (!currentRoom || !currentUser) return;
      io.to(currentRoom).emit('user-reaction', {
        socketId: socket.id,
        userName: currentUser.name,
        emoji
      });
    });

    // Chat Message
    socket.on('send-chat-message', ({ message }) => {
      if (!currentRoom || !currentUser || !message || !message.trim()) return;

      const trimmedMsg = message.trim();
      const timestamp = new Date().toISOString();

      try {
        db.prepare(
          'INSERT INTO messages (room_code, user_id, sender_name, message) VALUES (?, ?, ?, ?)'
        ).run(currentRoom, currentUser.id, currentUser.name, trimmedMsg);
      } catch (err) {
        console.error('Error saving chat message:', err);
      }

      io.to(currentRoom).emit('chat-message', {
        senderSocketId: socket.id,
        senderName: currentUser.name,
        avatarColor: currentUser.avatar_color,
        message: trimmedMsg,
        created_at: timestamp
      });
    });

    // Collaborative Whiteboard: Draw Action
    socket.on('whiteboard-draw', (drawData) => {
      if (!currentRoom) return;

      if (!roomWhiteboards.has(currentRoom)) {
        roomWhiteboards.set(currentRoom, []);
      }
      const history = roomWhiteboards.get(currentRoom);
      history.push(drawData);

      // Limit history buffer to 2000 strokes
      if (history.length > 2000) history.shift();

      socket.to(currentRoom).emit('whiteboard-draw', drawData);
    });

    // Collaborative Whiteboard: Clear Canvas
    socket.on('whiteboard-clear', () => {
      if (!currentRoom) return;
      roomWhiteboards.set(currentRoom, []);
      io.to(currentRoom).emit('whiteboard-clear');
    });

    // File Shared Notification
    socket.on('file-shared-notification', (fileData) => {
      if (!currentRoom) return;
      io.to(currentRoom).emit('file-shared-notification', fileData);
    });

    // Handle Disconnect
    socket.on('disconnect', () => {
      if (currentRoom && roomParticipants.has(currentRoom)) {
        const participants = roomParticipants.get(currentRoom);
        participants.delete(socket.id);

        if (participants.size === 0) {
          roomParticipants.delete(currentRoom);
          roomWhiteboards.delete(currentRoom);
        } else {
          socket.to(currentRoom).emit('user-left', {
            socketId: socket.id,
            userName: currentUser?.name || 'A user'
          });
        }
      }
      console.log(`[Socket] Disconnected: ${socket.id}`);
    });
  });
};
