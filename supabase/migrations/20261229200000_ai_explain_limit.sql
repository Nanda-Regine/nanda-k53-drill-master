-- Daily spend cap for the AI tutor (supabase/functions/ai-explain).
-- One row per caller per day, plus one '__all__' row for the whole app.
-- Additive: nothing existing is changed. Only the service role can use it.

BEGIN;

CREATE TABLE IF NOT EXISTS public.ai_usage (
  day    date    NOT NULL,          -- UTC day
  bucket text    NOT NULL,          -- 'u:<user id>', 'ip:<hash>' or '__all__'
  used   integer NOT NULL DEFAULT 0,
  PRIMARY KEY (day, bucket)
);

ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;

-- Takes one call if both the caller's and the app's daily limits allow it.
CREATE OR REPLACE FUNCTION public.k53_ai_take(p_bucket text, p_limit integer, p_all_limit integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  today date := (now() AT TIME ZONE 'utc')::date;
BEGIN
  INSERT INTO public.ai_usage AS a (day, bucket, used) VALUES (today, p_bucket, 1)
    ON CONFLICT (day, bucket) DO UPDATE SET used = a.used + 1 WHERE a.used < p_limit;
  IF NOT FOUND THEN RETURN false; END IF;

  INSERT INTO public.ai_usage AS a (day, bucket, used) VALUES (today, '__all__', 1)
    ON CONFLICT (day, bucket) DO UPDATE SET used = a.used + 1 WHERE a.used < p_all_limit;
  RETURN FOUND;
END $$;

REVOKE ALL ON FUNCTION public.k53_ai_take(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.k53_ai_take(text, integer, integer) TO service_role;

COMMIT;
