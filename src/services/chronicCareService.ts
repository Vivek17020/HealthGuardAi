import { supabase } from "@/integrations/supabase/client";

export interface ChronicCondition {
  id: string;
  user_id: string;
  condition_type: string;
  medication_name: string;
  schedule_time: string;
  reminder_mode: 'sms' | 'voice';
  active: boolean;
  last_reminder_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateConditionRequest {
  condition_type: string;
  medication_name: string;
  schedule_time: string;
  reminder_mode: 'sms' | 'voice';
}

export interface ReminderLog {
  id: string;
  chronic_condition_id: string;
  sent_at: string;
  status: string;
  delivery_method: 'sms' | 'voice';
  error_message: string | null;
}

// Using centralized Supabase client - no hardcoded keys needed

export const chronicCareService = {
  /**
   * Create a new chronic condition care plan
   */
  async createCondition(request: CreateConditionRequest): Promise<{ success: boolean; data?: ChronicCondition; error?: string }> {
    try {
      // First get the current user's internal ID
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        throw new Error('User must be authenticated to create a care plan');
      }

      // Get or create the user profile
      let { data: userProfile } = await supabase
        .from('users')
        .select('id')
        .eq('auth_id', userData.user.id)
        .maybeSingle();

      if (!userProfile) {
        // Create user profile if it doesn't exist
        const { data: newProfile, error: profileError } = await supabase
          .from('users')
          .insert({ auth_id: userData.user.id, role: 'patient' })
          .select('id')
          .single();

        if (profileError) throw profileError;
        userProfile = newProfile;
      }

      const { data, error } = await supabase
        .from('chronic_conditions')
        .insert({
          user_id: userProfile.id,
          condition_type: request.condition_type,
          medication_name: request.medication_name,
          schedule_time: request.schedule_time,
          reminder_mode: request.reminder_mode,
          active: true,
        })
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        data: data as ChronicCondition,
      };
    } catch (error) {
      console.error('[ChronicCareService] Create condition error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create care plan',
      };
    }
  },

  /**
   * Get all chronic conditions for the current user
   */
  async getConditions(): Promise<{ success: boolean; data?: ChronicCondition[]; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('chronic_conditions')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      return {
        success: true,
        data: (data || []) as ChronicCondition[],
      };
    } catch (error) {
      console.error('[ChronicCareService] Get conditions error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch conditions',
      };
    }
  },

  /**
   * Update a chronic condition
   */
  async updateCondition(id: string, updates: Partial<ChronicCondition>): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('chronic_conditions')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      return { success: true };
    } catch (error) {
      console.error('[ChronicCareService] Update condition error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update condition',
      };
    }
  },

  /**
   * Toggle active status of a condition
   */
  async toggleActive(id: string, active: boolean): Promise<{ success: boolean; error?: string }> {
    return this.updateCondition(id, { active });
  },

  /**
   * Delete a chronic condition
   */
  async deleteCondition(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('chronic_conditions')
        .delete()
        .eq('id', id);

      if (error) throw error;

      return { success: true };
    } catch (error) {
      console.error('[ChronicCareService] Delete condition error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete condition',
      };
    }
  },

  /**
   * Get reminder logs for a condition
   */
  async getReminderLogs(conditionId?: string, limit: number = 50): Promise<{ success: boolean; data?: ReminderLog[]; error?: string }> {
    try {
      let query = supabase
        .from('reminder_logs')
        .select('*')
        .order('sent_at', { ascending: false })
        .limit(limit);

      if (conditionId) {
        query = query.eq('chronic_condition_id', conditionId);
      }

      const { data, error } = await query;

      if (error) throw error;

      return {
        success: true,
        data: (data || []) as ReminderLog[],
      };
    } catch (error) {
      console.error('[ChronicCareService] Get reminder logs error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch reminder logs',
      };
    }
  },

  /**
   * Trigger a reminder via edge function
   */
  async triggerReminder(conditionId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const response = await supabase.functions.invoke('process-reminders', {
        body: { action: 'trigger', conditionId },
      });

      if (response.error) throw response.error;

      return { success: true };
    } catch (error) {
      console.error('[ChronicCareService] Trigger reminder error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to trigger reminder',
      };
    }
  },
};
