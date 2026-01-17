import { useLanguage } from './useLanguage';
import { translations } from '@/config/languages';

export function useTranslation() {
  const { currentLanguage } = useLanguage();
  
  const t = (key: string): string => {
    return translations[currentLanguage]?.[key] || translations['en'][key] || key;
  };
  
  return { t, currentLanguage };
}