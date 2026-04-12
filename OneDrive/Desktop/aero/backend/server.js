const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const { router, setIo } = require('./routes/api');

const app = express();
const server = http.createServer(app);

// ─── Socket.IO ────────────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: { origin: 'http://localhost:5173', methods: ['GET', 'POST'] },
});

setIo(io);

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());
app.use('/api', router);

app.get('/', (req, res) => res.json({ status: '🚁 AeroRelief API v2 — AI-Powered Disaster Response' }));

// ─── Socket Events ────────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);
  socket.on('disconnect', () => console.log(`❌ Client disconnected: ${socket.id}`));
});

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`\n🌐 AeroRelief v2 Backend → http://localhost:${PORT}`);
  console.log(`🤖 Smart Assignment Engine: ONLINE`);
  console.log(`📡 Socket.IO Real-time Feed: READY\n`);
});
