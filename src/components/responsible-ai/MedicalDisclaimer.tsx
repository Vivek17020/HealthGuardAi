import { AlertTriangle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MedicalDisclaimerProps {
  variant?: 'default' | 'compact' | 'prominent';
  className?: string;
}

export function MedicalDisclaimer({ variant = 'default', className }: MedicalDisclaimerProps) {
  if (variant === 'compact') {
    return (
      <p className={cn("text-xs text-muted-foreground text-center", className)}>
        <Info className="inline h-3 w-3 mr-1" />
        This tool provides general health information only—not a medical diagnosis.
      </p>
    );
  }

  if (variant === 'prominent') {
    return (
      <div className={cn(
        "rounded-lg border-2 border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20 p-4",
        className
      )}>
        <div className="flex gap-3">
          <AlertTriangle className="h-5 w-5 flex-shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          <div className="space-y-2">
            <p className="font-semibold text-amber-800 dark:text-amber-200">
              Important Medical Disclaimer
            </p>
            <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1 list-disc list-inside">
              <li>This AI tool does <strong>not</strong> diagnose medical conditions</li>
              <li>It is <strong>not</strong> a replacement for professional medical advice</li>
              <li>Always consult a qualified healthcare provider for medical concerns</li>
              <li>In emergencies, contact your local emergency services immediately</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      "flex items-start gap-2 rounded-md bg-muted/50 p-3 text-sm text-muted-foreground",
      className
    )}>
      <Info className="h-4 w-4 flex-shrink-0 mt-0.5" />
      <p>
        This AI provides general health guidance only. It does not diagnose conditions 
        and is not a substitute for professional medical advice. Always consult a 
        healthcare provider for medical concerns.
      </p>
    </div>
  );
}
