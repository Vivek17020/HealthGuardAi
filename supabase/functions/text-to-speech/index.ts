import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Language to voice mapping for natural-sounding TTS
const LANGUAGE_VOICES: Record<string, { voiceId: string; name: string }> = {
  en: { voiceId: "EXAVITQu4vr4xnSDxMaL", name: "Sarah" },
  es: { voiceId: "XrExE9yKIg1WjnnlVkGX", name: "Matilda" },
  fr: { voiceId: "pFZP5JQG7iQjIQuC4Bku", name: "Lily" },
  de: { voiceId: "onwK4e9ZLuTAKqWW03F9", name: "Daniel" },
  it: { voiceId: "cgSgspJ2msm6clMCkdW9", name: "Jessica" },
  pt: { voiceId: "TX3LPaxmHKxFdv7VOQHJ", name: "Liam" },
  hi: { voiceId: "pFZP5JQG7iQjIQuC4Bku", name: "Lily" },
  zh: { voiceId: "Xb7hH8MSUJpSbSDYk0k2", name: "Alice" },
  ja: { voiceId: "Xb7hH8MSUJpSbSDYk0k2", name: "Alice" },
  ko: { voiceId: "Xb7hH8MSUJpSbSDYk0k2", name: "Alice" },
  ar: { voiceId: "onwK4e9ZLuTAKqWW03F9", name: "Daniel" },
  ru: { voiceId: "JBFqnCBsd6RMkjVDRZzb", name: "George" },
  bn: { voiceId: "pFZP5JQG7iQjIQuC4Bku", name: "Lily" },
  ta: { voiceId: "pFZP5JQG7iQjIQuC4Bku", name: "Lily" },
  te: { voiceId: "pFZP5JQG7iQjIQuC4Bku", name: "Lily" },
  mr: { voiceId: "pFZP5JQG7iQjIQuC4Bku", name: "Lily" },
  vi: { voiceId: "Xb7hH8MSUJpSbSDYk0k2", name: "Alice" },
  th: { voiceId: "Xb7hH8MSUJpSbSDYk0k2", name: "Alice" },
  tr: { voiceId: "onwK4e9ZLuTAKqWW03F9", name: "Daniel" },
  pl: { voiceId: "JBFqnCBsd6RMkjVDRZzb", name: "George" },
};

// In-memory key health tracking (resets on cold start)
interface KeyHealth {
  unavailableUntil: number;
  consecutiveFailures: number;
}

const keyHealthMap = new Map<number, KeyHealth>();

// Cooldown period for failed keys (30 seconds)
const KEY_COOLDOWN_MS = 30000;
// Max consecutive failures before longer cooldown
const MAX_CONSECUTIVE_FAILURES = 3;
const EXTENDED_COOLDOWN_MS = 120000;

function getApiKeys(): string[] {
  const keys: string[] = [];
  
  // Load keys from environment variables
  const key1 = Deno.env.get('ELEVENLABS_API_KEY_1');
  const key2 = Deno.env.get('ELEVENLABS_API_KEY_2');
  const key3 = Deno.env.get('ELEVENLABS_API_KEY_3');
  // Fallback to legacy single key
  const legacyKey = Deno.env.get('ELEVENLABS_API_KEY');
  
  if (key1) keys.push(key1);
  if (key2) keys.push(key2);
  if (key3) keys.push(key3);
  if (legacyKey && !keys.includes(legacyKey)) keys.push(legacyKey);
  
  return keys;
}

function isKeyAvailable(keyIndex: number): boolean {
  const health = keyHealthMap.get(keyIndex);
  if (!health) return true;
  return Date.now() >= health.unavailableUntil;
}

function markKeyFailed(keyIndex: number): void {
  const health = keyHealthMap.get(keyIndex) || { unavailableUntil: 0, consecutiveFailures: 0 };
  health.consecutiveFailures++;
  
  // Use extended cooldown if too many consecutive failures
  const cooldown = health.consecutiveFailures >= MAX_CONSECUTIVE_FAILURES 
    ? EXTENDED_COOLDOWN_MS 
    : KEY_COOLDOWN_MS;
  
  health.unavailableUntil = Date.now() + cooldown;
  keyHealthMap.set(keyIndex, health);
  
  console.log(`[TTS] Key ${keyIndex + 1} marked unavailable for ${cooldown / 1000}s (failures: ${health.consecutiveFailures})`);
}

function markKeyHealthy(keyIndex: number): void {
  keyHealthMap.delete(keyIndex);
  console.log(`[TTS] Key ${keyIndex + 1} marked healthy`);
}

function isRetryableError(status: number): boolean {
  // 401: Unauthorized, 403: Forbidden, 429: Rate limit, 5xx: Server errors
  return status === 401 || status === 403 || status === 429 || status >= 500;
}

async function attemptTTSRequest(
  apiKey: string,
  voiceId: string,
  text: string,
  signal: AbortSignal
): Promise<Response> {
  return await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_multilingual_v2',
        voice_settings: {
          stability: 0.6,
          similarity_boost: 0.75,
          style: 0.3,
          use_speaker_boost: true,
          speed: 0.95,
        },
      }),
      signal,
    }
  );
}

serve(async (req) => {
  console.log('[TTS] Incoming request:', req.method);

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ success: false, error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  try {
    const { text, language = 'en' } = await req.json();

    if (!text || typeof text !== 'string') {
      return new Response(
        JSON.stringify({ success: false, error: 'Text is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const apiKeys = getApiKeys();
    
    if (apiKeys.length === 0) {
      console.error('[TTS] No API keys configured');
      return new Response(
        JSON.stringify({ success: false, error: 'Voice service not configured' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Limit text length (5000 chars max)
    const truncatedText = text.slice(0, 5000);

    // Get language-appropriate voice
    const voice = LANGUAGE_VOICES[language] || LANGUAGE_VOICES['en'];
    console.log(`[TTS] Using voice ${voice.name} for language: ${language}`);
    console.log(`[TTS] ${apiKeys.length} API keys available`);

    let lastError: string = '';
    let allKeysFailed = true;

    // Try each available key
    for (let keyIndex = 0; keyIndex < apiKeys.length; keyIndex++) {
      // Skip keys that are temporarily unavailable
      if (!isKeyAvailable(keyIndex)) {
        console.log(`[TTS] Key ${keyIndex + 1} is cooling down, skipping`);
        continue;
      }

      const apiKey = apiKeys[keyIndex];
      
      try {
        console.log(`[TTS] Attempting with key ${keyIndex + 1}/${apiKeys.length}`);
        
        // Create abort controller for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

        const response = await attemptTTSRequest(
          apiKey,
          voice.voiceId,
          truncatedText,
          controller.signal
        );

        clearTimeout(timeoutId);

        if (response.ok) {
          // Success! Mark key as healthy and return audio
          markKeyHealthy(keyIndex);
          const audioBuffer = await response.arrayBuffer();
          console.log(`[TTS] Success with key ${keyIndex + 1}, audio size: ${audioBuffer.byteLength}`);

          return new Response(audioBuffer, {
            headers: {
              ...corsHeaders,
              'Content-Type': 'audio/mpeg',
            },
          });
        }

        // Request failed - check if retryable
        const errorText = await response.text();
        console.error(`[TTS] Key ${keyIndex + 1} failed with status ${response.status}`);
        
        if (isRetryableError(response.status)) {
          markKeyFailed(keyIndex);
          lastError = `API error: ${response.status}`;
          
          // Special handling for rate limits
          if (response.status === 429) {
            lastError = 'Rate limit exceeded';
          }
          
          continue; // Try next key
        } else {
          // Non-retryable error (e.g., 400 bad request)
          lastError = errorText || `API error: ${response.status}`;
          allKeysFailed = false;
          break;
        }

      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        console.error(`[TTS] Key ${keyIndex + 1} error:`, errorMessage);
        
        // Handle timeout or network errors
        if (err instanceof Error && err.name === 'AbortError') {
          lastError = 'Request timeout';
          markKeyFailed(keyIndex);
        } else {
          lastError = 'Network error';
          markKeyFailed(keyIndex);
        }
        
        continue; // Try next key
      }
    }

    // All keys exhausted or non-retryable error
    if (allKeysFailed) {
      console.error('[TTS] All API keys exhausted');
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Voice service temporarily unavailable. Please try again later.',
          retryable: true
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Non-retryable error
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: lastError || 'Failed to generate speech'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[TTS] Unexpected error:', error instanceof Error ? error.message : 'Unknown');
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: 'An unexpected error occurred'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
