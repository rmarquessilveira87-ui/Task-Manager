import React, { useState } from 'react';
import { Mic, Square, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useVoiceRecorder } from '@/hooks/use-voice-recorder';

interface VoiceRecorderProps {
  onRecordingComplete: (blob: Blob, mimeType: string) => void;
  isLoading?: boolean;
}

export function VoiceRecorder({ onRecordingComplete, isLoading }: VoiceRecorderProps) {
  const { isRecording, startRecording, stopRecording, audioBlob, error, mimeType } = useVoiceRecorder();

  // Quando parar de gravar e tiver o blob, avisa o pai
  React.useEffect(() => {
    if (audioBlob && !isRecording) {
      onRecordingComplete(audioBlob, mimeType);
    }
  }, [audioBlob, isRecording, mimeType, onRecordingComplete]);

  return (
    <div className="flex flex-col items-center justify-center space-y-4">
      <Button 
        size="lg" 
        variant={isRecording ? "destructive" : "default"}
        className={`rounded-full w-24 h-24 shadow-lg transition-all ${isRecording ? 'animate-pulse scale-110' : 'hover:scale-105'} ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
        onClick={isRecording ? stopRecording : startRecording}
        disabled={isLoading}
      >
        {isLoading ? (
          <Loader2 className="w-10 h-10 animate-spin" />
        ) : isRecording ? (
          <Square className="w-10 h-10" />
        ) : (
          <Mic className="w-10 h-10" />
        )}
      </Button>
      {isRecording && <p className="text-sm font-medium text-destructive animate-pulse">Gravando...</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
