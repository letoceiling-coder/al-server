import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout/index';
import { useChatState } from './hooks/useChatState';
import { useVoice } from './hooks/useVoice';
import { useMessageHandler } from './hooks/useMessageHandler';
import { useCodeExecution } from './hooks/useCodeExecution';
import { parseDocument } from './utils/documentParser';
import { AdminPage } from './pages/AdminPage';

type AssistantOption = {
  id: string;
  name: string;
  role: string;
  model: string;
};

function App() {
  const pathname = window.location.pathname;
  if (pathname === '/admin') {
    return <AdminPage />;
  }

  const {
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
  } = useChatState();

  const [showSettings, setShowSettings] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [isWebSearchActive, setIsWebSearchActive] = useState(false);
  const [assistants, setAssistants] = useState<AssistantOption[]>([]);

  const { voiceConfig, setVoiceConfig, initializeVoice, speakMessage, stopSpeaking } =
    useVoice(setChatState);
  const { handleSendMessage } = useMessageHandler(
    null,
    addMessage,
    setChatState,
    getCurrentSession,
    speakMessage,
    isWebSearchActive,
  );
  const { handleExecuteCode } = useCodeExecution(updateCurrentSession);

  const handleUploadDocument = async (file: File) => {
    try {
      setIsProcessingFile(true);
      setChatState((prev) => ({ ...prev, isLoading: true }));

      const text = await parseDocument(file);

      const fileType = file.type.startsWith('image/') ? 'image' : 'document';
      const message =
        "I've uploaded " +
        (fileType === 'image' ? 'an image' : 'a document') +
        ' named "' +
        file.name +
        '". Please analyze its contents:\n\n' +
        text;

      handleSendMessage(message);
    } catch (error) {
      setChatState((prev) => ({
        ...prev,
        isLoading: false,
        error: 'Failed to parse file. Please try again with a supported format.',
      }));
    } finally {
      setIsProcessingFile(false);
    }
  };

  const toggleWebSearch = () => {
    setIsWebSearchActive(!isWebSearchActive);
  };

  useEffect(() => {
    initializeVoice();
  }, [initializeVoice]);

  useEffect(() => {
    const loadAssistants = async () => {
      try {
        const res = await fetch('https://siteaacess.ru/api/assistants');
        if (!res.ok) return;
        const data = (await res.json()) as AssistantOption[];
        console.log('ASSISTANTS RESPONSE:', data);
        setAssistants(data);
        const savedAssistantId = localStorage.getItem('assistantId');
        const fallbackAssistantId = savedAssistantId || data[0]?.id;
        if (fallbackAssistantId) {
          setChatState((prev: any) => ({
            ...prev,
            sessions: prev.sessions.map((s: any) =>
              s.id === prev.currentSessionId && !s.assistantId
                ? { ...s, assistantId: fallbackAssistantId }
                : s,
            ),
          }));
        }
      } catch (_) {}
    };
    loadAssistants();
  }, [setChatState]);

  const currentSession = getCurrentSession();

  const handleSpeak = (text: string) => {
    if (chatState.isSpeaking) {
      stopSpeaking();
    } else {
      speakMessage(text);
    }
  };

  const handleSelectAssistant = (assistantId: string) => {
    setChatState((prev: any) => ({
      ...prev,
      sessions: prev.sessions.map((s: any) =>
        s.id === prev.currentSessionId ? { ...s, assistantId } : s,
      ),
    }));
    try {
      localStorage.setItem('assistantId', assistantId);
    } catch (_) {}
  };

  return (
    <Layout
      sessions={chatState.sessions}
      currentSessionId={chatState.currentSessionId}
      showSettings={showSettings}
      isMobileMenuOpen={isMobileMenuOpen}
      voiceConfig={voiceConfig}
      isLoading={chatState.isLoading}
      error={chatState.error}
      hasRequested={chatState.hasRequested}
      isSpeaking={chatState.isSpeaking}
      currentSession={currentSession}
      isProcessingFile={isProcessingFile}
      isWebSearchActive={isWebSearchActive}
      assistants={assistants}
      onSelectSession={(id) =>
        setChatState((prev) => ({ ...prev, currentSessionId: id }))
      }
      onCreateSession={handleCreateSession}
      onDeleteSession={handleDeleteSession}
      onRenameSession={handleRenameSession}
      onToggleSettings={() => setShowSettings(!showSettings)}
      setVoiceConfig={setVoiceConfig}
      onCloseSettings={() => setShowSettings(false)}
      setIsMobileMenuOpen={setIsMobileMenuOpen}
      onExecuteCode={handleExecuteCode}
      onSendMessage={handleSendMessage}
      onUploadDocument={handleUploadDocument}
      onChangeModel={handleChangeModel}
      onSpeak={handleSpeak}
      onNavigateResponse={navigateResponse}
      onToggleWebSearch={toggleWebSearch}
      onSelectAssistant={handleSelectAssistant}
    />
  );
}

export default App;
