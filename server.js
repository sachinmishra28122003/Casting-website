const WebSocket = require('ws');
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8081;

// 1. Create a standard HTTP server to serve the index.html file to your TV/iPad
const server = http.createServer((req, res) => {
    // Always serve index.html no matter what route is accessed
    fs.readFile(path.join(__dirname, 'index.html'), (err, data) => {
        if (err) {
            res.writeHead(500);
            return res.end('Error loading index.html');
        }
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(data);
    });
});

// 2. Attach the WebSocket signaling server to the HTTP server
const wss = new WebSocket.Server({ server });

const rooms = {}; 

wss.on('connection', (ws) => {
    let currentSessionId = null;

    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message.toString('utf8'));

            if (data.type === 'join') {
                currentSessionId = data.sessionId;
                if (!rooms[currentSessionId]) rooms[currentSessionId] = [];
                if (!rooms[currentSessionId].includes(ws)) {
                    rooms[currentSessionId].push(ws);
                }
                console.log(`Device joined room: ${currentSessionId}`);
            } else {
                const targetSessionId = data.sessionId || currentSessionId;
                const room = rooms[targetSessionId];
                if (room) {
                    room.forEach(client => {
                        if (client !== ws && client.readyState === WebSocket.OPEN) {
                            client.send(JSON.stringify(data));
                        }
                    });
                }
            }
        } catch (error) {
            console.error("Error processing message:", error);
        }
    });

    ws.on('close', () => {
        if (currentSessionId && rooms[currentSessionId]) {
            rooms[currentSessionId] = rooms[currentSessionId].filter(client => client !== ws);
            if (rooms[currentSessionId].length === 0) {
                delete rooms[currentSessionId];
            }
        }
    });
});

// Start the unified server
server.listen(PORT, () => {
    console.log(`Unified Server running on port ${PORT}`);
});
