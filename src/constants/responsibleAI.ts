/**
 * Responsible AI Constants
 * 
 * Centralized constants for AI safety messaging, disclaimers, and guidelines.
 * Use these throughout the application to ensure consistent compliance messaging.
 */

export const RESPONSIBLE_AI = {
  // Core disclaimers
  disclaimers: {
    short: "This tool provides general guidance only—not a medical diagnosis.",
    medium: "This AI provides general health guidance only. It does not diagnose conditions and is not a substitute for professional medical advice.",
    full: "This AI tool provides general health information for educational purposes only. It cannot diagnose medical conditions, prescribe treatments, or replace professional medical evaluation. Always consult a qualified healthcare provider for medical concerns. In emergencies, contact your local emergency services immediately.",
  },

  // Emergency messaging
  emergency: {
    notice: "If you are experiencing a medical emergency, call emergency services immediately.",
    callToAction: "Call Emergency Services",
    symptoms: [
      "Difficulty breathing or shortness of breath",
      "Chest pain or pressure",
      "Sudden numbness or weakness",
      "Severe bleeding that won't stop",
      "Loss of consciousness",
      "Sudden severe headache",
      "Signs of stroke (face drooping, arm weakness, speech difficulty)",
      "Severe allergic reactions",
    ],
  },

  // AI limitations statements
  limitations: {
    noDiagnosis: "This AI cannot diagnose medical conditions. Only qualified healthcare professionals can provide diagnoses.",
    notDoctor: "AI health guidance supplements but never replaces professional medical consultation.",
    aiLimitations: "AI may not recognize all symptoms, rare conditions, or context-specific factors.",
    guidanceOnly: "Information provided is for general educational purposes and health awareness only.",
  },

  // Bias-aware language
  biasAwareness: {
    cultural: "Health guidance may vary based on cultural context. Consider local healthcare practices.",
    language: "Translations are provided for accessibility. Medical terminology may vary across regions.",
    regional: "AI models may have limitations with regional dialects or culture-specific conditions.",
  },

  // Consent requirements
  consent: {
    acknowledgment: "I understand that this AI does not provide medical diagnoses",
    termsNotice: "By continuing, you acknowledge these limitations and agree to use this tool responsibly.",
  },

  // System prompts for AI (use in edge functions)
  systemPrompts: {
    triagePrefix: `IMPORTANT SAFETY RULES:
1. You are NOT a doctor and CANNOT diagnose conditions
2. Never claim certainty about any medical condition
3. Always recommend professional medical consultation
4. Immediately escalate any emergency symptoms
5. Use phrases like "may indicate", "could suggest", "consider consulting"
6. Never prescribe medications or specific treatments
7. Be culturally sensitive and avoid assumptions`,

    responseGuidelines: `RESPONSE GUIDELINES:
- Begin with empathy and acknowledgment
- Use clear, accessible language
- Avoid medical jargon unless explained
- Include relevant disclaimers naturally
- End with clear next-step recommendations
- Never make definitive diagnostic statements`,
  },

  // Footer and global notices
  footerNotice: "HealthGuard AI is not a replacement for professional medical advice.",
  
  // Urgency levels with appropriate messaging
  urgencyLevels: {
    emergency: {
      label: "Seek Emergency Care",
      message: "These symptoms may indicate a serious condition. Please seek emergency medical care immediately or call emergency services.",
    },
    urgent: {
      label: "See a Doctor Soon",
      message: "We recommend consulting a healthcare provider within 24-48 hours to evaluate these symptoms.",
    },
    routine: {
      label: "General Guidance",
      message: "These symptoms may benefit from professional evaluation. Consider scheduling an appointment with your healthcare provider.",
    },
    selfCare: {
      label: "Self-Care May Help",
      message: "These symptoms may respond to self-care measures. Monitor your condition and seek medical attention if symptoms worsen.",
    },
  },
} as const;

// Type helpers
export type UrgencyLevel = keyof typeof RESPONSIBLE_AI.urgencyLevels;
export type DisclaimerLength = keyof typeof RESPONSIBLE_AI.disclaimers;
