import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api";
import { getSocket } from "./socket";
import { useAuth } from "./auth";

const MessagesContext = createContext(null);

export function MessagesProvider({ children }) {
  const { user } = useAuth() || {};
  const [conversations, setConversations] = useState([]);

  function refresh() {
    if (!user) return;
    api.listConversations().then(setConversations).catch(() => {});
  }

  useEffect(() => {
    if (!user) {
      setConversations([]);
      return;
    }
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const socket = getSocket();
    if (!socket) return;
    socket.emit("user:join", user.id); // idempotent — NotificationProvider also joins this room
    const onMessage = () => refresh();
    socket.on("message:new", onMessage);
    return () => socket.off("message:new", onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const unreadCount = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

  return (
    <MessagesContext.Provider value={{ conversations, unreadCount, refresh }}>
      {children}
    </MessagesContext.Provider>
  );
}

export function useMessages() {
  return useContext(MessagesContext);
}
