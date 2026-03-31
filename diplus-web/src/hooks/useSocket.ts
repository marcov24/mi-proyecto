/* eslint-disable @typescript-eslint/no-explicit-any */
import { useSocket } from "../context/SocketContext";
import { useEffect, useMemo, useState } from "react";
import { Socket } from "socket.io-client";
// Types

function subscribe(socket: Socket, topic: string, cb: (data: any) => void) {
  socket.emit('subscribe-topic', topic);
  socket.on(topic, cb);
  return () => {
    socket.off(topic, cb);
    socket.emit('unsubscribe-topic', topic);
  };
}

// Hook genérico para suscribirse a un topic
export function useSocketValue<T = any>(topic: string | undefined): T | null {
  const { socket } = useSocket();
  const [payload, setPayload] = useState<T | null>(null);

  useEffect(() => {
    if (!topic) {
      console.log("No se proporcionó un tópico.");
      return;
    }
    if (!socket) {
      console.log("Socket no está disponible.");
      return;
    }

    console.log(`Conectando al tópico: ${topic}`);
    const unsubscribe = subscribe(socket, topic, (data) => { 
      // console.log(`Mensaje recibido en el tópico ${topic}:`, data);
      setPayload(data);
    });

    return () => {
      console.log(`Desconectando del tópico: ${topic}`);
      unsubscribe();
    };
  }, [topic, socket]);

  return payload;
}

export function useSocketTopicValue<T = any>(topic: string | undefined): T | null {
  const payload = useSocketValue<T>(topic);
  return useMemo(() => {
    return payload
  }, [payload]);
}