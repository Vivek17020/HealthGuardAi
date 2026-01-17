import { useState, useEffect, useCallback } from 'react';

const CONSENT_KEY = 'responsible-ai-consent-acknowledged';
const CONSENT_VERSION = '1.0'; // Increment to require re-consent

interface ConsentState {
  hasConsented: boolean;
  consentTimestamp: string | null;
  consentVersion: string | null;
}

export function useResponsibleAIConsent() {
  const [consentState, setConsentState] = useState<ConsentState>({
    hasConsented: false,
    consentTimestamp: null,
    consentVersion: null,
  });

  useEffect(() => {
    // Check for existing consent
    const storedConsent = localStorage.getItem(CONSENT_KEY);
    if (storedConsent) {
      try {
        const parsed = JSON.parse(storedConsent);
        // Verify consent version matches current version
        if (parsed.version === CONSENT_VERSION) {
          setConsentState({
            hasConsented: true,
            consentTimestamp: parsed.timestamp,
            consentVersion: parsed.version,
          });
        } else {
          // Version mismatch - require re-consent
          localStorage.removeItem(CONSENT_KEY);
        }
      } catch {
        localStorage.removeItem(CONSENT_KEY);
      }
    }
  }, []);

  const grantConsent = useCallback(() => {
    const timestamp = new Date().toISOString();
    const consentData = {
      version: CONSENT_VERSION,
      timestamp,
    };
    
    localStorage.setItem(CONSENT_KEY, JSON.stringify(consentData));
    setConsentState({
      hasConsented: true,
      consentTimestamp: timestamp,
      consentVersion: CONSENT_VERSION,
    });
  }, []);

  const revokeConsent = useCallback(() => {
    localStorage.removeItem(CONSENT_KEY);
    setConsentState({
      hasConsented: false,
      consentTimestamp: null,
      consentVersion: null,
    });
  }, []);

  return {
    ...consentState,
    grantConsent,
    revokeConsent,
    currentVersion: CONSENT_VERSION,
  };
}
