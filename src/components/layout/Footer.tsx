import { AlertTriangle } from 'lucide-react';
import healthguardLogo from '@/assets/healthguard-logo.png';

export function Footer() {
  return (
    <footer className="mt-auto border-t bg-muted/30">
      <div className="container py-6">
        {/* Emergency Notice */}
        <div className="mb-6 flex items-start gap-3 rounded-lg border-2 border-destructive/30 bg-destructive/5 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-destructive" />
          <div className="space-y-1">
            <p className="font-semibold text-destructive">Emergency?</p>
            <p className="text-sm text-muted-foreground">
              If you have a medical emergency, call your local emergency services immediately.
            </p>
          </div>
        </div>

        {/* Footer Content */}
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-sm text-muted-foreground">
            HealthGuard AI is not a replacement for professional medical advice.
          </p>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Powered by</span>
            <img 
              src={healthguardLogo} 
              alt="HealthGuard AI" 
              className="h-5 w-5 object-contain"
            />
            <span className="font-medium text-foreground">HealthGuard AI</span>
          </div>
        </div>
      </div>

      {/* Safe area padding for mobile */}
      <div className="h-safe-bottom" />
    </footer>
  );
}
