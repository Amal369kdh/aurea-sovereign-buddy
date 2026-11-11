DROP POLICY IF EXISTS "Authenticated can read likes" ON public.announcement_likes;
CREATE POLICY "Authenticated can read likes on visible announcements" ON public.announcement_likes
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.announcements a WHERE a.id = announcement_likes.announcement_id));

DROP POLICY IF EXISTS "Anyone authenticated can read comments" ON public.comments;
CREATE POLICY "Authenticated can read comments on visible announcements" ON public.comments
FOR SELECT TO authenticated
USING (author_id = auth.uid() OR EXISTS (SELECT 1 FROM public.announcements a WHERE a.id = comments.announcement_id));

DROP POLICY IF EXISTS "Anyone authenticated can read feature flags" ON public.feature_flags;
CREATE POLICY "Signed-in users can read feature flags" ON public.feature_flags
FOR SELECT TO authenticated
USING (auth.uid() IS NOT NULL);