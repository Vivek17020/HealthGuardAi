import { useState } from 'react';
import { Shield, Check, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

interface ConsentBannerProps {
  onAccept: () => void;
  className?: string;
}

export function ConsentBanner({ onAccept, className }: ConsentBannerProps) {
  const [understood, setUnderstood] = useState(false);

  return (
    <div className={cn(
      "rounded-xl border-2 border-primary/20 bg-card p-6 shadow-lg",
      className
    )}>
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-primary/10 p-3">
            <Shield className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">Before You Continue</h2>
            <p className="text-sm text-muted-foreground">
              Please review our responsible AI guidelines
            </p>
          </div>
        </div>

        <div className="space-y-3 rounded-lg bg-muted/50 p-4">
          <ConsentPoint>
            This AI tool provides <strong>general health information only</strong>
          </ConsentPoint>
          <ConsentPoint>
            It does <strong>not diagnose</strong> medical conditions
          </ConsentPoint>
          <ConsentPoint>
            It is <strong>not a replacement</strong> for professional medical advice
          </ConsentPoint>
          <ConsentPoint>
            For emergencies, <strong>call emergency services immediately</strong>
          </ConsentPoint>
          <ConsentPoint>
            Always <strong>consult a qualified healthcare provider</strong> for medical concerns
          </ConsentPoint>
        </div>

        <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20 p-3">
          <Info className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-amber-700 dark:text-amber-300">
            By continuing, you acknowledge that you understand these limitations 
            and agree to use this tool responsibly.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Checkbox
            id="consent"
            checked={understood}
            onCheckedChange={(checked) => setUnderstood(checked === true)}
          />
          <label 
            htmlFor="consent" 
            className="text-sm font-medium cursor-pointer select-none"
          >
            I understand that this AI does not provide medical diagnoses
          </label>
        </div>

        <Button 
          onClick={onAccept} 
          disabled={!understood}
          className="w-full"
          size="lg"
        >
          <Check className="h-4 w-4 mr-2" />
          I Understand, Continue
        </Button>
      </div>
    </div>
  );
}

function ConsentPoint({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <div className="rounded-full bg-primary/20 p-0.5 mt-1">
        <Check className="h-3 w-3 text-primary" />
      </div>
      <p className="text-sm">{children}</p>
    </div>
  );
}
