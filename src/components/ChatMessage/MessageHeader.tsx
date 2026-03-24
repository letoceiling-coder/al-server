import React from 'react';
import { Globe } from 'lucide-react';

interface MessageHeaderProps {
  isBot: boolean;
  isVoice?: boolean;
  isSpeaking?: boolean;
  onSpeak?: (text: string) => void;
  language?: string;
  isWebSearch?: boolean;
}

export const MessageHeader: React.FC<MessageHeaderProps> = ({
  isBot,
  isVoice = false,
  isSpeaking = false,
  onSpeak: _onSpeak,
  language,
  isWebSearch = false,
}) => {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 text-xs text-[#00f3ff]/80">
        <span>{isBot ? 'AI Assistant' : 'You'}</span>
        {isVoice && <span>voice</span>}
        {language && (
          <span className="inline-flex items-center gap-1">
            <Globe className="w-3 h-3" />
            {language}
          </span>
        )}
        {isWebSearch && <span>web</span>}
      </div>
      {isBot && isSpeaking && <span className="text-xs text-[#00f3ff]/80">speaking</span>}
    </div>
  );
};