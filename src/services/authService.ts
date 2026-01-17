import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

export type UserRole = 'patient' | 'health_worker' | 'admin';

export interface UserProfile {
  id: string;
  auth_id: string;
  role: UserRole;
  language: string;
  created_at: string;
  updated_at: string;
}

export const authService = {
  /**
   * Sign up with email and password
   */
  async signUp(email: string, password: string, role: UserRole = 'patient'): Promise<{ success: boolean; error?: string }> {
    try {
      const redirectUrl = `${window.location.origin}/`;
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });

      if (error) throw error;

      // Create user profile after successful signup
      if (data.user) {
        const { error: profileError } = await supabase
          .from('users')
          .insert({
            auth_id: data.user.id,
            role: role,
            language: 'en',
          });

        if (profileError) {
          console.error('[AuthService] Profile creation error:', profileError);
        }
      }

      return { success: true };
    } catch (error) {
      console.error('[AuthService] Sign up error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sign up',
      };
    }
  },

  /**
   * Sign in with email and password
   */
  async signIn(email: string, password: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      return { success: true };
    } catch (error) {
      console.error('[AuthService] Sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sign in',
      };
    }
  },

  /**
   * Sign in anonymously (for patients without accounts)
   */
  async signInAnonymously(): Promise<{ success: boolean; error?: string }> {
    try {
      const { data, error } = await supabase.auth.signInAnonymously();

      if (error) throw error;

      // Create anonymous user profile
      if (data.user) {
        const { error: profileError } = await supabase
          .from('users')
          .insert({
            auth_id: data.user.id,
            role: 'patient',
            language: 'en',
          });

        if (profileError) {
          console.error('[AuthService] Anonymous profile creation error:', profileError);
        }
      }

      return { success: true };
    } catch (error) {
      console.error('[AuthService] Anonymous sign in error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sign in anonymously',
      };
    }
  },

  /**
   * Sign out
   */
  async signOut(): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('[AuthService] Sign out error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sign out',
      };
    }
  },

  /**
   * Get current session
   */
  async getSession(): Promise<{ session: Session | null; user: User | null }> {
    const { data: { session } } = await supabase.auth.getSession();
    return {
      session,
      user: session?.user ?? null,
    };
  },

  /**
   * Get current user's profile
   */
  async getUserProfile(): Promise<{ success: boolean; data?: UserProfile; error?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'Not authenticated' };
      }

      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('auth_id', user.id)
        .maybeSingle();

      if (error) throw error;

      return {
        success: true,
        data: data as UserProfile | undefined,
      };
    } catch (error) {
      console.error('[AuthService] Get profile error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get profile',
      };
    }
  },

  /**
   * Update user's language preference
   */
  async updateLanguage(language: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { success: false, error: 'Not authenticated' };
      }

      const { error } = await supabase
        .from('users')
        .update({ language })
        .eq('auth_id', user.id);

      if (error) throw error;

      return { success: true };
    } catch (error) {
      console.error('[AuthService] Update language error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update language',
      };
    }
  },

  /**
   * Check if user has a specific role
   */
  async hasRole(role: UserRole): Promise<boolean> {
    const { data } = await this.getUserProfile();
    return data?.role === role;
  },

  /**
   * Subscribe to auth state changes
   */
  onAuthStateChange(callback: (session: Session | null, user: User | null) => void) {
    return supabase.auth.onAuthStateChange((event, session) => {
      callback(session, session?.user ?? null);
    });
  },
};
