import { createContext, useContext, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";

interface SocketContextType {
  socket: Socket | null;
  isSocketReady: boolean;
  // topicList: string[];
}

// Crear el contexto
const SocketContext = createContext<SocketContextType | null>(null);

// Proveedor del contexto
export const SocketProvider = ({ children }: { children: React.ReactNode }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  // const [topicList, setTopicList] = useState<string[]>([]);
  const [isSocketReady, setIsSocketReady] = useState(false);

  useEffect(() => {
    const newSocket = io(import.meta.env.VITE_WS_URL, {
      autoConnect: true,
    });

    newSocket.connect();

    newSocket.on("connect", () => {
      setSocket(newSocket);
      setIsSocketReady(true);
      console.log("✅ Socket conectado")
    });

    // newSocket.on("topic-list", (topicList : string[]) => {
    //   setTopicList(topicList);
    // });

    newSocket.emit("get-topic-list");

    return () => {
      newSocket.disconnect();
      setIsSocketReady(false);
      setSocket(null);
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket, isSocketReady }}>
      {children}
    </SocketContext.Provider>
  );
};

// Hook para usar el contexto
export const useSocket = (): { socket: Socket | null; isSocketReady: boolean } => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider");
  }

  return {
    socket: context.socket,
    isSocketReady: context.isSocketReady,
    // topicList: context.topicList
  };
};
