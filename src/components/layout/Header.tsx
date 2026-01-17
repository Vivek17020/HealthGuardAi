import { LanguageSelector } from '@/components/LanguageSelector';
import { useLanguage } from '@/hooks/useLanguage';
import { useTranslation } from '@/hooks/useTranslation';
import healthguardLogo from '@/assets/healthguard-logo.png';

export function Header() {
  const { currentLanguage, changeLanguage, supportedLanguages } = useLanguage();
  const { t } = useTranslation();

  return (
    <header className="sticky top-0 z-50 w-full border-b-2 border-border bg-background">
      <div className="container flex h-16 items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <img 
            src={healthguardLogo} 
            alt="HealthGuard AI" 
            className="h-10 w-10 object-contain"
          />
          <span className="font-display text-lg font-bold text-foreground">
            {t('appName')}
          </span>
        </div>

        {/* Language Selector */}
        <LanguageSelector
          currentLanguage={currentLanguage}
          languages={supportedLanguages}
          onLanguageChange={changeLanguage}
        />
      </div>
    </header>
  );
}
