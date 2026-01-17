export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      ai_logs: {
        Row: {
          confidence_score: number | null
          created_at: string
          detected_symptoms: Json
          id: string
          model_version: string
          reasoning_steps: Json
          risk_flags: Json
          session_id: string | null
        }
        Insert: {
          confidence_score?: number | null
          created_at?: string
          detected_symptoms?: Json
          id?: string
          model_version?: string
          reasoning_steps?: Json
          risk_flags?: Json
          session_id?: string | null
        }
        Update: {
          confidence_score?: number | null
          created_at?: string
          detected_symptoms?: Json
          id?: string
          model_version?: string
          reasoning_steps?: Json
          risk_flags?: Json
          session_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_logs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "triage_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      chronic_conditions: {
        Row: {
          active: boolean
          condition_type: string
          created_at: string
          id: string
          last_reminder_at: string | null
          medication_name: string
          reminder_mode: Database["public"]["Enums"]["reminder_mode"]
          schedule_time: string
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          condition_type: string
          created_at?: string
          id?: string
          last_reminder_at?: string | null
          medication_name: string
          reminder_mode?: Database["public"]["Enums"]["reminder_mode"]
          schedule_time: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          condition_type?: string
          created_at?: string
          id?: string
          last_reminder_at?: string | null
          medication_name?: string
          reminder_mode?: Database["public"]["Enums"]["reminder_mode"]
          schedule_time?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chronic_conditions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      communication_logs: {
        Row: {
          communication_type: string
          created_at: string
          error_message: string | null
          id: string
          message_text: string
          parent_log_id: string | null
          phone_number: string
          provider: string
          provider_response: Json | null
          retry_count: number
          status: string
          updated_at: string
        }
        Insert: {
          communication_type: string
          created_at?: string
          error_message?: string | null
          id?: string
          message_text: string
          parent_log_id?: string | null
          phone_number: string
          provider?: string
          provider_response?: Json | null
          retry_count?: number
          status?: string
          updated_at?: string
        }
        Update: {
          communication_type?: string
          created_at?: string
          error_message?: string | null
          id?: string
          message_text?: string
          parent_log_id?: string | null
          phone_number?: string
          provider?: string
          provider_response?: Json | null
          retry_count?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "communication_logs_parent_log_id_fkey"
            columns: ["parent_log_id"]
            isOneToOne: false
            referencedRelation: "communication_logs"
            referencedColumns: ["id"]
          },
        ]
      }
      reminder_logs: {
        Row: {
          chronic_condition_id: string
          delivery_method: Database["public"]["Enums"]["reminder_mode"]
          error_message: string | null
          id: string
          sent_at: string
          status: string
        }
        Insert: {
          chronic_condition_id: string
          delivery_method: Database["public"]["Enums"]["reminder_mode"]
          error_message?: string | null
          id?: string
          sent_at?: string
          status?: string
        }
        Update: {
          chronic_condition_id?: string
          delivery_method?: Database["public"]["Enums"]["reminder_mode"]
          error_message?: string | null
          id?: string
          sent_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminder_logs_chronic_condition_id_fkey"
            columns: ["chronic_condition_id"]
            isOneToOne: false
            referencedRelation: "chronic_conditions"
            referencedColumns: ["id"]
          },
        ]
      }
      triage_sessions: {
        Row: {
          ai_explanation: string | null
          created_at: string
          id: string
          is_flagged: boolean | null
          language: string
          recommended_action: string | null
          symptoms_text: string
          urgency_level: string
          user_id: string | null
        }
        Insert: {
          ai_explanation?: string | null
          created_at?: string
          id?: string
          is_flagged?: boolean | null
          language?: string
          recommended_action?: string | null
          symptoms_text: string
          urgency_level: string
          user_id?: string | null
        }
        Update: {
          ai_explanation?: string | null
          created_at?: string
          id?: string
          is_flagged?: boolean | null
          language?: string
          recommended_action?: string | null
          symptoms_text?: string
          urgency_level?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "triage_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          auth_id: string | null
          created_at: string
          id: string
          language: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        Insert: {
          auth_id?: string | null
          created_at?: string
          id?: string
          language?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          auth_id?: string | null
          created_at?: string
          id?: string
          language?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_current_user_id: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "patient" | "health_worker" | "admin"
      reminder_mode: "sms" | "voice"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["patient", "health_worker", "admin"],
      reminder_mode: ["sms", "voice"],
    },
  },
} as const
