import { Globe, Users, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BiasAwareNoticeProps {
  variant?: 'default' | 'expanded';
  className?: string;
}

export function BiasAwareNotice({ variant = 'default', className }: BiasAwareNoticeProps) {
  if (variant === 'expanded') {
    return (
      <div className={cn(
        "rounded-lg border bg-muted/30 p-4 space-y-3",
        className
      )}>
        <div className="flex items-center gap-2 text-foreground font-medium">
          <Globe className="h-4 w-4" />
          <span>Language & Cultural Considerations</span>
        </div>
        
        <ul className="text-sm text-muted-foreground space-y-2">
          <li className="flex items-start gap-2">
            <Users className="h-4 w-4 flex-shrink-0 mt-0.5 text-primary" />
            <span>
              Health guidance may vary based on cultural context. Always consider 
              local healthcare practices and consult local providers.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <Globe className="h-4 w-4 flex-shrink-0 mt-0.5 text-primary" />
            <span>
              Translations are provided for accessibility. Medical terminology 
              may have different interpretations across regions.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5 text-primary" />
            <span>
              AI models may have limitations with regional dialects, 
              traditional symptom descriptions, or culture-specific conditions.
            </span>
          </li>
        </ul>
      </div>
    );
  }

  return (
    <div className={cn(
      "flex items-start gap-2 text-xs text-muted-foreground",
      className
    )}>
      <Globe className="h-3 w-3 flex-shrink-0 mt-0.5" />
      <p>
        AI guidance accounts for language diversity. Regional health practices 
        and interpretations may vary—consult local healthcare providers.
      </p>
    </div>
  );
}
