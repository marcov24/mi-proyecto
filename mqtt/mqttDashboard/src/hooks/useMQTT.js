import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import validatePayload from '../utils/validatePayload';

// URL del Backend (Puente)
// Si está en localhost (dev vite), usa puerto 3001. Si está en producción/ngrok/misma-url, usa la ruta relativa base.
const isDev = window.location.hostname === 'localhost' && window.location.port !== '3001';
const BACKEND_URL = isDev ? 'http://localhost:3001' : '/';

export default function useMQTT({ onMessage }, mqttRef) {
  const [status, setStatus] = useState('desconectado');
  const [error, setError] = useState('');
  const [clientId, setClientId] = useState(''); // El ID lo generará el socket
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);

  function connect() {
    if (socketRef.current) {
      // Si ya existe, nos aseguramos de que esté conectado
      if (!socketRef.current.connected) {
        socketRef.current.connect();
      }
      return;
    }

    setStatus('conectando');
    setError('');

    // Conectar al backend con Socket.IO
    const socket = io(BACKEND_URL, {
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setStatus('conectado');
      setIsConnected(true);
      setClientId(socket.id);
      console.log('✅ Conectado al Backend Bridge via Socket.IO');
      setError('');
    });

    socket.on('disconnect', () => {
      setStatus('desconectado');
      setIsConnected(false);
      console.log('⚠️ Desconectado del Backend');
    });

    socket.on('connect_error', (err) => {
      setStatus('error');
      setError('Error conexión Socket: ' + err.message);
      console.error('❌ Error socket:', err);
    });

    // Escuchar mensajes que vienen del puente MQTT
    socket.on('mqtt_message', ({ topic, message }) => {
      let data;
      try {
        // El backend nos puede mandar un string o un objeto, aseguramos parsing
        data = typeof message === 'string' ? JSON.parse(message) : message;
      } catch (e) {
        console.error('Payload no es JSON:', message);
        return;
      }

      // Adaptador de formato si es necesario (igual que antes)
      let adapted = { ...data };
      if (typeof data.value === 'number' && typeof data.type === 'string') {
        adapted = {
          timestamp: data.timestamp,
          sensor: data.type,
          valor: data.value
        };
      }

      if (validatePayload(adapted)) {
        const msgWithTopic = { ...adapted, topic };
        // console.log('Mensaje recibido:', msgWithTopic);
        onMessage(msgWithTopic);
      } else {
        console.warn('Payload inválido:', data);
      }
    });

    // Exponer el objeto socket en la ref para accesos directos si fuera necesario
    // aunque idealmente usaremos las funciones wrapper de abajo
    if (mqttRef) {
      mqttRef.current = {
        end: () => socket.disconnect(),
        subscribe: (topic) => socket.emit('subscribe', topic),
        unsubscribe: (topic) => socket.emit('unsubscribe', topic),
        publish: (topic, message) => socket.emit('publish', { topic, message })
      };
    }
  }

  function disconnect() {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setStatus('desconectado');
    setIsConnected(false);
  }

  function subscribe(topic) {
    if (!socketRef.current || !isConnected) return false;
    console.log('Suscribiendo a:', topic);
    socketRef.current.emit('subscribe', topic);
    return true;
  }

  // Limpieza al desmontar
  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  return {
    status,
    connect,
    disconnect,
    subscribe,
    isConnected,
    error,
    clientId
  };
}
