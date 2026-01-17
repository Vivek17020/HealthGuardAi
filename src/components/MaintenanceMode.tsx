import { ENV } from '@/config/env';
import { AlertTriangle, Wrench } from 'lucide-react';

export function MaintenanceMode() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="mx-auto rounded-full bg-amber-100 dark:bg-amber-900/30 p-4 w-fit">
          <Wrench className="h-12 w-12 text-amber-600 dark:text-amber-400" />
        </div>
        
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">Under Maintenance</h1>
          <p className="text-muted-foreground">
            {ENV.APP_NAME} is currently undergoing scheduled maintenance. 
            We'll be back shortly.
          </p>
        </div>

        <div className="flex items-center justify-center gap-2 text-sm text-amber-600 dark:text-amber-400">
          <AlertTriangle className="h-4 w-4" />
          <span>Expected downtime: ~30 minutes</span>
        </div>

        <p className="text-xs text-muted-foreground">
          For emergencies, please contact your local emergency services.
        </p>
      </div>
    </div>
  );
}
