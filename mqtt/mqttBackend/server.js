require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mqtt = require('mqtt');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());

// Servir archivos estáticos del frontend (Build)
const frontendPath = path.join(__dirname, '../mqttDashboard/dist');
console.log('📂 Servidor sirviendo archivos desde:', frontendPath);
app.use(express.static(frontendPath));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Allow all origins for simplicity in dev. Lock down in prod.
    methods: ["GET", "POST"]
  }
});

// MQTT Configuration
const MQTT_URL = 'mqtt://paranoid.lat:1883';
const MQTT_OPTIONS = {
  username: 'test',
  password: 'test1234',
  clientId: 'mqtt-dashboard-backend_' + Math.random().toString(16).substring(2, 8)
};

console.log(`Connecting to MQTT Broker at ${MQTT_URL}...`);
const mqttClient = mqtt.connect(MQTT_URL, MQTT_OPTIONS);

mqttClient.on('connect', () => {
  console.log('✅ Connected to MQTT Broker');
});

mqttClient.on('error', (err) => {
  console.error('❌ MQTT Connection Error:', err);
});

mqttClient.on('offline', () => {
  console.log('⚠️ MQTT Client Offline');
});

mqttClient.on('reconnect', () => {
  console.log('🔄 Reconnecting to MQTT...');
});

// Handle incoming MQTT messages
mqttClient.on('message', (topic, message) => {
  const msgString = message.toString();
  // console.log(`📩 Received [${topic}]: ${msgString}`);

  // Broadcast to all connected socket clients
  // You might want to filter this based on client subscriptions if scaling up
  io.emit('mqtt_message', { topic, message: msgString });
});

// Socket.IO Connection Logic
io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);

  // Client requests to subscribe to a topic
  socket.on('subscribe', (topic) => {
    console.log(`Client ${socket.id} subscribed to ${topic}`);
    mqttClient.subscribe(topic, (err) => {
      if (err) {
        console.error(`Failed to subscribe to ${topic}:`, err);
      }
    });
  });

  // Client requests to publish a message
  socket.on('publish', ({ topic, message }) => {
    console.log(`Client ${socket.id} publishing to ${topic}: ${message}`);
    mqttClient.publish(topic, message, (err) => {
      if (err) {
        console.error(`Pub error: ${err}`);
      }
    });
  });

  // Client requests to unsubscribe
  socket.on('unsubscribe', (topic) => {
    console.log(`Client ${socket.id} unsubscribed from ${topic}`);
    mqttClient.unsubscribe(topic);
  });

  socket.on('disconnect', () => {
    console.log(`👋 Client disconnected: ${socket.id}`);
  });
});

// Manejo de SPA: Cualquier ruta no manejada devuelve index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../mqttDashboard/dist/index.html'));
});

const PORT = 3001;
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
