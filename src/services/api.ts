import { ENV } from '@/config/env';
import { 
  APIResponse, 
  SymptomAssessmentRequest, 
  SymptomAssessmentResponse 
} from '@/types';

// Base API client with error handling
class APIClient {
  private baseUrl: string;
  private timeout: number;

  constructor() {
    this.baseUrl = ENV.API_BASE_URL;
    this.timeout = ENV.API_TIMEOUT;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<APIResponse<T>> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      return {
        success: true,
        data,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      clearTimeout(timeoutId);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
        timestamp: new Date().toISOString(),
      };
    }
  }

  // Symptom Assessment Endpoint (placeholder for AI integration)
  async assessSymptoms(
    request: SymptomAssessmentRequest
  ): Promise<APIResponse<SymptomAssessmentResponse>> {
    // TODO: Replace with actual API call when AI backend is ready
    console.log('[API] Symptom assessment requested:', request);
    
    // Simulated response for development
    return {
      success: true,
      data: {
        triage: {
          level: 'standard',
          recommendation: 'Based on your symptoms, we recommend consulting with a healthcare provider within the next few days.',
          nextSteps: [
            'Monitor your symptoms',
            'Stay hydrated',
            'Rest well',
            'Contact a doctor if symptoms worsen',
          ],
          shouldSeekCare: true,
        },
        possibleConditions: [],
        disclaimer: 'This is not a medical diagnosis. Please consult a healthcare professional for proper evaluation.',
      },
      timestamp: new Date().toISOString(),
    };
  }

  // Health check endpoint
  async healthCheck(): Promise<APIResponse<{ status: string }>> {
    return this.request('/health');
  }
}

export const apiClient = new APIClient();
