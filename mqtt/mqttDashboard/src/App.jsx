import React, { useState, useRef, useEffect } from 'react';
// MQTTConnection and TopicSubscription are now rendered inside Dashboard, but we might pass them as props or pass the props they need.
// Better practice: Pass the PROPS to Dashboard so Dashboard can render them in the right view.
// We remove them from imports here IF we don't render them here.
// But we need to pass them down. Ideally import here if we were composing, but Dashboard is a monolith layout right now.
// Let's import them in Dashboard or pass the data needed.
// Simplest: Pass all connection props to Dashboard.

import Dashboard from './components/Dashboard';
import useMQTT from './hooks/useMQTT';

export default function App() {
  const [topic, setTopic] = useState('');
  const [subscribedTopic, setSubscribedTopic] = useState('');
  const [messages, setMessages] = useState([]);
  const [sensors, setSensors] = useState({});
  const mqttRef = useRef();

  const mqtt = useMQTT({
    onMessage: (msg) => {
      setMessages((prev) => [msg, ...prev].slice(0, 100));
      setSensors((prev) => ({
        ...prev,
        [msg.sensor]: msg
      }));
    }
  }, mqttRef);

  const handleUnsubscribe = () => {
    if (mqttRef.current && subscribedTopic) {
      mqttRef.current.unsubscribe(subscribedTopic);
    }
    setSubscribedTopic('');
  };

  useEffect(() => {
    window.onUnsubscribeTopic = handleUnsubscribe;
    return () => { window.onUnsubscribeTopic = undefined; };
  }, [subscribedTopic]);

  const handleSubscribe = (t) => {
    if (mqtt.subscribe(t)) {
      setSubscribedTopic(t);
    }
  };

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      backgroundColor: '#000',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      margin: 0,
      padding: 0
    }}>
      {/* 
          BARRA SUPERIOR ELIMINADA (Para mover controles a Configuración)
          Solo dejamos el Dashboard ocupando todo el espacio.
          Pero podríamos querer un título mínimo o dejar que el Dashboard maneje el título.
          El Sidebar ya tiene el logo "MQTT DASHBOARD".
          Así que podemos eliminar la barra superior por completo para un look más limpio.
      */}

      {/* CONTENEDOR PRINCIPAL */}
      <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
        <Dashboard
          sensors={sensors}
          messages={messages}
          // Pasamos props de conexión para la vista de Configuración
          connectionProps={{
            status: mqtt.status,
            connect: mqtt.connect,
            disconnect: mqtt.disconnect,
            error: mqtt.error,
            clientId: mqtt.clientId,
            isConnected: mqtt.isConnected,
            // Props de suscripción
            topic,
            setTopic,
            onSubscribe: handleSubscribe,
            subscribedTopic
          }}
        />
      </div>
    </div>
  );
}