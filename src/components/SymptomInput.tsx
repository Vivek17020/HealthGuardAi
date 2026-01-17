import { useState } from 'react';
import { Send, Keyboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { VoiceButton } from './VoiceButton';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import { Language } from '@/types';
import { cn } from '@/lib/utils';
import { validateSymptomInput } from '@/lib/validations';

interface SymptomInputProps {
  language: Language;
  onSubmit: (text: string) => void;
}

export function SymptomInput({ language, onSubmit }: SymptomInputProps) {
  const [textInput, setTextInput] = useState('');
  const [inputMode, setInputMode] = useState<'voice' | 'text'>('voice');
  const [validationError, setValidationError] = useState<string | null>(null);
  
  const voice = useVoiceInput(language);

  const displayText = inputMode === 'voice' ? voice.transcript : textInput;
  const hasContent = displayText.trim().length > 0;

  const handleSubmit = () => {
    if (hasContent) {
      const validation = validateSymptomInput(displayText.trim());
      if (!validation.success) {
        setValidationError(validation.error || 'Invalid input');
        return;
      }
      setValidationError(null);
      onSubmit(displayText.trim());
      setTextInput('');
      voice.clearTranscript();
    }
  };

  return (
    <Card variant="feature" className="overflow-hidden">
      <CardContent className="p-6 space-y-6">
        {/* Mode Toggle */}
        <div className="flex gap-2">
          <Button
            variant={inputMode === 'voice' ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setInputMode('voice');
              setTextInput(''); // Clear text when switching to voice
              setValidationError(null);
            }}
            className="flex-1"
          >
            <span className="flex items-center gap-2">
              🎤 Voice
            </span>
          </Button>
          <Button
            variant={inputMode === 'text' ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setInputMode('text');
              voice.clearTranscript(); // Clear voice transcript when switching to text
              setValidationError(null);
            }}
            className="flex-1"
          >
            <Keyboard className="h-4 w-4 mr-2" />
            Type
          </Button>
        </div>

        {/* Input Area */}
        <div className="min-h-[120px] rounded-lg border-2 border-dashed border-primary/30 bg-background/50 p-4">
          {inputMode === 'voice' ? (
            <div className="flex flex-col items-center justify-center h-full space-y-4">
              {voice.transcript ? (
                <p className="text-lg text-center text-foreground animate-fade-in">
                  "{voice.transcript}"
                </p>
              ) : (
                <p className="text-muted-foreground text-center">
                  {voice.isListening 
                    ? "Listening... Speak now" 
                    : "Tap the microphone to describe your symptoms"}
                </p>
              )}
              
              <VoiceButton
                isListening={voice.isListening}
                isSupported={voice.isSupported}
                onStart={voice.startListening}
                onStop={voice.stopListening}
              />

              {voice.error && (
                <p className="text-sm text-destructive">{voice.error}</p>
              )}
            </div>
          ) : (
            <textarea
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Type your symptoms here... (e.g., 'I have a headache and fever')"
              className="w-full h-full min-h-[100px] bg-transparent resize-none text-lg focus:outline-none placeholder:text-muted-foreground"
              aria-label="Symptom input"
            />
          )}
        </div>

        {/* Validation Error */}
        {validationError && (
          <p className="text-sm text-destructive text-center">{validationError}</p>
        )}

        {/* Submit Button */}
        <Button
          variant="hero"
          size="lg"
          onClick={handleSubmit}
          disabled={!hasContent}
          className="w-full"
        >
          <Send className="h-5 w-5 mr-2" />
          Get Health Guidance
        </Button>

        {/* Disclaimer */}
        <p className="text-xs text-muted-foreground text-center">
          This tool provides general guidance only and is not a medical diagnosis.
        </p>
      </CardContent>
    </Card>
  );
}
