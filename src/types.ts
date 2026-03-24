export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  isVoice?: boolean;
  codeBlocks?: CodeBlock[];
  language?: string;
  alternatives?: string[];
  currentAlternativeIndex?: number;
  originalContent?: string;
  webSearch?: boolean;
  analysis?: string;
}

export interface CodeBlock {
  id: string;
  language: string;
  code: string;
  isExecuting?: boolean;
  output?: string;
  error?: string;
}

export interface ChatSession {
  id: string;
  name: string;
  createdAt: number;
  messages: Message[];
  model: AIModel;
  assistantId?: string;
  conversationId?: string;
  language?: string;
}

export interface ChatState {
  sessions: ChatSession[];
  currentSessionId: string;
  isLoading: boolean;
  error: string | null;
  isSpeaking: boolean;
  hasRequested: boolean;
}

export interface VoiceConfig {
  voice: SpeechSynthesisVoice | null;
  pitch: number;
  rate: number;
  volume: number;
}

export type AIModel = 'mistral' | 'llama3';

export const AI_MODELS: AIModel[] = ['mistral', 'llama3'];

export const MODEL_CATEGORIES = [
  {
    name: 'Ollama Models',
    models: ['mistral', 'llama3'] as AIModel[]
  }
];

export const MODEL_INFO: Record<AIModel, {
  name: string;
  description: string;
  capabilities: string[];
  bestFor: string[];
  tokenLimit: number;
  provider: string;
}> = {
  'mistral': {
    name: 'Mistral',
    description: 'Fast and efficient model for general conversation.',
    capabilities: ['Chat', 'Summarization', 'Code'],
    bestFor: ['Quick Answers', 'General Chat', 'Light Coding'],
    tokenLimit: 8192,
    provider: 'ollama'
  },
  'llama3': {
    name: 'Llama 3',
    description: 'Meta\'s powerful open model for complex tasks.',
    capabilities: ['Reasoning', 'Code', 'Creative Writing'],
    bestFor: ['Analysis', 'Coding', 'Long-form Content'],
    tokenLimit: 8192,
    provider: 'ollama'
  }
};

export type MistralModel = AIModel;

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'es', name: 'Spanish', nativeName: 'Español' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
  { code: 'de', name: 'German', nativeName: 'Deutsch' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский' },
  { code: 'zh', name: 'Chinese', nativeName: '中文' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語' },
  { code: 'ko', name: 'Korean', nativeName: '한국어' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska' },
  { code: 'fi', name: 'Finnish', nativeName: 'Suomi' },
  { code: 'no', name: 'Norwegian', nativeName: 'Norsk' },
  { code: 'da', name: 'Danish', nativeName: 'Dansk' },
  { code: 'cs', name: 'Czech', nativeName: 'Čeština' },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית' }
];
