import { useState, useCallback, useEffect } from "react";
import type { ChatMessage } from "@workspace/api-client-react";

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
}

const STORAGE_KEY = "costumai-conversations";
const MAX_CONVERSATIONS = 50;

function genId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function loadFromStorage(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveToStorage(convs: Conversation[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(convs.slice(0, MAX_CONVERSATIONS)));
  } catch {}
}

export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>(() => loadFromStorage());
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    saveToStorage(conversations);
  }, [conversations]);

  const createConversation = useCallback((firstMessage?: ChatMessage): Conversation => {
    const id = genId();
    const title = firstMessage
      ? firstMessage.content.slice(0, 40) + (firstMessage.content.length > 40 ? "..." : "")
      : "New conversation";
    const conv: Conversation = {
      id,
      title,
      messages: firstMessage ? [firstMessage] : [],
      createdAt: new Date().toISOString(),
    };
    setConversations(prev => [conv, ...prev]);
    setActiveId(id);
    return conv;
  }, []);

  const updateConversation = useCallback((id: string, messages: ChatMessage[]) => {
    setConversations(prev =>
      prev.map(c => {
        if (c.id !== id) return c;
        const firstUserMsg = messages.find(m => m.role === "user");
        const title = firstUserMsg
          ? firstUserMsg.content.slice(0, 40) + (firstUserMsg.content.length > 40 ? "..." : "")
          : c.title;
        return { ...c, messages, title };
      })
    );
  }, []);

  const deleteConversation = useCallback((id: string) => {
    setConversations(prev => prev.filter(c => c.id !== id));
    setActiveId(prev => (prev === id ? null : prev));
  }, []);

  const activeConversation = conversations.find(c => c.id === activeId) ?? null;

  return {
    conversations,
    activeId,
    activeConversation,
    setActiveId,
    createConversation,
    updateConversation,
    deleteConversation,
  };
}
