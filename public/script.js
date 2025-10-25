let currentPatient = null;
let selectedDoctor = null;

const socket = io();
console.log('🔌 Socket.io connected');

socket.on('message', (data) => {
  console.log('📨 Live message received:', data);
  const chatMessages = document.getElementById('chatMessages');
  if (chatMessages && selectedDoctor) {
    const now = new Date(data.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    let messageHtml = '';
    if (data.sender === 'doctor') {
      messageHtml = `
        <div class="d-flex justify-content-start mb-3">
          <div class="bg-success text-white p-3 rounded-pill shadow-sm" style="max-width: 80%;">
            <strong>${data.doctorName || 'Doctor'}: </strong>${data.message}
            <small class="d-block mt-1">${now}</small>
          </div>
        </div>
      `;
    } else {
      messageHtml = `
        <div class="d-flex justify-content-end mb-3">
          <div class="bg-primary text-white p-3 rounded-pill shadow-sm" style="max-width: 80%;">
            <strong>You (${currentPatient}): </strong>${data.message}
            <small class="d-block mt-1">${now}</small>
          </div>
        </div>
      `;
    }
    chatMessages.innerHTML += messageHtml;
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }
});

socket.on('error', (data) => {
  console.error('Socket error:', data);
  alert(data.message || 'Chat error');
});

// Login (unchanged)
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value.trim();
        const messageEl = document.getElementById('message');
        try {
            const response = await fetch('/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await response.json();
            if (data.success) {
                currentPatient = data.patient;
                messageEl.innerHTML = `<div class="alert alert-success">Login successful, ${currentPatient}! Redirecting...</div>`;
                setTimeout(() => window.location.href = 'dashboard.html', 1500);
            } else {
                messageEl.innerHTML = `<div class="alert alert-danger">${data.message}</div>`;
            }
        } catch (error) {
            console.error('Login error:', error);
            messageEl.innerHTML = `<div class="alert alert-danger">Server error.</div>`;
        }
    });
}

// Verify Doctor (unchanged)
async function verifyDoctor() {
    const queryInput = document.getElementById('doctorQuery');
    const resultsEl = document.getElementById('doctorResults');
    const query = queryInput ? queryInput.value.trim() : '';
    if (!query) {
        alert('Please type a doctor name (e.g., "Alice") or ID (e.g., "1")');
        return;
    }
    if (resultsEl) resultsEl.innerHTML = '<div class="text-center p-3"><div class="spinner-border text-primary me-2"></div>Searching...</div>';
    try {
        const response = await fetch(`/verify-doctor/${encodeURIComponent(query)}`);
        if (!response.ok) throw new Error(`Status ${response.status}`);
        const doctors = await response.json();
        if (resultsEl) {
            if (doctors && doctors.length > 0) {
                resultsEl.innerHTML = doctors.map(d => `
                    <div class="card p-3 mb-3 border-start border-success border-4 bg-light">
                        <h6 class="mb-2">${d.name} - ${d.specialty}</h6>
                        <p class="mb-1"><span class="text-success">Verified: ✅</span> | Rating: ⭐ ${d.rating}/5 | Email: ${d.email}</p>
                        <button onclick="selectDoctor(${d.id})" class="btn btn-sm btn-success">Start Chat</button>
                    </div>
                `).join('');
            } else {
                resultsEl.innerHTML = `<div class="alert alert-warning">No verified doctors for "${query}". Try "Alice" or "1".</div>`;
            }
        }
    } catch (error) {
        console.error('Search error:', error);
        if (resultsEl) resultsEl.innerHTML = `<div class="alert alert-danger">Search failed: ${error.message}</div>`;
    }
}

// Select Doctor (unchanged)
function selectDoctor(id) {
    selectedDoctor = id;
    const chatSection = document.getElementById('chatSection');
    const chatMessages = document.getElementById('chatMessages');
    if (chatSection) chatSection.style.display = 'block';
    if (chatMessages) {
        chatMessages.innerHTML = '<p class="text-muted text-center p-3">Live chat ready! The doctor will respond automatically.</p>';
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    const room = `chat_${id}`;
    socket.emit('joinRoom', room);
    console.log(`🗣️ Joined live room: ${room}`);
}

// Send Message (unchanged - triggers server auto-reply)
async function sendMessage() {
    const messageInput = document.getElementById('chatMessage');
    const chatMessages = document.getElementById('chatMessages');
    const message = messageInput ? messageInput.value.trim() : '';
    if (!message || !selectedDoctor) {
        alert('Select a doctor and type a message');
        return;
    }
    // Your message appears instantly (via server broadcast)
    messageInput.value = '';
    socket.emit('chatMessage', {
        doctorId: selectedDoctor,
        message: message,
        patientName: currentPatient
    });
    console.log('📤 Sent message:', message);
}

// Logout (unchanged)
function logout() {
    currentPatient = null;
    selectedDoctor = null;
    socket.disconnect();
    window.location.href = 'index.html';
}

// Enter key (unchanged)
window.addEventListener('load', () => {
    const queryInput = document.getElementById('doctorQuery');
    const messageInput = document.getElementById('chatMessage');
    if (queryInput) {
        queryInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') verifyDoctor(); });
        queryInput.focus();
    }
    if (messageInput) {
        messageInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendMessage(); });
    }
});