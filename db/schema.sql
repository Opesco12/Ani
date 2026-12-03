-- Gift links the owner creates for a customer.
CREATE TABLE IF NOT EXISTS links (
  id             SERIAL PRIMARY KEY,
  token          TEXT NOT NULL UNIQUE,
  note           TEXT,
  small_count    INT  NOT NULL DEFAULT 0 CHECK (small_count >= 0),
  big_count      INT  NOT NULL DEFAULT 0 CHECK (big_count >= 0),
  status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'claimed', 'cancelled')),
  customer_name  TEXT,
  customer_phone TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  claimed_at     TIMESTAMPTZ,
  cancelled_at   TIMESTAMPTZ
);

-- Every row is one physical gift. A gift with a link_id is reserved
-- (link pending) or won (link claimed), so it can never go to two people.
CREATE TABLE IF NOT EXISTS gifts (
  id         SERIAL PRIMARY KEY,
  tier       TEXT NOT NULL CHECK (tier IN ('small', 'big')),
  name       TEXT NOT NULL,
  emoji      TEXT NOT NULL DEFAULT '🎁',
  link_id    INT REFERENCES links(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS gifts_available_idx ON gifts (tier) WHERE link_id IS NULL;
CREATE INDEX IF NOT EXISTS gifts_link_idx ON gifts (link_id);
