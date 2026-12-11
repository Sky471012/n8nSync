import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { chatApi, keysApi, streamAgentMessage } from '../services/api';

const ChatContext = createContext(null);

const API_KEY_FIELDS = ['n8nUri', 'n8nApiKey', 'geminiApiKey'];

let clientMsgSeq = 0;
const nextClientId = () => `local-${++clientMsgSeq}`;

function readStoredApiKeys() {
  return {
    n8nUri: localStorage.getItem('n8nUri') || '',
    n8nApiKey: localStorage.getItem('n8nApiKey') || '',
    geminiApiKey: localStorage.getItem('geminiApiKey') || '',
  };
}

function hasAllStoredApiKeys() {
  const keys = readStoredApiKeys();
  return Boolean(keys.n8nUri && keys.n8nApiKey && keys.geminiApiKey);
}

function toLoadedMessage(message, index, chatId) {
  return {
    id: `${chatId}:${index}`,
    role: message.role,
    content: message.content,
    timestamp: message.timestamp || null,
    thoughts: [],
    error: false,
    streaming: false,
    showLoader: false,
  };
}

export function ChatProvider({ children }) {
  const [chats, setChats] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true); // init / switch / create / delete reloads
  const [isSending, setIsSending] = useState(false);
  const [historyError, setHistoryError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [apiKeyOverlayOpen, setApiKeyOverlayOpen] = useState(false);

  const currentChatIdRef = useRef(null);
  const isSendingRef = useRef(false);
  const loadSeqRef = useRef(0);
  const streamAbortRef = useRef(null);
  const initializedRef = useRef(false);

  const setCurrentChat = useCallback((chatId) => {
    currentChatIdRef.current = chatId;
    setCurrentChatId(chatId);
  }, []);

  const setSending = useCallback((value) => {
    isSendingRef.current = value;
    setIsSending(value);
  }, []);

  /* ---------------- history ---------------- */

  const refreshHistory = useCallback(async () => {
    try {
      const data = await chatApi.list();
      setChats((data && data.chats) || []);
      setHistoryError(null);
      return true;
    } catch (error) {
      console.error('Error loading chat history:', error);
      setHistoryError('Failed to load chat history');
      return false;
    }
  }, []);

  /* ---------------- messages ---------------- */

  const loadMessages = useCallback(async (chatId, seq) => {
    const data = await chatApi.messages(chatId);
    if (seq !== loadSeqRef.current) return; // stale response, a newer load started
    setMessages(((data && data.messages) || []).map((m, i) => toLoadedMessage(m, i, chatId)));
  }, []);

  const selectChat = useCallback(
    async (chatId) => {
      if (isSendingRef.current || chatId === currentChatIdRef.current) return false;

      const seq = ++loadSeqRef.current;
      setCurrentChat(chatId);
      setMessages([]); // never show another conversation's messages under the new id
      setActionError(null);
      setIsLoading(true);
      try {
        await loadMessages(chatId, seq);
        return true;
      } catch (error) {
        console.error('Error switching to chat:', error);
        if (seq === loadSeqRef.current) setActionError('Failed to load chat. Please try again.');
        return false;
      } finally {
        if (seq === loadSeqRef.current) setIsLoading(false);
      }
    },
    [loadMessages, setCurrentChat]
  );

  /* ---------------- conversation CRUD ---------------- */

  const createNewChat = useCallback(async () => {
    setActionError(null);
    setIsLoading(true);
    try {
      const data = await chatApi.create();
      const seq = ++loadSeqRef.current;
      setCurrentChat(data.chat_id);
      setMessages([]);
      await refreshHistory();
      return data.chat_id;
    } catch (error) {
      console.error('Error creating new chat:', error);
      setActionError('Failed to create new chat. Please try again.');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [refreshHistory, setCurrentChat]);

  const initialize = useCallback(async () => {
    try {
      const data = await chatApi.recent();
      const seq = ++loadSeqRef.current;
      setCurrentChat(data.chat_id);
      await loadMessages(data.chat_id, seq);
      await refreshHistory();
    } catch (error) {
      console.error('Failed to initialize chat management:', error);
      await createNewChat(); // legacy fallback: start a fresh chat
    } finally {
      setIsLoading(false);
    }
  }, [createNewChat, loadMessages, refreshHistory, setCurrentChat]);

  const deleteChat = useCallback(
    async (chatId) => {
      setActionError(null);
      try {
        await chatApi.remove(chatId);
        if (chatId === currentChatIdRef.current) {
          // legacy behavior: fall back to the most recent chat (server auto-creates one)
          const seq = ++loadSeqRef.current;
          try {
            const data = await chatApi.recent();
            setCurrentChat(data.chat_id);
            setMessages([]);
            await loadMessages(data.chat_id, seq);
          } catch (error) {
            console.error('Error loading recent chat:', error);
            setActionError('Failed to load chat. Please try again.');
          }
        }
        await refreshHistory();
      } catch (error) {
        console.error('Error deleting chat:', error);
        setActionError('Failed to delete chat');
      }
    },
    [loadMessages, refreshHistory, setCurrentChat]
  );

  const renameChat = useCallback(
    async (chatId, newTitle) => {
      const title = (newTitle || '').trim();
      if (!title) return false;
      setActionError(null);
      try {
        await chatApi.rename(chatId, title);
        await refreshHistory();
        return true;
      } catch (error) {
        console.error('Error updating chat title:', error);
        setActionError('Failed to update chat title');
        return false;
      }
    },
    [refreshHistory]
  );

  /* ---------------- streaming send ---------------- */

  const sendMessage = useCallback(
    async (rawText) => {
      const text = (rawText || '').trim();
      if (!text || isSendingRef.current) return false;

      const storedKeys = readStoredApiKeys();
      if (!storedKeys.n8nApiKey || !storedKeys.geminiApiKey) {
        setApiKeyOverlayOpen(true);
        return false;
      }

      setSending(true);
      setActionError(null);

      try {
        let chatId = currentChatIdRef.current;
        if (!chatId) {
          chatId = await createNewChat();
          if (!chatId) return false;
        }

        const assistantId = nextClientId();
        const now = new Date().toISOString();
        setMessages((prev) => [
          ...prev,
          {
            id: nextClientId(),
            role: 'user',
            content: text,
            timestamp: now,
            thoughts: [],
            error: false,
            streaming: false,
            showLoader: false,
          },
          {
            id: assistantId,
            role: 'assistant',
            content: '',
            timestamp: now,
            thoughts: [],
            error: false,
            streaming: true,
            showLoader: true,
          },
        ]);

        const patchAssistant = (patch) =>
          setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, ...patch } : m)));

        const abortController = new AbortController();
        streamAbortRef.current = abortController;

        try {
          const events = streamAgentMessage(
            {
              message: text,
              chatId,
              n8nApiKey: storedKeys.n8nApiKey,
              geminiApiKey: storedKeys.geminiApiKey,
              n8nUri: storedKeys.n8nUri,
            },
            { signal: abortController.signal }
          );

          for await (const data of events) {
            switch (data.type) {
              case 'thought':
              case 'observation':
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, thoughts: [...m.thoughts, { type: data.type, content: data.content }] } : m
                  )
                );
                break;
              case 'token':
                setMessages((prev) =>
                  prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + (data.content || '') } : m))
                );
                break;
              case 'final_answer_start':
                patchAssistant({ showLoader: false });
                break;
              case 'error':
                // legacy dropped error frames when no thoughts container existed yet;
                // surface them instead of swallowing
                patchAssistant({ error: true, showLoader: false, streaming: false, content: data.content || 'Agent error' });
                break;
              case 'invalid_api_key':
                patchAssistant({
                  error: true,
                  showLoader: false,
                  streaming: false,
                  content: data.content || 'Invalid API key. Please update your API keys.',
                });
                setApiKeyOverlayOpen(true);
                abortController.abort();
                break;
              default:
                break; // final_answer_end / end are informational
            }
          }
        } catch (streamError) {
          if (streamError.name !== 'AbortError') {
            console.error('Stream error:', streamError);
            patchAssistant({
              error: true,
              showLoader: false,
              streaming: false,
              content: `Error: ${streamError.message}`,
            });
          }
        } finally {
          streamAbortRef.current = null;
          patchAssistant({ showLoader: false, streaming: false });
        }

        await refreshHistory(); // legacy: refresh ordering / last accessed after every send
        return true;
      } finally {
        setSending(false);
      }
    },
    [createNewChat, refreshHistory, setSending]
  );

  /* ---------------- api key storage ---------------- */

  const saveApiKeys = useCallback(async ({ n8nUri, n8nApiKey, geminiApiKey }) => {
    const uri = (n8nUri || '').trim();
    const n8nKey = (n8nApiKey || '').trim();
    const geminiKey = (geminiApiKey || '').trim();

    if (!uri) return { ok: false, error: 'n8n URI is required' };
    if (!n8nKey || !geminiKey) return { ok: false, error: 'Both API keys are required' };

    try {
      const n8nResult = await validateN8nKey(uri, n8nKey);
      if (!n8nResult.ok) return n8nResult;
    } catch (error) {
      console.error('n8n key validation error:', error);
      return { ok: false, error: 'n8n Instance Offline/Problem connecting with your n8n cloud' };
    }

    try {
      const geminiResult = await validateGeminiKey(geminiKey);
      if (!geminiResult.ok) return geminiResult;
    } catch (error) {
      console.error('Gemini key validation error:', error);
      return { ok: false, error: 'Gemini Connection Issue, please try again later!' };
    }

    localStorage.setItem('n8nUri', uri);
    localStorage.setItem('n8nApiKey', n8nKey);
    localStorage.setItem('geminiApiKey', geminiKey);
    setApiKeyOverlayOpen(false);
    return { ok: true };
  }, []);

  const clearCredentials = useCallback(() => {
    API_KEY_FIELDS.forEach((field) => localStorage.removeItem(field));
    setApiKeyOverlayOpen(true);
  }, []);

  const clearActionError = useCallback(() => setActionError(null), []);

  /* ---------------- lifecycle ---------------- */

  useEffect(() => {
    if (initializedRef.current) return; // guards StrictMode double-mount
    initializedRef.current = true;

    if (!hasAllStoredApiKeys()) setApiKeyOverlayOpen(true);
    initialize();
  }, [initialize]);

  useEffect(() => {
    return () => {
      if (streamAbortRef.current) streamAbortRef.current.abort();
    };
  }, []);

  const value = useMemo(
    () => ({
      chats,
      currentChatId,
      messages,
      isLoading,
      isSending,
      historyError,
      actionError,
      apiKeyOverlayOpen,
      refreshHistory,
      selectChat,
      createNewChat,
      deleteChat,
      renameChat,
      sendMessage,
      saveApiKeys,
      clearCredentials,
      clearActionError,
    }),
    [
      chats,
      currentChatId,
      messages,
      isLoading,
      isSending,
      historyError,
      actionError,
      apiKeyOverlayOpen,
      refreshHistory,
      selectChat,
      createNewChat,
      deleteChat,
      renameChat,
      sendMessage,
      saveApiKeys,
      clearCredentials,
      clearActionError,
    ]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

async function validateN8nKey(n8nUrl, n8nApiKey) {
  const data = await keysApi.validateN8n(n8nUrl, n8nApiKey);
  if (!data || data.success !== true) {
    const message = data ? data.message : null;
    if (message === 'unauthorized') {
      return { ok: false, error: 'Invalid n8n API Key or n8n instance not active' };
    }
    if (message === 'Connection Issue') {
      return { ok: false, error: 'n8n Instance Offline/Problem connecting with your n8n cloud' };
    }
    return { ok: false, error: 'n8n API key validation failed' };
  }
  return { ok: true };
}

async function validateGeminiKey(geminiApiKey) {
  const data = await keysApi.validateGemini(geminiApiKey);
  if (!data || data.success !== true) {
    const message = data ? data.message : null;
    if (message === 'Invalid or unauthorized API key') {
      return { ok: false, error: 'Invalid or unauthorized API key' };
    }
    if (message === 'Quota exceeded or rate limited') {
      return { ok: false, error: 'Gemini API Quota exceeded or rate limited' };
    }
    if (message === 'Connection Issue') {
      return { ok: false, error: 'Gemini Connection Issue, please try again later!' };
    }
    return { ok: false, error: 'Gemini API key validation failed' };
  }
  return { ok: true };
}

export default ChatContext;
