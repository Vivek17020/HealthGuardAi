import { useState, useCallback, useEffect } from 'react';
import { Language, LanguageOption } from '@/types';
import { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE, getLanguageByCode } from '@/config/languages';

const STORAGE_KEY = 'healthguard-language';

export function useLanguage() {
  const [currentLanguage, setCurrentLanguage] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored && SUPPORTED_LANGUAGES.some(l => l.code === stored)) {
        return stored as Language;
      }
    }
    return DEFAULT_LANGUAGE;
  });

  const changeLanguage = useCallback((code: Language) => {
    setCurrentLanguage(code);
    localStorage.setItem(STORAGE_KEY, code);
  }, []);

  const currentLanguageOption = getLanguageByCode(currentLanguage);

  useEffect(() => {
    document.documentElement.lang = currentLanguage;
  }, [currentLanguage]);

  return {
    currentLanguage,
    currentLanguageOption,
    changeLanguage,
    supportedLanguages: SUPPORTED_LANGUAGES,
  };
}
