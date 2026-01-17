import { Bot, ShieldAlert, Stethoscope, Brain } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

interface AILimitationsNoticeProps {
  variant?: 'collapsed' | 'expanded' | 'minimal';
  className?: string;
}

export function AILimitationsNotice({ variant = 'collapsed', className }: AILimitationsNoticeProps) {
  const limitations = [
    {
      icon: ShieldAlert,
      title: 'No Diagnosis',
      description: 'This AI cannot diagnose medical conditions. Only qualified healthcare professionals can provide diagnoses after proper examination.',
    },
    {
      icon: Stethoscope,
      title: 'Not a Doctor Replacement',
      description: 'AI health guidance supplements but never replaces professional medical consultation, examination, and treatment.',
    },
    {
      icon: Brain,
      title: 'AI Limitations',
      description: 'AI may not recognize all symptoms, rare conditions, or context-specific factors that a healthcare provider would identify.',
    },
    {
      icon: Bot,
      title: 'Guidance Only',
      description: 'Information provided is for general educational purposes and health awareness, not personalized medical advice.',
    },
  ];

  if (variant === 'minimal') {
    return (
      <p className={cn("text-xs text-muted-foreground", className)}>
        <Bot className="inline h-3 w-3 mr-1" />
        AI provides guidance only—not diagnosis. See a doctor for medical concerns.
      </p>
    );
  }

  if (variant === 'expanded') {
    return (
      <div className={cn("space-y-4", className)}>
        <div className="flex items-center gap-2 font-medium">
          <Bot className="h-5 w-5 text-primary" />
          <span>Understanding AI Limitations</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {limitations.map((item, index) => (
            <LimitationCard key={index} {...item} />
          ))}
        </div>
      </div>
    );
  }

  // Collapsed (accordion) variant
  return (
    <Accordion type="single" collapsible className={className}>
      <AccordionItem value="limitations" className="border rounded-lg px-4">
        <AccordionTrigger className="hover:no-underline">
          <div className="flex items-center gap-2 text-sm">
            <Bot className="h-4 w-4 text-primary" />
            <span>AI Limitations & Responsible Use</span>
          </div>
        </AccordionTrigger>
        <AccordionContent>
          <div className="space-y-3 pb-2">
            {limitations.map((item, index) => (
              <div key={index} className="flex items-start gap-2">
                <item.icon className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

function LimitationCard({ 
  icon: Icon, 
  title, 
  description 
}: { 
  icon: React.ElementType; 
  title: string; 
  description: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border bg-card p-3">
      <div className="rounded-full bg-primary/10 p-2">
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div>
        <p className="font-medium text-sm">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
