-- 1. Announcements: hide expired
DROP POLICY IF EXISTS "Authenticated can read announcements" ON public.announcements;
CREATE POLICY "Authenticated can read announcements"
ON public.announcements FOR SELECT TO authenticated
USING (
  is_pinned = true
  OR author_id = auth.uid()
  OR expires_at IS NULL
  OR expires_at > now()
);

-- 2. Messages: hide expired
DROP POLICY IF EXISTS "Témoins can read own messages" ON public.messages;
CREATE POLICY "Témoins can read own messages"
ON public.messages FOR SELECT TO authenticated
USING (
  ((sender_id = auth.uid()) OR (receiver_id = auth.uid()))
  AND is_temoin(auth.uid())
  AND expires_at > now()
);

DROP POLICY IF EXISTS "Match participants can read messages" ON public.dating_messages;
CREATE POLICY "Match participants can read messages"
ON public.dating_messages FOR SELECT TO authenticated
USING (
  expires_at > now()
  AND EXISTS (
    SELECT 1 FROM public.dating_matches m
    WHERE m.id = dating_messages.match_id
      AND (m.user_a = auth.uid() OR m.user_b = auth.uid())
  )
);

-- 3. Solution conversations: validate ownership chain
DROP POLICY IF EXISTS "System can create solution conversations" ON public.solution_conversations;
CREATE POLICY "Post author can create solution conversations"
ON public.solution_conversations FOR INSERT TO authenticated
WITH CHECK (
  post_author_id = auth.uid()
  AND helper_id <> auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.announcements a
    WHERE a.id = solution_conversations.announcement_id
      AND a.author_id = auth.uid()
  )
  AND EXISTS (
    SELECT 1 FROM public.comments c
    WHERE c.id = solution_conversations.comment_id
      AND c.announcement_id = solution_conversations.announcement_id
      AND c.author_id = solution_conversations.helper_id
  )
);

-- 4. Harden aya usage function against parameter tampering
CREATE OR REPLACE FUNCTION public.check_and_increment_aya_usage(p_user_id uuid, p_is_premium boolean, p_limit integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_current integer;
  v_allowed boolean;
  v_uid uuid;
  v_premium boolean;
  v_limit integer;
BEGIN
  v_uid := COALESCE(auth.uid(), p_user_id);
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'unauthenticated' USING ERRCODE = '42501';
  END IF;

  -- Never trust client-supplied limit / premium flag
  v_limit := LEAST(GREATEST(COALESCE(p_limit, 5), 1), 50);

  SELECT aya_messages_used, is_premium INTO v_current, v_premium
  FROM profiles
  WHERE user_id = v_uid
  FOR UPDATE;

  IF v_current IS NULL THEN
    RAISE EXCEPTION 'profile_not_found' USING ERRCODE = '22023';
  END IF;

  v_premium := COALESCE(v_premium, false);
  v_allowed := v_premium OR v_current < v_limit;

  IF v_allowed AND NOT v_premium THEN
    UPDATE profiles
    SET aya_messages_used = aya_messages_used + 1
    WHERE user_id = v_uid;
  END IF;

  RETURN jsonb_build_object(
    'allowed', v_allowed,
    'used', CASE WHEN v_allowed AND NOT v_premium THEN v_current + 1 ELSE v_current END,
    'remaining', CASE WHEN v_premium THEN -1 ELSE GREATEST(0, v_limit - v_current - 1) END
  );
END;
$function$;

-- 5. Remove execute on privileged maintenance function
REVOKE EXECUTE ON FUNCTION public.check_signup_spike() FROM authenticated;