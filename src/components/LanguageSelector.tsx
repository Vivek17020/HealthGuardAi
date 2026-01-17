import { Globe, ChevronDown, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Language, LanguageOption } from '@/types';

interface LanguageSelectorProps {
  currentLanguage: Language;
  languages: LanguageOption[];
  onLanguageChange: (code: Language) => void;
}

export function LanguageSelector({
  currentLanguage,
  languages,
  onLanguageChange,
}: LanguageSelectorProps) {
  const currentLang = languages.find(l => l.code === currentLanguage);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          size="default" 
          className="gap-2 min-w-[140px] h-12 text-base font-medium border-2"
        >
          <Globe className="h-5 w-5 text-primary" />
          <span className="hidden sm:inline">{currentLang?.nativeName}</span>
          <span className="sm:hidden">{currentLang?.flag}</span>
          <ChevronDown className="h-4 w-4 opacity-50 ml-auto" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="end" 
        className="w-56 bg-background border-2 border-border shadow-lg z-50"
      >
        {languages.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => onLanguageChange(lang.code)}
            className={`flex items-center gap-3 cursor-pointer py-3 px-4 text-base ${
              lang.code === currentLanguage ? 'bg-primary/10 text-primary' : ''
            }`}
          >
            <span className="text-xl">{lang.flag}</span>
            <div className="flex flex-col flex-1">
              <span className="font-semibold">{lang.nativeName}</span>
              <span className="text-sm text-muted-foreground">{lang.name}</span>
            </div>
            {lang.code === currentLanguage && (
              <Check className="h-5 w-5 text-primary" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
