import { useState, useEffect } from 'react';
import { ChatState, ChatSession, Message, AIModel } from '../../types';
import { generateSessionName } from './generateSessionName';

const STORAGE_KEY = 'ai-chat-state';
const CHAT_SESSION_KEY = 'chat-session';

const mapOldModel = (m: string): AIModel => {
  if (m === 'mistral' || m === 'llama3') return m as AIModel;
  return 'mistral';
};

export function useChatState() {
  const [chatState, setChatState] = useState<ChatState>(() => {
    try {
      const savedState = localStorage.getItem(STORAGE_KEY);
      if (savedState) {
        const parsedState = JSON.parse(savedState);
        if (parsedState.sessions && parsedState.sessions.length > 0) {
          const updatedSessions = parsedState.sessions.map((session: ChatSession) => ({
            ...session,
            model: mapOldModel(session.model),
          }));

          try {
            const savedSession = localStorage.getItem(CHAT_SESSION_KEY);
            if (savedSession) {
              const parsedSession = JSON.parse(savedSession) as {
                assistantId?: string;
                conversationId?: string;
              };
              const currentSessionId =
                parsedState.currentSessionId || updatedSessions[0]?.id;
              const mergedSessions = updatedSessions.map((s: ChatSession) =>
                s.id === currentSessionId
                  ? {
                      ...s,
                      assistantId: s.assistantId ?? parsedSession.assistantId,
                      conversationId:
                        s.conversationId ?? parsedSession.conversationId,
                    }
                  : s,
              );
              return {
                ...parsedState,
                sessions: mergedSessions,
                isLoading: false,
                error: null,
                hasRequested: false,
              };
            }
          } catch (error) {
            console.error('Error loading chat-session:', error);
          }

          return {
            ...parsedState,
            sessions: updatedSessions,
            isLoading: false,
            error: null,
            hasRequested: false,
          };
        }
      }
    } catch (error) {
      console.error('Error loading chat state:', error);
    }

    const initialSession: ChatSession = {
      id: 'default',
      name: 'New Chat',
      createdAt: Date.now(),
      messages: [],
      model: 'mistral',
    };
    return {
      sessions: [initialSession],
      currentSessionId: initialSession.id,
      isLoading: false,
      error: null,
      isSpeaking: false,
      hasRequested: false,
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(chatState));
    } catch (error) {
      console.error('Error saving chat state:', error);
    }
  }, [chatState]);

  useEffect(() => {
    try {
      const current =
        chatState.sessions.find((s) => s.id === chatState.currentSessionId) ||
        chatState.sessions[0];
      if (!current) return;
      localStorage.setItem(
        CHAT_SESSION_KEY,
        JSON.stringify({
          assistantId: current.assistantId || null,
          conversationId: current.conversationId || null,
        }),
      );
    } catch (error) {
      console.error('Error saving chat-session:', error);
    }
  }, [chatState.currentSessionId, chatState.sessions]);

  const getCurrentSession = () => {
    return chatState.sessions.find((s) => s.id === chatState.currentSessionId) || chatState.sessions[0];
  };

  const updateCurrentSession = (updater: (session: ChatSession) => ChatSession) => {
    setChatState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === prev.currentSessionId ? updater(s) : s
      ),
    }));
  };

  const handleCreateSession = (name: string = 'New Chat', model: AIModel = 'mistral') => {
    const newSession: ChatSession = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      createdAt: Date.now(),
      messages: [],
      model,
    };
    setChatState((prev) => ({
      ...prev,
      sessions: [...prev.sessions, newSession],
      currentSessionId: newSession.id,
    }));
    return newSession.id;
  };

  const handleDeleteSession = (sessionId: string) => {
    setChatState((prev) => {
      const newSessions = prev.sessions.filter((s) => s.id !== sessionId);

      if (newSessions.length === 0) {
        const newSession: ChatSession = {
          id: Math.random().toString(36).substr(2, 9),
          name: 'New Chat',
          createdAt: Date.now(),
          messages: [],
          model: 'mistral',
        };
        return {
          ...prev,
          sessions: [newSession],
          currentSessionId: newSession.id,
        };
      }

      const newCurrentId =
        prev.currentSessionId === sessionId
          ? newSessions[newSessions.length - 1].id
          : prev.currentSessionId;

      return {
        ...prev,
        sessions: newSessions,
        currentSessionId: newCurrentId,
      };
    });
  };

  const handleRenameSession = (sessionId: string, newName: string) => {
    const trimmedName = newName.trim();
    if (!trimmedName) return;

    setChatState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === sessionId ? { ...s, name: trimmedName } : s
      ),
    }));
  };

  const handleChangeModel = (sessionId: string, model: AIModel) => {
    setChatState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === sessionId ? { ...s, model } : s
      ),
    }));
  };

  const addMessage = (message: Message) => {
    updateCurrentSession((session) => {
      const updatedSession = {
        ...session,
        messages: [...session.messages, message],
      };

      if (message.role === 'user' && session.messages.length === 0) {
        updatedSession.name = generateSessionName(message.content);
      }

      return updatedSession;
    });
  };

  const navigateResponse = (direction: 'prev' | 'next') => {
    updateCurrentSession((session) => {
      const updatedMessages = [...session.messages];
      const lastAssistantMessageIndex = updatedMessages.findIndex(
        (msg, idx) =>
          msg.role === 'assistant' &&
          (idx === updatedMessages.length - 1 ||
            updatedMessages[idx + 1]?.role === 'user')
      );

      if (lastAssistantMessageIndex === -1) return session;

      const lastAssistantMessage = updatedMessages[lastAssistantMessageIndex];

      if (
        !lastAssistantMessage.alternatives ||
        lastAssistantMessage.alternatives.length === 0
      ) {
        return session;
      }

      const currentIndex = lastAssistantMessage.currentAlternativeIndex || 0;
      const totalAlternatives = lastAssistantMessage.alternatives.length;

      let newIndex;
      if (direction === 'next') {
        newIndex = (currentIndex + 1) % (totalAlternatives + 1);
      } else {
        newIndex =
          (currentIndex - 1 + totalAlternatives + 1) % (totalAlternatives + 1);
      }

      if (newIndex === 0) {
        updatedMessages[lastAssistantMessageIndex] = {
          ...lastAssistantMessage,
          content:
            lastAssistantMessage.originalContent || lastAssistantMessage.content,
          currentAlternativeIndex: 0,
        };
      } else {
        updatedMessages[lastAssistantMessageIndex] = {
          ...lastAssistantMessage,
          content: lastAssistantMessage.alternatives[newIndex - 1],
          currentAlternativeIndex: newIndex,
        };
      }

      return {
        ...session,
        messages: updatedMessages,
      };
    });
  };

  return {
    chatState,
    setChatState,
    getCurrentSession,
    updateCurrentSession,
    handleCreateSession,
    handleDeleteSession,
    handleRenameSession,
    handleChangeModel,
    addMessage,
    navigateResponse,
  };
}
