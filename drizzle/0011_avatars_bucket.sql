-- Profile photos. A public bucket (photos are shown by URL), JPEG only, at most 1 MB
-- (the app sends a 512×512 crop). Each person reads and writes only their own folder,
-- named by their user id: avatars/<user id>/<file>.jpg.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('avatars', 'avatars', true, 1048576, ARRAY['image/jpeg'])
ON CONFLICT (id) DO NOTHING;
--> statement-breakpoint
CREATE POLICY "users read their own avatar files" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text);
--> statement-breakpoint
CREATE POLICY "users upload their own avatar" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text);
--> statement-breakpoint
CREATE POLICY "users delete their own avatar files" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text);
