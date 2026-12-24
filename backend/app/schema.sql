CREATE TABLE IF NOT EXISTS users (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(50)  NOT NULL,
    email           VARCHAR(254) NOT NULL UNIQUE,
    password_hash   TEXT         NOT NULL,
    style_prefs     TEXT[]       NOT NULL DEFAULT '{}',
    color_prefs     TEXT[]       NOT NULL DEFAULT '{}',
    kvkk_version    VARCHAR(20)  NOT NULL,
    kvkk_consent_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    photo_training_consent BOOLEAN NOT NULL DEFAULT false,
    failed_logins   INT          NOT NULL DEFAULT 0,
    locked_until    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
    token_hash CHAR(64)    PRIMARY KEY,
    user_id    BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL
);

-- onay bekleyen fotoğraflar
CREATE TABLE IF NOT EXISTS uploads (
    id         UUID        PRIMARY KEY,
    user_id    BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    photo_key  TEXT        NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS items (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category   TEXT        NOT NULL CHECK (category IN ('ust_giyim','alt_giyim','ayakkabi','dis_giyim')),
    color      TEXT        NOT NULL,
    pattern    TEXT        NOT NULL,
    season     TEXT        NOT NULL DEFAULT 'dort_mevsim' CHECK (season IN ('yaz','kis','ara','dort_mevsim')),
    photo_key  TEXT        NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS items_user_idx ON items(user_id, category);

CREATE TABLE IF NOT EXISTS outfits (
    id            BIGSERIAL PRIMARY KEY,
    user_id       BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event         TEXT        NOT NULL,
    city          TEXT        NOT NULL,
    temperature   REAL        NOT NULL,
    precipitation BOOLEAN     NOT NULL,
    reason        TEXT        NOT NULL,
    source        TEXT        NOT NULL CHECK (source IN ('gemini','rule')),
    feedback      SMALLINT    CHECK (feedback IN (-1, 1)),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS outfits_user_idx ON outfits(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS outfit_items (
    outfit_id BIGINT NOT NULL REFERENCES outfits(id) ON DELETE CASCADE,
    item_id   BIGINT NOT NULL REFERENCES items(id)   ON DELETE CASCADE,
    PRIMARY KEY (outfit_id, item_id)
);
