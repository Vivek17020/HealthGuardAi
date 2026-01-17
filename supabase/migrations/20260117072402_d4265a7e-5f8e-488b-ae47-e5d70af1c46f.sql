-- Fix security warnings: Replace permissive policies with more restrictive ones

-- Drop the overly permissive policies
DROP POLICY IF EXISTS "Anyone can create triage sessions" ON public.triage_sessions;
DROP POLICY IF EXISTS "System can insert AI logs" ON public.ai_logs;
DROP POLICY IF EXISTS "System can insert reminder logs" ON public.reminder_logs;

-- Create more restrictive triage sessions insert policy
-- Allow authenticated users or anonymous with session-based data
CREATE POLICY "Authenticated users can create triage sessions"
    ON public.triage_sessions FOR INSERT
    WITH CHECK (
        -- Must either have a valid user_id matching current user, or be null for anonymous
        user_id IS NULL OR user_id = public.get_current_user_id()
    );

-- AI logs can only be inserted via service role (edge functions)
-- No client-side insert policy - edge functions use service role
CREATE POLICY "No direct AI log inserts"
    ON public.ai_logs FOR INSERT
    WITH CHECK (false);

-- Reminder logs can only be inserted via service role (edge functions)
CREATE POLICY "No direct reminder log inserts"
    ON public.reminder_logs FOR INSERT
    WITH CHECK (false);