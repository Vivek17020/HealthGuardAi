import { supabase } from "@/integrations/supabase/client";

export interface AILog {
  id: string;
  session_id: string;
  detected_symptoms: string[];
  risk_flags: string[];
  reasoning_steps: string[];
  model_version: string;
  confidence_score: number | null;
  created_at: string;
}

export const aiLoggingService = {
  /**
   * Get AI logs for a specific triage session
   */
  async getLogsForSession(sessionId: string): Promise<{ success: boolean; data?: AILog[]; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('ai_logs')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return {
        success: true,
        data: (data || []) as AILog[],
      };
    } catch (error) {
      console.error('[AILoggingService] Get logs error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch AI logs',
      };
    }
  },

  /**
   * Get all AI logs for the current user's sessions
   */
  async getAllLogs(limit: number = 50): Promise<{ success: boolean; data?: AILog[]; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('ai_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return {
        success: true,
        data: (data || []) as AILog[],
      };
    } catch (error) {
      console.error('[AILoggingService] Get all logs error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch AI logs',
      };
    }
  },
};
