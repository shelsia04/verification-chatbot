// ---------------------------
// Imports
// ---------------------------
const express = require('express');
const http = require('http');
const socketio = require('socket.io');
const path = require('path');
const fs = require('fs');
const bodyParser = require('body-parser');
const cors = require('cors');

// ---------------------------
// Initialize App
// ---------------------------
const app = express();
const server = http.createServer(app);
const io = socketio(server);

// ---------------------------
// Middleware
// ---------------------------
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public'))); // Serve frontend files

// ---------------------------
// Demo Patients
// ---------------------------
const patients = [
  { username: 'mathusha', password: '1234' },
  { username: 'shelsia', password: '5678' },
  { username: 'veena', password: '9012' }
];

// ---------------------------
// Load Doctors
// ---------------------------
let doctors = [];
try {
const data = fs.readFileSync(path.join(__dirname, 'data', 'doctors.json'));
  doctors = JSON.parse(data);
} catch (err) {
  console.error('Error loading doctors.json:', err);
}

// ---------------------------
// API Routes
// ---------------------------

// Login
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const patient = patients.find(p => p.username === username && p.password === password);
  if (patient) {
    res.json({ success: true, patient: username });
  } else {
    res.json({ success: false, message: 'Invalid username or password' });
  }
});

// Verify Doctor
app.get('/verify-doctor/:query', (req, res) => {
  const query = req.params.query.toLowerCase();
  const filtered = doctors.filter(d =>
    (d.name.toLowerCase().includes(query) || String(d.id) === query) && d.verified
  );
  res.json(filtered);
});

// ---------------------------
// Socket.io Chat
// ---------------------------
io.on('connection', (socket) => {
  console.log('🟢 New client connected');

  // Join chat room
  socket.on('joinRoom', (room) => {
    socket.join(room);
    console.log(`🗣️ Client joined room: ${room}`);
  });

  // Handle chat messages
  socket.on('chatMessage', (data) => {
    const room = `chat_${data.doctorId}`;

    // Emit patient message
    io.to(room).emit('message', {
      message: data.message,
      sender: 'patient',
      patientName: data.patientName,
      timestamp: new Date()
    });

    // Simulate doctor auto-reply
    setTimeout(() => {
      let reply = 'Hello! How can I help you today?';
      const text = data.message.toLowerCase();
      if (text.includes('fever')) reply = 'Drink plenty of fluids and rest. Monitor your temperature.';
      else if (text.includes('headache')) reply = 'Take a break and stay hydrated. If severe, consult a doctor.';
      else if (text.includes('hello')) reply = 'Hello! I am your doctor-bot. How are you feeling today?';

      io.to(room).emit('message', {
        message: reply,
        sender: 'doctor',
        doctorName: doctors.find(d => d.id === data.doctorId)?.name || 'Doctor',
        timestamp: new Date()
      });
    }, 1000); // 1 second delay
  });

  // Disconnect
  socket.on('disconnect', () => console.log('🔴 Client disconnected'));
});

// ---------------------------
// Catch-all route to serve index.html
// ---------------------------
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/index.html'));
});

// ---------------------------
// Start Server
// ---------------------------
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
