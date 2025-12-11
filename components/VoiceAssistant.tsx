import React, { useState, useEffect } from 'react';
import { Mic, Volume2, Square } from 'lucide-react';
import { generateVoiceGuidance } from '../services/geminiService';

interface VoiceAssistantProps {
  textToSpeak?: string;
  triggerSpeak?: boolean;
  onSpeakComplete?: () => void;
  languageCode?: string;
}

const VoiceAssistant: React.FC<VoiceAssistantProps> = ({ 
  textToSpeak, 
  triggerSpeak, 
  onSpeakComplete,
  languageCode = 'en'
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [sourceNode, setSourceNode] = useState<AudioBufferSourceNode | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setAudioContext(new (window.AudioContext || (window as any).webkitAudioContext)());
  }, []);

  const stopAudio = () => {
    if (sourceNode) {
      sourceNode.stop();
      setSourceNode(null);
    }
    setIsPlaying(false);
  };

  const playText = async (text: string) => {
    if (!text || loading) return;
    
    stopAudio();
    setLoading(true);

    // Map language to voice names available in Gemini
    let voiceName = 'Kore';
    if (languageCode === 'hi') voiceName = 'Puck'; // Simplified mapping
    if (languageCode === 'mr') voiceName = 'Fenrir';

    const buffer = await generateVoiceGuidance(text, voiceName);
    setLoading(false);

    if (buffer && audioContext) {
      const source = audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContext.destination);
      source.onended = () => {
        setIsPlaying(false);
        if (onSpeakComplete) onSpeakComplete();
      };
      source.start(0);
      setSourceNode(source);
      setIsPlaying(true);
    }
  };

  useEffect(() => {
    if (triggerSpeak && textToSpeak) {
      playText(textToSpeak);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerSpeak, textToSpeak]);

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <div className="bg-emerald-600 rounded-full p-4 shadow-lg cursor-pointer hover:bg-emerald-700 transition-all flex items-center justify-center text-white"
           onClick={() => isPlaying ? stopAudio() : (textToSpeak && playText(textToSpeak))}>
        {loading ? (
          <div className="animate-spin h-6 w-6 border-2 border-white border-t-transparent rounded-full"></div>
        ) : isPlaying ? (
          <Square size={24} fill="currentColor" />
        ) : (
          <Volume2 size={24} />
        )}
      </div>
      {isPlaying && (
         <div className="absolute -top-12 right-0 bg-white px-3 py-1 rounded shadow text-xs font-medium text-emerald-800 whitespace-nowrap">
           Speaking...
         </div>
      )}
    </div>
  );
};

export default VoiceAssistant;
