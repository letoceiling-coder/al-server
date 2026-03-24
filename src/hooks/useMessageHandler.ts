import { Message, AIModel } from '../types';
import { extractCodeBlocks } from '../utils/codeUtils';
import { performWebSearch } from '../utils/webSearchUtils';

const BACKEND_CHAT_API = 'https://siteaacess.ru/api/chats/message-stream';
const BACKEND_ASSISTANTS_API = 'https://siteaacess.ru/api/assistants';

export function useMessageHandler(
  _client: null,
  addMessage: (message: Message) => void,
  setChatState: (updater: (prev: any) => any) => void,
  getCurrentSession: () => any,
  speakMessage: (text: string) => void,
  isWebSearchActive: boolean = false
) {
  const updateLastAssistantContent = (content: string, codeBlocks?: any) => {
    setChatState((prev: any) => {
      const session =
        prev.sessions.find((s: any) => s.id === prev.currentSessionId) ||
        prev.sessions[0];
      const msgs = [...session.messages];
      const lastIdx = msgs.length - 1;
      if (lastIdx >= 0 && msgs[lastIdx].role === 'assistant') {
        msgs[lastIdx] = {
          ...msgs[lastIdx],
          content,
          ...(codeBlocks && { codeBlocks }),
        };
      }
      return {
        ...prev,
        sessions: prev.sessions.map((s: any) =>
          s.id === prev.currentSessionId ? { ...s, messages: msgs } : s
        ),
      };
    });
  };

  const removeLastAssistantIfEmpty = () => {
    setChatState((prev: any) => {
      const session =
        prev.sessions.find((s: any) => s.id === prev.currentSessionId) ||
        prev.sessions[0];
      const msgs = session.messages;
      const lastIdx = msgs.length - 1;
      if (
        lastIdx >= 0 &&
        msgs[lastIdx].role === 'assistant' &&
        msgs[lastIdx].content === ''
      ) {
        return {
          ...prev,
          sessions: prev.sessions.map((s: any) =>
            s.id === prev.currentSessionId
              ? { ...s, messages: msgs.slice(0, -1) }
              : s
          ),
        };
      }
      return prev;
    });
  };
  const handleSendMessage = async (
    content: string,
    isVoice: boolean = false,
    isRegeneration: boolean = false
  ) => {
    let hasRequested = false;
    try {
      if (!content.trim()) {
        throw new Error('Please enter a message before sending.');
      }

      const session = getCurrentSession();
      const selectedModel: AIModel = session?.model || 'mistral';

      if (!isRegeneration) {
        const newMessage: Message = {
          role: 'user',
          content,
          isVoice,
          timestamp: Date.now(),
        };
        addMessage(newMessage);
      }

      setChatState((prev: any) => ({ ...prev, isLoading: true, error: null }));

      let webSearchResults = '';
      if (isWebSearchActive) {
        try {
          const apiKey = import.meta.env.VITE_MISTRAL_API_KEY;
          webSearchResults = await performWebSearch(content, apiKey || '');
          const searchMessage: Message = {
            role: 'assistant',
            content: webSearchResults,
            timestamp: Date.now(),
            webSearch: true,
          };
          addMessage(searchMessage);
        } catch (error) {
          console.error('Web search error:', error);
        }
      }

      const updatedSession = getCurrentSession();
      let messagesForPrompt = updatedSession.messages;
      if (
        isRegeneration &&
        messagesForPrompt.length > 0 &&
        messagesForPrompt[messagesForPrompt.length - 1].role === 'assistant'
      ) {
        messagesForPrompt = messagesForPrompt.slice(0, -1);
      }

      const fullPrompt =
        messagesForPrompt
          .filter((m: Message) => !m.webSearch)
          .map((m: Message) => `${m.role}: ${m.content}`)
          .join('\n') +
        (webSearchResults
          ? `\n\nBased on web search results above, answer: ${content}`
          : '');

      const assistantMessage: Message = {
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
        webSearch: isWebSearchActive,
      };

      if (isRegeneration && updatedSession.messages.length > 0 && updatedSession.messages[updatedSession.messages.length - 1].role === 'assistant') {
        setChatState((prev: any) => {
          const s =
            prev.sessions.find((s: any) => s.id === prev.currentSessionId) ||
            prev.sessions[0];
          const msgs = [...s.messages];
          msgs[msgs.length - 1] = assistantMessage;
          return {
            ...prev,
            sessions: prev.sessions.map((sess: any) =>
              sess.id === prev.currentSessionId
                ? { ...sess, messages: msgs }
                : sess
            ),
          };
        });
      } else {
        addMessage(assistantMessage);
      }

      hasRequested = true;
      setChatState((prev: any) => ({
        ...prev,
        hasRequested: true,
        error: null,
      }));

      const assistantsResponse = await fetch(BACKEND_ASSISTANTS_API);
      if (!assistantsResponse.ok) {
        throw new Error(
          `Assistants API error: ${assistantsResponse.status} ${assistantsResponse.statusText}`
        );
      }

      const assistants = (await assistantsResponse.json()) as Array<{
        id: string;
        model: string;
      }>;

      const savedAssistantId = localStorage.getItem('assistantId');
      const selectedAssistantId =
        session?.assistantId ||
        savedAssistantId ||
        assistants.find((a) => a.model === selectedModel)?.id ||
        assistants[0]?.id;

      if (!selectedAssistantId) {
        throw new Error('No assistant available');
      }

      const currentConversationId = session?.conversationId;

      const response = await fetch(BACKEND_CHAT_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assistantId: selectedAssistantId,
          message: content,
          conversationId: currentConversationId,
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      const decoder = new TextDecoder();
      let fullResponse = '';
      let buffer = '';
      let finalConversationId = currentConversationId;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const chunk = JSON.parse(line) as {
              response?: string;
              done?: boolean;
              conversationId?: string;
            };

            if (chunk.response) {
              fullResponse += chunk.response;
              updateLastAssistantContent(fullResponse);
            }

            if (chunk.done && chunk.conversationId) {
              finalConversationId = chunk.conversationId;
            }
          } catch (_) {
            // Ignore malformed chunk boundaries.
          }
        }
      }

      if (buffer.trim()) {
        try {
          const chunk = JSON.parse(buffer) as {
            response?: string;
            done?: boolean;
            conversationId?: string;
          };
          if (chunk.response) {
            fullResponse += chunk.response;
            updateLastAssistantContent(fullResponse);
          }
          if (chunk.done && chunk.conversationId) {
            finalConversationId = chunk.conversationId;
          }
        } catch (_) {
          // Ignore trailing parse errors.
        }
      }

      setChatState((prev: any) => ({
        ...prev,
        sessions: prev.sessions.map((s: any) =>
          s.id === prev.currentSessionId
            ? {
                ...s,
                assistantId: selectedAssistantId,
                conversationId: finalConversationId || s.conversationId,
              }
            : s
        ),
      }));

      localStorage.setItem('assistantId', selectedAssistantId);

      const { text, blocks } = extractCodeBlocks(fullResponse);
      updateLastAssistantContent(text, blocks);

      if (isVoice && text) {
        setTimeout(() => speakMessage(text), 100);
      }

      setChatState((prev: any) => ({
        ...prev,
        isLoading: false,
        error: null,
        hasRequested: true,
      }));
    } catch (error: any) {
      console.error('AI response error:', error);
      setChatState((prev: any) => ({
        ...prev,
        isLoading: false,
        error: hasRequested ? 'Ошибка соединения' : null,
        hasRequested: hasRequested || prev.hasRequested,
      }));
      removeLastAssistantIfEmpty();
    }
  };

  return { handleSendMessage };
}
