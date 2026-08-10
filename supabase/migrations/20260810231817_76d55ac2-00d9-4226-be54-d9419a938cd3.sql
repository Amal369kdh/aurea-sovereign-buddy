-- 1. Partners: restrict policies to authenticated role only
DROP POLICY IF EXISTS "Authenticated can read active partners" ON public.partners;
CREATE POLICY "Authenticated can read active partners"
ON public.partners FOR SELECT TO authenticated
USING (is_active = true);

DROP POLICY IF EXISTS "Admins can manage partners" ON public.partners;
CREATE POLICY "Admins can manage partners"
ON public.partners FOR ALL TO authenticated
USING (public.is_admin(auth.uid()))
WITH CHECK (public.is_admin(auth.uid()));

REVOKE ALL ON public.partners FROM anon;

-- 2. Remove plaintext verification token column
ALTER TABLE public.student_email_verifications DROP COLUMN IF EXISTS token;

-- 3. Harden entraide points award + remove duplicate trigger (double awarding)
DROP TRIGGER IF EXISTS on_announcement_award_points ON public.announcements;

CREATE OR REPLACE FUNCTION public.award_entraide_points()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _rewarded_today integer;
BEGIN
  IF NEW.category = 'entraide' AND length(btrim(NEW.content)) >= 100 THEN
    SELECT COUNT(*) INTO _rewarded_today
    FROM public.announcements
    WHERE author_id = NEW.author_id
      AND category = 'entraide'
      AND length(btrim(content)) >= 100
      AND created_at >= date_trunc('day', now())
      AND id <> NEW.id;

    -- Max 2 rewarded posts per day (10 pts/day max)
    IF _rewarded_today < 2 THEN
      UPDATE public.profiles
      SET points_social = points_social + 5
      WHERE user_id = NEW.author_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

-- 4. Lock down EXECUTE on SECURITY DEFINER functions
DO $$
DECLARE
  r record;
  keep_authenticated text[] := ARRAY[
    'is_admin','is_temoin','is_student_verified','has_dating_profile',
    'is_bypass_verification_active','is_verified_organization',
    'get_own_profile_status','check_profile_update_allowed',
    'get_admin_snapshot','check_signup_spike','check_and_increment_aya_usage',
    'get_dating_candidates','get_dating_daily_quota','toggle_dating_like',
    'update_my_dating_profile','delete_my_dating_profile','unmatch_dating'
  ];
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig, p.proname
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prokind = 'f'
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.sig);
    IF r.proname = ANY(keep_authenticated) THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', r.sig);
    END IF;
  END LOOP;
END $$;