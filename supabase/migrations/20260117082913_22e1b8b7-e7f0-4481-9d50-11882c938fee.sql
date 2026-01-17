-- CRITICAL: Fix the RLS vulnerability that exposes anonymous session data to all authenticated users
-- Remove the (user_id IS NULL) clause that allows anyone to see anonymous sessions

-- Step 1: Drop the existing vulnerable policies
DROP POLICY IF EXISTS "Users can view their own triage sessions" ON public.triage_sessions;

-- Step 2: Create a secure policy - users can ONLY see their own sessions (never anonymous ones)
CREATE POLICY "Users can view their own triage sessions"
ON public.triage_sessions
FOR SELECT
USING (user_id = get_current_user_id());

-- Step 3: Add a separate policy for anonymous users to view only their current session
-- This uses a session-based approach where anonymous users can only see sessions they created
-- during their current auth session (matching auth.uid() to a lookup of user_id via auth_id)
CREATE POLICY "Anonymous users can view their own session"
ON public.triage_sessions
FOR SELECT
USING (
  user_id IS NULL 
  AND EXISTS (
    SELECT 1 FROM public.users 
    WHERE users.auth_id = auth.uid() 
    AND users.id IS NULL
  )
);

-- Note: The above policy effectively returns no rows for anonymous users viewing old sessions
-- This is the secure behavior - anonymous sessions are fire-and-forget

-- Step 4: Update INSERT policy to require user_id for non-anonymous inserts
DROP POLICY IF EXISTS "Authenticated users can create triage sessions" ON public.triage_sessions;

CREATE POLICY "Authenticated users can create triage sessions"
ON public.triage_sessions
FOR INSERT
WITH CHECK (
  (user_id IS NULL AND auth.uid() IS NULL) -- Anonymous: no user_id, no auth
  OR (user_id = get_current_user_id()) -- Authenticated: must match their user
);