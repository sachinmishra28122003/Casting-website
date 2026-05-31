const WebSocket = require('ws');

// Render sets the PORT environment variable automatically. Local fallback is 8081.
const PORT = process.env.PORT || 8081;
const wss = new WebSocket.Server({ port: PORT });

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
            console.error("Error processing incoming message:", error);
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

console.log(`Signaling server running on port ${PORT}`);