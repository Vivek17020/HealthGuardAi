import { Phone, AlertTriangle, MapPin, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface EmergencyEscalationProps {
  variant?: 'banner' | 'card' | 'inline';
  emergencyNumber?: string;
  className?: string;
}

export function EmergencyEscalation({ 
  variant = 'banner', 
  emergencyNumber = '911',
  className 
}: EmergencyEscalationProps) {
  const handleEmergencyCall = () => {
    window.location.href = `tel:${emergencyNumber}`;
  };

  if (variant === 'inline') {
    return (
      <div className={cn(
        "flex items-center gap-2 text-destructive font-medium",
        className
      )}>
        <AlertTriangle className="h-4 w-4" />
        <span>Emergency? Call {emergencyNumber} immediately</span>
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <Card className={cn("border-destructive/50 bg-destructive/5", className)}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Emergency Resources
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <EmergencyItem
              icon={Phone}
              title="Emergency Services"
              description={`Call ${emergencyNumber} for life-threatening emergencies`}
            />
            <EmergencyItem
              icon={MapPin}
              title="Nearest Hospital"
              description="Locate your nearest emergency room"
            />
            <EmergencyItem
              icon={Clock}
              title="Don't Wait"
              description="Severe symptoms require immediate professional care"
            />
          </div>
          
          <Button 
            variant="destructive" 
            className="w-full font-bold"
            onClick={handleEmergencyCall}
          >
            <Phone className="h-4 w-4 mr-2" />
            Call Emergency Services ({emergencyNumber})
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Banner variant (default)
  return (
    <div className={cn(
      "flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-lg border-2 border-destructive/30 bg-destructive/5 p-4",
      className
    )}>
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 flex-shrink-0 text-destructive mt-0.5" />
        <div>
          <p className="font-semibold text-destructive">Medical Emergency?</p>
          <p className="text-sm text-muted-foreground">
            If you're experiencing a medical emergency, don't use this app—call emergency services now.
          </p>
        </div>
      </div>
      <Button 
        variant="destructive" 
        size="sm"
        onClick={handleEmergencyCall}
        className="flex-shrink-0"
      >
        <Phone className="h-4 w-4 mr-1" />
        Call {emergencyNumber}
      </Button>
    </div>
  );
}

function EmergencyItem({ 
  icon: Icon, 
  title, 
  description 
}: { 
  icon: React.ElementType; 
  title: string; 
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="rounded-full bg-destructive/10 p-2">
        <Icon className="h-4 w-4 text-destructive" />
      </div>
      <div>
        <p className="font-medium text-sm">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
