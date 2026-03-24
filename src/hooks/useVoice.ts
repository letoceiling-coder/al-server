import { useState, useCallback, useEffect } from 'react';
import { VoiceConfig } from '../types';

export function useVoice(setChatState: (updater: (prev: any) => any) => void) {
  const [voiceConfig, setVoiceConfig] = useState<VoiceConfig>({
    voice: null,
    pitch: 1,
    rate: 1,
    volume: 1,
  });

  useEffect(() => {
    const synth = window.speechSynthesis;

    const loadVoices = () => {
      const voices = synth.getVoices();
      // Prefer Russian voices first.
      const ruVoice =
        voices.find(
          (voice) =>
            voice.lang.toLowerCase().startsWith('ru') &&
            !voice.name.includes('Microsoft'),
        ) || voices.find((voice) => voice.lang.toLowerCase().startsWith('ru-'));

      const fallbackVoice = voices[0];
      const selectedVoice = ruVoice || fallbackVoice;

      if (selectedVoice) {
        setVoiceConfig((prev) => ({
          ...prev,
          voice: selectedVoice,
        }));
      }
    };

    loadVoices();
    synth.onvoiceschanged = loadVoices;

    return () => {
      synth.onvoiceschanged = null;
      synth.cancel();
      setChatState((prev) => ({ ...prev, isSpeaking: false }));
    };
  }, [setChatState]);

  const stopSpeaking = useCallback(() => {
    const synth = window.speechSynthesis;
    if (synth.speaking) {
      synth.pause();
      synth.cancel();
      setChatState((prev) => ({ ...prev, isSpeaking: false }));
    }
  }, [setChatState]);

  const speakMessage = useCallback(
    (text: string, language?: string) => {
      const synth = window.speechSynthesis;

      if (synth.speaking) {
        stopSpeaking();
        return;
      }

      const cleanText = text
        .replace(/```[\s\S]*?```/g, '')
        .replace(/\[.*?\]/g, '')
        .replace(/[*_~`]/g, '')
        .replace(/\n\n/g, '. ')
        .replace(/\n/g, ' ')
        .trim();

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'ru-RU';

      if (language) {
        const voices = synth.getVoices();
        const matchingVoice = voices.find((voice) =>
          voice.lang.startsWith(language),
        );
        if (matchingVoice) {
          utterance.voice = matchingVoice;
        } else if (voiceConfig.voice) {
          utterance.voice = voiceConfig.voice;
        }
      } else if (voiceConfig.voice) {
        utterance.voice = voiceConfig.voice;
      }

      utterance.pitch = voiceConfig.pitch;
      utterance.rate = voiceConfig.rate;
      utterance.volume = voiceConfig.volume;

      utterance.onstart = () => {
        setChatState((prev) => ({ ...prev, isSpeaking: true }));
      };

      utterance.onend = () => {
        setChatState((prev) => ({ ...prev, isSpeaking: false }));
      };

      utterance.onerror = (event) => {
        if (event.error !== 'interrupted') {
          console.error('Speech synthesis error:', event);
        }
        setChatState((prev) => ({ ...prev, isSpeaking: false }));
      };

      synth.speak(utterance);
    },
    [voiceConfig, setChatState, stopSpeaking],
  );

  const initializeVoice = useCallback(() => {}, []);

  return {
    voiceConfig,
    setVoiceConfig,
    initializeVoice,
    speakMessage,
    stopSpeaking,
  };
}
