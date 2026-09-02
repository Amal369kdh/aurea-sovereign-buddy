CREATE OR REPLACE FUNCTION public.get_public_stats()
RETURNS json
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT json_build_object(
    'members', (SELECT count(*) FROM public.profiles),
    'verified', (SELECT count(*) FROM public.profiles WHERE is_verified IS TRUE),
    'active_cities', GREATEST(
      (SELECT count(*) FROM public.feature_flags WHERE key LIKE 'city_active_%' AND enabled IS TRUE), 1),
    'dossier_completion', COALESCE((
      SELECT round(avg(GREATEST(LEAST(COALESCE(integration_progress,0),100),0)))
      FROM public.profiles), 0),
    'dossier_started', (SELECT count(*) FROM public.profiles WHERE COALESCE(integration_progress,0) > 0),
    'dossier_completion_started', COALESCE((
      SELECT round(avg(LEAST(integration_progress,100)))
      FROM public.profiles WHERE COALESCE(integration_progress,0) > 0), 0),
    'documented_cities', (SELECT count(DISTINCT lower(city)) FROM public.city_resources_cache)
  );
$$;

REVOKE ALL ON FUNCTION public.get_public_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_stats() TO anon, authenticated;