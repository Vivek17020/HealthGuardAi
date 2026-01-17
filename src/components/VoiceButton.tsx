import { Mic, MicOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface VoiceButtonProps {
  isListening: boolean;
  isSupported: boolean;
  onStart: () => void;
  onStop: () => void;
  className?: string;
}

export function VoiceButton({
  isListening,
  isSupported,
  onStart,
  onStop,
  className,
}: VoiceButtonProps) {
  if (!isSupported) {
    return (
      <Button
        variant="secondary"
        size="icon-lg"
        disabled
        className={cn("opacity-50", className)}
        title="Voice input not supported"
      >
        <MicOff className="h-7 w-7" />
      </Button>
    );
  }

  return (
    <div className="relative">
      {/* Pulsing ring animation when listening */}
      {isListening && (
        <>
          <span className="absolute inset-0 rounded-full bg-accent/30 animate-pulse-ring" />
          <span className="absolute inset-0 rounded-full bg-accent/20 animate-pulse-ring [animation-delay:0.5s]" />
        </>
      )}
      
      <Button
        variant="voice"
        size="icon-lg"
        onClick={isListening ? onStop : onStart}
        className={cn(
          "relative z-10",
          isListening && "bg-destructive hover:bg-destructive/90",
          className
        )}
        aria-label={isListening ? "Stop listening" : "Start voice input"}
      >
        {isListening ? (
          <Loader2 className="h-7 w-7 animate-spin" />
        ) : (
          <Mic className="h-7 w-7" />
        )}
      </Button>
    </div>
  );
}
