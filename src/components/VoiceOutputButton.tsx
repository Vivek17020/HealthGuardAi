import { Volume2, VolumeX, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface VoiceOutputButtonProps {
  isMuted: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  onToggleMute: () => void;
  className?: string;
}

export function VoiceOutputButton({
  isMuted,
  isPlaying,
  isLoading,
  onToggleMute,
  className = '',
}: VoiceOutputButtonProps) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            onClick={onToggleMute}
            className={`relative transition-all ${className}`}
            aria-label={isMuted ? 'Enable voice output' : 'Disable voice output'}
            aria-pressed={!isMuted}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : isMuted ? (
              <VolumeX className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            ) : (
              <Volume2 
                className={`h-4 w-4 ${isPlaying ? 'text-primary animate-pulse' : ''}`} 
                aria-hidden="true" 
              />
            )}
            
            {/* Visual indicator for playing state */}
            {isPlaying && !isMuted && (
              <span 
                className="absolute -top-1 -right-1 h-2 w-2 bg-primary rounded-full animate-ping"
                aria-hidden="true"
              />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>{isMuted ? 'Click to enable voice output' : 'Click to mute voice output'}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
