-- The live subscribers table was created without the columns the payment handlers
-- write (supabase-setup.sql lists them, but they never reached the database), so
-- every web payment failed to record. Additive only.
BEGIN;
ALTER TABLE public.subscribers ADD COLUMN IF NOT EXISTS status             text        NOT NULL DEFAULT 'active';
ALTER TABLE public.subscribers ADD COLUMN IF NOT EXISTS payfast_payment_id text;
ALTER TABLE public.subscribers ADD COLUMN IF NOT EXISTS payfast_token      text;
ALTER TABLE public.subscribers ADD COLUMN IF NOT EXISTS cancelled_at       timestamptz;
ALTER TABLE public.subscribers ADD COLUMN IF NOT EXISTS updated_at         timestamptz NOT NULL DEFAULT now();
NOTIFY pgrst, 'reload schema';
COMMIT;
