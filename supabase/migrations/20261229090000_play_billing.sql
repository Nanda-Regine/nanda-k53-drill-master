-- Google Play Billing for the K53 DrillMaster Android app.
-- Every purchase token (from the app or from a Real-time Developer Notification)
-- is re-checked with the Google Play Developer API before access changes
-- (api/play-billing.js). This table maps tokens to users so renewals,
-- cancellations and refunds find the right learner. The learner's access itself
-- stays in `subscribers` (one row per user), which the app already reads.
-- Writes: service role only. Additive: nothing existing is changed or dropped.

BEGIN;

-- Where the current subscribers row came from. Existing rows are PayFast/Paystack.
ALTER TABLE public.subscribers ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'payfast';
ALTER TABLE public.subscribers DROP CONSTRAINT IF EXISTS subscribers_source_check;
ALTER TABLE public.subscribers ADD CONSTRAINT subscribers_source_check
  CHECK (source = ANY (ARRAY['payfast'::text, 'paystack'::text, 'google_play'::text, 'manual'::text]));

CREATE TABLE IF NOT EXISTS public.play_purchases (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid NOT NULL REFERENCES auth.users(id),
  purchase_token        text NOT NULL UNIQUE,
  product_id            text NOT NULL,
  kind                  text NOT NULL CHECK (kind IN ('subs', 'inapp')), -- subscription or one-time (lifetime)
  state                 text NOT NULL,          -- Google state, e.g. SUBSCRIPTION_STATE_ACTIVE / PURCHASED / VOIDED
  expiry_time           timestamptz,            -- UTC; null for lifetime passes
  order_id              text,
  acknowledged          boolean NOT NULL DEFAULT false,
  linked_purchase_token text,                   -- previous token on upgrade/resubscribe
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  deleted_at            timestamptz
);

CREATE INDEX IF NOT EXISTS play_purchases_user_idx ON public.play_purchases(user_id);

ALTER TABLE public.play_purchases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS play_purchases_read_own ON public.play_purchases;
CREATE POLICY play_purchases_read_own ON public.play_purchases FOR SELECT
  USING (auth.uid() = user_id);

COMMIT;
