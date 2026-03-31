import { useState, useRef } from 'react';
import mqtt from 'mqtt';
import validatePayload from '../utils/validatePayload';

const BROKER_URL = 'ws://paranoid.lat:8083/mqtt'; // O usa wss://paranoid.lat:8084/mqtt si usas HTTPS
const MQTT_USER = 'test';
const MQTT_PASS = 'test1234';

function genClientId() {
  return 'mqttjs_' + Math.random().toString(16).substr(2, 8);
}

export default function useMQTT({ onMessage }, mqttRef) {
  const [status, setStatus] = useState('desconectado');
  const [error, setError] = useState('');
  const [clientId] = useState(genClientId());
  const [isConnected, setIsConnected] = useState(false);
  const reconnectTimeout = useRef();

  function connect() {
    if (mqttRef.current) {
      mqttRef.current.end(true);
    }
    setError('');
    setStatus('conectando');
    const client = mqtt.connect(BROKER_URL, {
      username: MQTT_USER,
      password: MQTT_PASS,
      clientId,
      reconnectPeriod: 2000,
      connectTimeout: 5000,
      clean: true,
    });
    mqttRef.current = client;
    client.on('connect', () => {
      setStatus('conectado');
      setIsConnected(true);
    });
    client.on('reconnect', () => {
      setStatus('reconectando');
    });
    client.on('close', () => {
      setStatus('desconectado');
      setIsConnected(false);
    });
    client.on('error', (err) => {
      setError(err.message);
      setStatus('error');
    });
    client.on('message', (topic, payload) => {
      let data;
      try {
        data = JSON.parse(payload.toString());
      } catch (e) {
        console.error('Payload no es JSON:', payload.toString());
        return;
      }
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
        console.log('Mensaje recibido:', msgWithTopic);
        onMessage(msgWithTopic);
      } else {
        console.error('Payload inválido:', data);
      }
    });
  }

  function disconnect() {
    if (mqttRef.current) {
      mqttRef.current.end(true);
      mqttRef.current = null;
    }
    setStatus('desconectado');
    setIsConnected(false);
  }

  function subscribe(topic) {
    if (!mqttRef.current || !isConnected) return false;
    mqttRef.current.subscribe(topic, (err) => {
      if (err) {
        setError('Error al suscribirse: ' + err.message);
      }
    });
    return true;
  }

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
