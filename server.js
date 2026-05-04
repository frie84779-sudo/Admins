const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ডাটাবেস ফাইল (JSON)
const DB_FILE = path.join(__dirname, 'data', 'database.json');

// ডাটাবেস ইনিশিয়ালাইজ
function initDB() {
    if (!fs.existsSync(path.join(__dirname, 'data'))) {
        fs.mkdirSync(path.join(__dirname, 'data'));
    }
    if (!fs.existsSync(DB_FILE)) {
        const initialData = {
            users: [],
            videoUrls: [
                "https://www.youtube.com/embed/dQw4w9WgXcQ",
                "https://www.youtube.com/embed/jNQXAC9IVRw",
                "https://www.youtube.com/embed/tgbNymZ7vqY"
            ],
            messages: [],
            pendingWithdrawals: []
        };
        fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
    }
}

// ডাটা রিড
function readData() {
    const data = fs.readFileSync(DB_FILE);
    return JSON.parse(data);
}

// ডাটা রাইট
function writeData(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

initDB();

// HTML পেজ (সম্পূর্ণ অ্যাডমিন প্যানেল)
app.get('/', (req, res) => {
    res.send(`
<!DOCTYPE html>
<html lang="bn">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>অ্যাডমিন প্যানেল - ভিডিও আয় সাইট</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
        }

        .container {
            max-width: 1400px;
            margin: 0 auto;
        }

        /* হেডার */
        .header {
            background: white;
            border-radius: 15px;
            padding: 20px;
            margin-bottom: 20px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
        }

        .header h1 {
            color: #667eea;
            font-size: 28px;
            margin-bottom: 5px;
        }

        .header p {
            color: #666;
            font-size: 14px;
        }

        /* স্ট্যাটস কার্ড */
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }

        .stat-card {
            background: white;
            border-radius: 15px;
            padding: 20px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            transition: transform 0.3s;
        }

        .stat-card:hover {
            transform: translateY(-5px);
        }

        .stat-card h3 {
            color: #666;
            font-size: 14px;
            margin-bottom: 10px;
        }

        .stat-card .number {
            font-size: 32px;
            font-weight: bold;
            color: #667eea;
        }

        /* টেবিল এবং কার্ড */
        .section {
            background: white;
            border-radius: 15px;
            padding: 20px;
            margin-bottom: 20px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
        }

        .section-title {
            font-size: 20px;
            font-weight: bold;
            margin-bottom: 20px;
            color: #333;
            border-left: 4px solid #667eea;
            padding-left: 15px;
        }

        /* ইউজার টেবিল */
        .users-table {
            overflow-x: auto;
        }

        table {
            width: 100%;
            border-collapse: collapse;
        }

        th, td {
            padding: 12px;
            text-align: left;
            border-bottom: 1px solid #eee;
        }

        th {
            background: #f5f5f5;
            color: #666;
            font-weight: 600;
        }

        tr:hover {
            background: #f9f9f9;
        }

        /* বাটন */
        .btn {
            padding: 8px 16px;
            border: none;
            border-radius: 8px;
            cursor: pointer;
            font-size: 14px;
            transition: all 0.3s;
        }

        .btn-primary {
            background: #667eea;
            color: white;
        }

        .btn-primary:hover {
            background: #5a67d8;
            transform: translateY(-2px);
        }

        .btn-danger {
            background: #e53e3e;
            color: white;
        }

        .btn-danger:hover {
            background: #c53030;
        }

        .btn-success {
            background: #48bb78;
            color: white;
        }

        .btn-warning {
            background: #ed8936;
            color: white;
        }

        /* ভিডিও লিস্ট */
        .video-list {
            display: flex;
            flex-direction: column;
            gap: 10px;
        }

        .video-item {
            display: flex;
            gap: 10px;
            align-items: center;
        }

        .video-item input {
            flex: 1;
            padding: 10px;
            border: 1px solid #ddd;
            border-radius: 8px;
            font-size: 14px;
        }

        /* মেসেজ বক্স */
        .message-box {
            display: flex;
            gap: 10px;
            margin-bottom: 20px;
        }

        .message-box select, .message-box textarea {
            padding: 10px;
            border: 1px solid #ddd;
            border-radius: 8px;
        }

        .message-box select {
            width: 200px;
        }

        .message-box textarea {
            flex: 1;
            resize: vertical;
        }

        /* মডাল */
        .modal {
            display: none;
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            justify-content: center;
            align-items: center;
            z-index: 1000;
        }

        .modal-content {
            background: white;
            padding: 30px;
            border-radius: 15px;
            max-width: 500px;
            width: 90%;
        }

        .modal-content input {
            width: 100%;
            padding: 10px;
            margin: 10px 0;
            border: 1px solid #ddd;
            border-radius: 8px;
        }

        /* অ্যালার্ট */
        .alert {
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 10px;
            color: white;
            animation: slideIn 0.3s ease-out;
            z-index: 2000;
        }

        .alert-success { background: #48bb78; }
        .alert-error { background: #e53e3e; }
        .alert-info { background: #4299e1; }

        @keyframes slideIn {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }

        @media (max-width: 768px) {
            .stats-grid {
                grid-template-columns: 1fr;
            }
            th, td {
                font-size: 12px;
                padding: 8px;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🎥 অ্যাডমিন প্যানেল</h1>
            <p>ভিডিও আয় সাইট পরিচালনা করুন</p>
        </div>

        <div class="stats-grid">
            <div class="stat-card">
                <h3>মোট ইউজার</h3>
                <div class="number" id="totalUsers">0</div>
            </div>
            <div class="stat-card">
                <h3>মোট পয়েন্ট বিতরণ</h3>
                <div class="number" id="totalPoints">0</div>
            </div>
            <div class="stat-card">
                <h3>পেন্ডিং উইথড্র</h3>
                <div class="number" id="pendingWithdrawals">0</div>
            </div>
            <div class="stat-card">
                <h3>অ্যাক্টিভ ইউজার</h3>
                <div class="number" id="activeUsers">0</div>
            </div>
        </div>

        <div class="section">
            <div class="section-title">📹 ভিডিও URL পরিবর্তন করুন</div>
            <div class="video-list" id="videoList"></div>
            <button class="btn btn-primary" onclick="updateVideos()" style="margin-top: 15px;">ভিডিও আপডেট করুন</button>
        </div>

        <div class="section">
            <div class="section-title">💬 ইউজারকে মেসেজ পাঠান</div>
            <div class="message-box">
                <select id="messageUserSelect">
                    <option value="all">সব ইউজার</option>
                </select>
                <textarea id="messageText" placeholder="আপনার মেসেজ লিখুন..." rows="3"></textarea>
                <button class="btn btn-primary" onclick="sendMessage()">পাঠান</button>
            </div>
            <div id="messageHistory"></div>
        </div>

        <div class="section">
            <div class="section-title">👥 সকল ইউজার লিস্ট</div>
            <div class="users-table">
                <table id="usersTable">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>ইউজারনেম</th>
                            <th>পয়েন্ট</th>
                            <th>ভিউড ভিডিও</th>
                            <th>লাস্ট অ্যাক্টিভ</th>
                            <th>অ্যাকশন</th>
                        </tr>
                    </thead>
                    <tbody id="usersTableBody"></tbody>
                </table>
            </div>
        </div>
    </div>

    <!-- পয়েন্ট এডিট মডাল -->
    <div id="editPointsModal" class="modal">
        <div class="modal-content">
            <h3>পয়েন্ট এডিট করুন</h3>
            <input type="number" id="editPointsValue" placeholder="পয়েন্ট সংখ্যা">
            <button class="btn btn-primary" onclick="savePoints()">সংরক্ষণ করুন</button>
            <button class="btn btn-danger" onclick="closeModal()">বাতিল</button>
        </div>
    </div>

    <script>
        let currentUserId = null;
        let videoUrls = [];

        // অ্যালার্ট দেখানোর ফাংশন
        function showAlert(message, type = 'success') {
            const alert = document.createElement('div');
            alert.className = \`alert alert-\${type}\`;
            alert.textContent = message;
            document.body.appendChild(alert);
            setTimeout(() => alert.remove(), 3000);
        }

        // ডাটা লোড
        async function loadData() {
            try {
                const response = await fetch('/api/data');
                const data = await response.json();
                updateUI(data);
            } catch (error) {
                showAlert('ডাটা লোড করতে ব্যর্থ', 'error');
            }
        }

        // ইউআই আপডেট
        function updateUI(data) {
            // স্ট্যাটস আপডেট
            document.getElementById('totalUsers').textContent = data.users.length;
            const totalPoints = data.users.reduce((sum, user) => sum + (user.points || 0), 0);
            document.getElementById('totalPoints').textContent = totalPoints;
            document.getElementById('pendingWithdrawals').textContent = data.pendingWithdrawals?.length || 0;
            document.getElementById('activeUsers').textContent = data.users.filter(u => u.lastActive && (Date.now() - new Date(u.lastActive) < 300000)).length;

            // ভিডিও লিস্ট আপডেট
            videoUrls = data.videoUrls;
            const videoListDiv = document.getElementById('videoList');
            videoListDiv.innerHTML = videoUrls.map((url, index) => \`
                <div class="video-item">
                    <input type="text" id="video_\${index}" value="\${url}" placeholder="ভিডিও URL">
                </div>
            \`).join('');

            // ইউজার টেবিল আপডেট
            const tbody = document.getElementById('usersTableBody');
            tbody.innerHTML = data.users.map(user => \`
                <tr>
                    <td>\${user.id}</td>
                    <td>\${user.username || 'N/A'}</td>
                    <td><strong>\${user.points || 0}</strong> পয়েন্ট</td>
                    <td>\${user.watchedVideos?.length || 0}/\${videoUrls.length}</td>
                    <td>\${user.lastActive ? new Date(user.lastActive).toLocaleString() : 'কখনো না'}</td>
                    <td>
                        <button class="btn btn-warning" onclick="editPoints(\${user.id}, \${user.points || 0})">পয়েন্ট এডিট</button>
                        <button class="btn btn-primary" onclick="sendToUser(\${user.id})">মেসেজ</button>
                    </td>
                </tr>
            \`).join('');

            // মেসেজ সিলেক্ট আপডেট
            const select = document.getElementById('messageUserSelect');
            select.innerHTML = '<option value="all">সব ইউজার</option>' + 
                data.users.map(user => \`<option value="\${user.id}">\${user.username || 'User ' + user.id}</option>\`).join('');
        }

        // ভিডিও আপডেট
        async function updateVideos() {
            const newUrls = [];
            for (let i = 0; i < videoUrls.length; i++) {
                const input = document.getElementById(\`video_\${i}\`);
                if (input) newUrls.push(input.value);
            }
            
            try {
                const response = await fetch('/api/videos', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ videoUrls: newUrls })
                });
                if (response.ok) {
                    showAlert('ভিডিও আপডেট সফল!');
                    loadData();
                }
            } catch (error) {
                showAlert('ভিডিও আপডেট ব্যর্থ', 'error');
            }
        }

        // পয়েন্ট এডিট
        let editingUserId = null;
        function editPoints(userId, currentPoints) {
            editingUserId = userId;
            document.getElementById('editPointsValue').value = currentPoints;
            document.getElementById('editPointsModal').style.display = 'flex';
        }

        async function savePoints() {
            const newPoints = parseInt(document.getElementById('editPointsValue').value);
            if (isNaN(newPoints)) return;
            
            try {
                const response = await fetch(\`/api/users/\${editingUserId}/points\`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ points: newPoints })
                });
                if (response.ok) {
                    showAlert('পয়েন্ট আপডেট সফল!');
                    closeModal();
                    loadData();
                }
            } catch (error) {
                showAlert('পয়েন্ট আপডেট ব্যর্থ', 'error');
            }
        }

        // মেসেজ ফাংশন
        async function sendMessage() {
            const userId = document.getElementById('messageUserSelect').value;
            const message = document.getElementById('messageText').value;
            if (!message) {
                showAlert('মেসেজ লিখুন!', 'error');
                return;
            }
            
            try {
                const response = await fetch('/api/messages', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId, message })
                });
                if (response.ok) {
                    showAlert('মেসেজ পাঠানো হয়েছে!');
                    document.getElementById('messageText').value = '';
                    loadData();
                }
            } catch (error) {
                showAlert('মেসেজ পাঠাতে ব্যর্থ', 'error');
            }
        }

        function sendToUser(userId) {
            document.getElementById('messageUserSelect').value = userId;
            document.getElementById('messageText').focus();
        }

        function closeModal() {
            document.getElementById('editPointsModal').style.display = 'none';
        }

        // ওয়েবসকেট সংযোগ
        let ws;
        function connectWebSocket() {
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            ws = new WebSocket(\`\${protocol}//\${window.location.host}\`);
            
            ws.onmessage = (event) => {
                const data = JSON.parse(event.data);
                if (data.type === 'data_update') {
                    loadData();
                }
            };
        }

        // পিরিয়ডিক রিফ্রেশ
        setInterval(loadData, 10000);
        loadData();
        connectWebSocket();

        // মডালের বাইরে ক্লিক করলে বন্ধ
        window.onclick = (event) => {
            const modal = document.getElementById('editPointsModal');
            if (event.target === modal) closeModal();
        };
    </script>
</body>
</html>
    `);
});

// API ENDPOINTS

// ডাটা পাওয়া
app.get('/api/data', (req, res) => {
    const data = readData();
    res.json(data);
});

// ভিডিও আপডেট
app.put('/api/videos', (req, res) => {
    const { videoUrls } = req.body;
    const data = readData();
    data.videoUrls = videoUrls;
    writeData(data);
    
    // ওয়েবসকেট ক্লায়েন্টদের জানাও
    broadcast({ type: 'data_update' });
    res.json({ success: true });
});

// ইউজার পয়েন্ট আপডেট
app.put('/api/users/:userId/points', (req, res) => {
    const userId = parseInt(req.params.userId);
    const { points } = req.body;
    const data = readData();
    const user = data.users.find(u => u.id === userId);
    if (user) {
        user.points = points;
        writeData(data);
        broadcast({ type: 'data_update' });
        res.json({ success: true, user });
    } else {
        res.status(404).json({ error: 'User not found' });
    }
});

// মেসেজ পাঠানো
app.post('/api/messages', (req, res) => {
    const { userId, message } = req.body;
    const data = readData();
    const newMessage = {
        id: Date.now(),
        userId,
        message,
        timestamp: new Date().toISOString()
    };
    data.messages.push(newMessage);
    writeData(data);
    
    // কানেক্টেড ওয়েবসকেট ক্লায়েন্টদের মেসেজ পাঠাও
    broadcast({ type: 'new_message', message: newMessage });
    res.json({ success: true });
});

// ওয়েবসকেট সার্ভার
const server = app.listen(PORT, () => {
    console.log(\`✅ অ্যাডমিন প্যানেল রানিং: http://localhost:\${PORT}\`);
});

const wss = new WebSocket.Server({ server });

function broadcast(data) {
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(data));
        }
    });
}