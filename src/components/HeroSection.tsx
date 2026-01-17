import { ShieldCheck, Mic, Globe, Activity, Stethoscope, HeartPulse } from 'lucide-react';
import { Button } from './ui/button';
import { useTranslation } from '@/hooks/useTranslation';

interface HeroSectionProps {
  onCheckSymptoms?: () => void;
  onManageChronicCare?: () => void;
}

export function HeroSection({ onCheckSymptoms, onManageChronicCare }: HeroSectionProps) {
  const { t } = useTranslation();

  return (
    <section className="container py-10 md:py-16 space-y-10">
      {/* Hero Text */}
      <div className="text-center space-y-6 animate-fade-in">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-5 py-2 text-base font-medium text-primary">
          <ShieldCheck className="h-5 w-5" />
          <span>{t('trustedCompanion')}</span>
        </div>
        
        <h1 className="font-display text-3xl md:text-4xl lg:text-5xl font-bold text-foreground text-balance leading-tight">
          {t('heroTitle')}{' '}
          <span className="text-primary">{t('heroTitleHighlight')}</span>
        </h1>
        
        <p className="mx-auto max-w-2xl text-xl md:text-2xl text-muted-foreground text-balance leading-relaxed">
          {t('heroDescription')}
        </p>
      </div>

      {/* Key Features - High Contrast Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 animate-slide-up [animation-delay:100ms]">
        <div className="flex items-center gap-4 p-5 rounded-xl bg-accent/50 border-2 border-accent">
          <div className="flex-shrink-0 w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
            <Mic className="h-7 w-7 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-lg text-foreground">{t('voiceGuidance')}</h3>
            <p className="text-muted-foreground">{t('voiceGuidanceDesc')}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4 p-5 rounded-xl bg-accent/50 border-2 border-accent">
          <div className="flex-shrink-0 w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
            <Globe className="h-7 w-7 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-lg text-foreground">{t('localLanguage')}</h3>
            <p className="text-muted-foreground">{t('localLanguageDesc')}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4 p-5 rounded-xl bg-accent/50 border-2 border-accent">
          <div className="flex-shrink-0 w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
            <Activity className="h-7 w-7 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-lg text-foreground">{t('earlyDetection')}</h3>
            <p className="text-muted-foreground">{t('earlyDetectionDesc')}</p>
          </div>
        </div>
      </div>

      {/* Main Action Buttons - Extra Large for Accessibility */}
      <div className="flex flex-col sm:flex-row gap-4 md:gap-6 justify-center animate-slide-up [animation-delay:200ms]">
        <Button
          size="xl"
          variant="hero"
          onClick={onCheckSymptoms}
          className="w-full sm:w-auto min-w-[280px] h-20 text-xl md:text-2xl font-bold gap-4 rounded-2xl shadow-lg hover:shadow-xl transition-shadow"
        >
          <Stethoscope className="h-8 w-8" />
          {t('checkSymptoms')}
        </Button>
        
        <Button
          size="xl"
          variant="outline"
          onClick={onManageChronicCare}
          className="w-full sm:w-auto min-w-[280px] h-20 text-xl md:text-2xl font-bold gap-4 rounded-2xl border-3 hover:bg-primary/5 transition-colors"
        >
          <HeartPulse className="h-8 w-8" />
          {t('manageChronicCare')}
        </Button>
      </div>

      {/* Accessibility Note */}
      <p className="text-center text-muted-foreground text-lg animate-fade-in [animation-delay:300ms]">
        {t('accessibilityNote')}
      </p>
    </section>
  );
}
