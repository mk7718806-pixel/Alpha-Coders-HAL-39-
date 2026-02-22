
import React, { useState, useRef, useEffect } from 'react';
import { Volume2, VolumeX, Play, Square, Loader2 } from 'lucide-react';
import { generateSpeech, decodeAudioBuffer } from '../services/geminiService';

interface VoicePlayerProps {
  text: string;
  language?: string;
  autoPlay?: boolean;
}

const VoicePlayer: React.FC<VoicePlayerProps> = ({ text, language = 'English', autoPlay = false }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  const initAudio = async () => {
    if (audioBuffer) return audioBuffer;
    
    setIsLoading(true);
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      
      const audioData = await generateSpeech(text);
      const buffer = await decodeAudioBuffer(audioData, audioContextRef.current);
      setAudioBuffer(buffer);
      return buffer;
    } catch (error) {
      console.error("Speech generation error:", error);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const handleTogglePlay = async () => {
    if (isPlaying) {
      sourceNodeRef.current?.stop();
      setIsPlaying(false);
      return;
    }

    const buffer = await initAudio();
    if (!buffer || !audioContextRef.current) return;

    const source = audioContextRef.current.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContextRef.current.destination);
    
    source.onended = () => {
      setIsPlaying(false);
    };

    source.start(0);
    sourceNodeRef.current = source;
    setIsPlaying(true);
  };

  useEffect(() => {
    if (autoPlay) {
      handleTogglePlay();
    }
    return () => {
      sourceNodeRef.current?.stop();
    };
  }, []);

  return (
    <div className="flex items-center space-x-3 bg-blue-600 hover:bg-blue-700 text-white px-6 py-4 rounded-2xl shadow-lg transition-all cursor-pointer group w-full sm:w-auto" onClick={handleTogglePlay}>
      {isLoading ? (
        <Loader2 className="w-6 h-6 animate-spin" />
      ) : isPlaying ? (
        <Square className="w-6 h-6 fill-current" />
      ) : (
        <Play className="w-6 h-6 fill-current" />
      )}
      <div className="flex flex-col items-start text-left">
        <span className="text-lg font-bold leading-tight">Listen in {language}</span>
        <span className="text-xs opacity-80">AI-generated audio guide</span>
      </div>
      <Volume2 className="w-5 h-5 ml-auto md:ml-4 opacity-50 group-hover:opacity-100 transition-opacity" />
    </div>
  );
};

export default VoicePlayer;
