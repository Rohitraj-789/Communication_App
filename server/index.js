const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');

const config = require('./config');
require('./database'); // Initialize DB

const authRoutes = require('./routes/auth');
const fileRoutes = require('./routes/files');
const setupSocketHandlers = require('./socket/roomHandler');

const app = express();
const server = http.createServer(app);

// Enable CORS
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files
app.use(express.static(path.join(__dirname, '../public')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/files', fileRoutes);

// Socket.io initialization
const io = socketIo(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

setupSocketHandlers(io);

// Catch-all route to serve SPA index.html
app.use((req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Start Server
server.listen(config.PORT, () => {
  console.log(`====================================================`);
  console.log(`  ConnectPulse Real-Time App Running Successfully!   `);
  console.log(`  URL: http://localhost:${config.PORT}              `);
  console.log(`====================================================`);
});
