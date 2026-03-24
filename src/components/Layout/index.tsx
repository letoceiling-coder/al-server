import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { MainContent } from './MainContent';
import { ChatSession, VoiceConfig, MistralModel } from '../../types';

interface LayoutProps {
  sessions: ChatSession[];
  currentSessionId: string;
  showSettings: boolean;
  isMobileMenuOpen: boolean;
  voiceConfig: VoiceConfig;
  isLoading: boolean;
  error: string | null;
  hasRequested: boolean;
  isSpeaking: boolean;
  currentSession: ChatSession;
  isProcessingFile: boolean;
  isWebSearchActive?: boolean;
  assistants: Array<{ id: string; name: string; role: string; model: string }>;
  onSelectSession: (id: string) => void;
  onCreateSession: (name: string) => void;
  onDeleteSession: (id: string) => void;
  onRenameSession: (id: string, name: string) => void;
  onToggleSettings: () => void;
  setVoiceConfig: React.Dispatch<React.SetStateAction<VoiceConfig>>;
  onCloseSettings: () => void;
  setIsMobileMenuOpen: (open: boolean) => void;
  onExecuteCode: (blockId: string, code: string) => void;
  onSendMessage: (message: string, isVoice?: boolean, isRegeneration?: boolean) => void;
  onUploadDocument: (file: File) => void;
  onChangeModel: (sessionId: string, model: MistralModel) => void;
  onSpeak: (text: string) => void;
  onNavigateResponse: (direction: 'prev' | 'next') => void;
  onToggleWebSearch?: () => void;
  onSelectAssistant: (assistantId: string) => void;
}

export const Layout: React.FC<LayoutProps> = ({
  sessions,
  currentSessionId,
  showSettings,
  isMobileMenuOpen,
  voiceConfig,
  isLoading,
  error,
  hasRequested,
  isSpeaking,
  currentSession,
  isProcessingFile,
  isWebSearchActive = false,
  assistants,
  onSelectSession,
  onCreateSession,
  onDeleteSession,
  onRenameSession,
  onToggleSettings,
  setVoiceConfig,
  onCloseSettings,
  setIsMobileMenuOpen,
  onExecuteCode,
  onSendMessage,
  onUploadDocument,
  onChangeModel,
  onSpeak,
  onNavigateResponse,
  onToggleWebSearch,
  onSelectAssistant
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleRegenerate = () => {
    const lastUserMessage = [...currentSession.messages]
      .reverse()
      .find(message => message.role === 'user');
    
    if (lastUserMessage) {
      onSendMessage(lastUserMessage.content, lastUserMessage.isVoice, true);
    }
  };

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="h-screen flex bg-[#0a0a1f] cyber-grid overflow-hidden">
      <Sidebar 
        sessions={sessions}
        currentSessionId={currentSessionId}
        isSidebarOpen={isSidebarOpen}
        toggleSidebar={toggleSidebar}
        onSelectSession={onSelectSession}
        onCreateSession={onCreateSession}
        onDeleteSession={onDeleteSession}
        onRenameSession={onRenameSession}
      />

      <MainContent 
        currentSession={currentSession}
        showSettings={showSettings}
        voiceConfig={voiceConfig}
        isLoading={isLoading}
        error={error}
        hasRequested={hasRequested}
        isSpeaking={isSpeaking}
        isProcessingFile={isProcessingFile}
        isWebSearchActive={isWebSearchActive}
        assistants={assistants}
        onToggleSettings={onToggleSettings}
        setVoiceConfig={setVoiceConfig}
        onCloseSettings={onCloseSettings}
        onExecuteCode={onExecuteCode}
        onSendMessage={onSendMessage}
        onUploadDocument={onUploadDocument}
        onChangeModel={(model) => onChangeModel(currentSession.id, model)}
        onSpeak={onSpeak}
        onRegenerate={handleRegenerate}
        onNavigateResponse={onNavigateResponse}
        onToggleWebSearch={onToggleWebSearch}
        onSelectAssistant={onSelectAssistant}
      />
    </div>
  );
};