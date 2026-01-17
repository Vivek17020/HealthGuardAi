import { supabase } from "@/integrations/supabase/client";

export interface TriageSession {
  id: string;
  user_id: string | null;
  symptoms_text: string;
  urgency_level: string;
  ai_explanation: string | null;
  recommended_action: string | null;
  language: string;
  is_flagged: boolean;
  created_at: string;
}

export interface TriageRequest {
  symptoms: string;
  language?: string;
  age?: number;
  gender?: string;
}

export interface TriageResult {
  id: string;
  urgency_level: string;
  explanation: string;
  recommended_action: string;
  language: string;
  timestamp: string;
}

// Using centralized Supabase client - no hardcoded keys needed

export const triageService = {
  /**
   * Submit symptoms for AI triage assessment
   */
  async assessSymptoms(request: TriageRequest): Promise<{ success: boolean; data?: TriageResult; error?: string }> {
    try {
      const response = await supabase.functions.invoke('triage', {
        body: {
          symptoms: request.symptoms,
          language: request.language || 'en',
          age: request.age,
          gender: request.gender,
        },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      if (!response.data?.success) {
        throw new Error(response.data?.error || 'Triage assessment failed');
      }

      return {
        success: true,
        data: response.data.data as TriageResult,
      };
    } catch (error) {
      console.error('[TriageService] Assessment error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to assess symptoms',
      };
    }
  },

  /**
   * Save a triage session to the database
   */
  async saveSession(session: {
    symptoms_text: string;
    urgency_level: string;
    ai_explanation?: string;
    recommended_action?: string;
    language?: string;
    is_flagged?: boolean;
  }): Promise<{ success: boolean; data?: TriageSession; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('triage_sessions')
        .insert({
          symptoms_text: session.symptoms_text,
          urgency_level: session.urgency_level,
          ai_explanation: session.ai_explanation || null,
          recommended_action: session.recommended_action || null,
          language: session.language || 'en',
          is_flagged: session.is_flagged || false,
          user_id: null, // Will be set by RLS if user is authenticated
        })
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: data as TriageSession,
      };
    } catch (error) {
      console.error('[TriageService] Save session error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to save triage session',
      };
    }
  },

  /**
   * Fetch triage history for the current user
   */
  async getHistory(limit: number = 20): Promise<{ success: boolean; data?: TriageSession[]; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('triage_sessions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return {
        success: true,
        data: (data || []) as TriageSession[],
      };
    } catch (error) {
      console.error('[TriageService] Get history error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch triage history',
      };
    }
  },

  /**
   * Get flagged sessions for health workers
   */
  async getFlaggedSessions(limit: number = 50): Promise<{ success: boolean; data?: TriageSession[]; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('triage_sessions')
        .select('*')
        .eq('is_flagged', true)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return {
        success: true,
        data: (data || []) as TriageSession[],
      };
    } catch (error) {
      console.error('[TriageService] Get flagged sessions error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch flagged sessions',
      };
    }
  },
};
