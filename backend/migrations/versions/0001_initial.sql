CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    username text NOT NULL CHECK (btrim(username) <> ''),
    display_name text NOT NULL CHECK (btrim(display_name) <> ''),
    role text NOT NULL CHECK (role IN ('owner', 'cashier')),
    password_hash text,
    active boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (NOT active OR nullif(btrim(password_hash), '') IS NOT NULL)
);
CREATE UNIQUE INDEX users_login ON users (lower(username));

CREATE TABLE sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users,
    token_hash bytea NOT NULL UNIQUE CHECK (length(token_hash) > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL CHECK (expires_at > created_at),
    revoked_at timestamptz
);
CREATE INDEX sessions_user ON sessions (user_id, expires_at);

CREATE TABLE media (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    storage_key text NOT NULL UNIQUE CHECK (btrim(storage_key) <> ''),
    mime_type text NOT NULL CHECK (mime_type IN ('image/jpeg','image/png','image/webp')),
    size_bytes bigint NOT NULL CHECK (size_bytes > 0),
    alt_text text,
    uploaded_by uuid NOT NULL REFERENCES users,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE categories (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL UNIQUE CHECK (btrim(name) <> ''),
    published boolean NOT NULL DEFAULT false
);

CREATE TABLE menu_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id uuid NOT NULL REFERENCES categories,
    name text NOT NULL CHECK (btrim(name) <> ''),
    description text,
    is_package boolean NOT NULL DEFAULT false,
    price bigint CHECK (price >= 0),
    show_price boolean NOT NULL DEFAULT false CHECK (NOT show_price OR price IS NOT NULL),
    media_id uuid REFERENCES media,
    available boolean NOT NULL DEFAULT false,
    published boolean NOT NULL DEFAULT false,
    archived_at timestamptz,
    CHECK (NOT published OR archived_at IS NULL)
);
CREATE INDEX menu_category ON menu_items (category_id, published);

CREATE TABLE content (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    slug text NOT NULL UNIQUE CHECK (btrim(slug) <> ''),
    title text NOT NULL,
    body text,
    media_id uuid REFERENCES media,
    published boolean NOT NULL DEFAULT false,
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- Ketiadaan konfigurasi untuk suatu tahun tidak berarti warung pasti buka.
CREATE TABLE settings (
    year integer PRIMARY KEY,
    nyepi_date date NOT NULL CHECK (extract(year FROM nyepi_date) = year),
    updated_by uuid NOT NULL REFERENCES users,
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE orders (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_name text NOT NULL CHECK (btrim(customer_name) <> ''),
    contact text,
    kind text NOT NULL CHECK (kind IN ('regular','rayunan','hall','bazaar')),
    status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft','confirmed','in_progress','ready','completed','cancelled')),
    ordered_at timestamptz NOT NULL DEFAULT now(),
    scheduled_at timestamptz,
    details text,
    notes text,
    total bigint CHECK (total >= 0),
    dp_target bigint CHECK (dp_target >= 0),
    cancellation_reason text,
    created_by uuid NOT NULL REFERENCES users,
    created_at timestamptz NOT NULL DEFAULT now(),
    version bigint NOT NULL DEFAULT 1 CHECK (version > 0),
    CHECK (status IN ('draft','cancelled') OR scheduled_at IS NOT NULL),
    CHECK (status <> 'cancelled' OR nullif(btrim(cancellation_reason), '') IS NOT NULL),
    UNIQUE (id, kind),
    UNIQUE (id, kind, status, scheduled_at)
);
CREATE INDEX orders_calendar ON orders (scheduled_at);
CREATE INDEX orders_active ON orders (scheduled_at)
    WHERE status NOT IN ('completed','cancelled');
CREATE INDEX orders_customer ON orders (lower(customer_name));

CREATE VIEW order_calendar AS
SELECT o.id AS order_id, o.scheduled_at,
       (o.scheduled_at AT TIME ZONE 'Asia/Makassar')::date AS local_date,
       (o.scheduled_at AT TIME ZONE 'Asia/Makassar')::date = s.nyepi_date AS is_nyepi
FROM orders o
LEFT JOIN settings s ON s.year = extract(year FROM o.scheduled_at AT TIME ZONE 'Asia/Makassar');

CREATE TABLE order_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id uuid NOT NULL REFERENCES orders,
    menu_item_id uuid REFERENCES menu_items,
    name_snapshot text NOT NULL CHECK (btrim(name_snapshot) <> ''),
    unit_price_snapshot bigint CHECK (unit_price_snapshot >= 0),
    composition_snapshot jsonb CHECK (jsonb_typeof(composition_snapshot) IN ('object','array')),
    quantity integer NOT NULL CHECK (quantity > 0)
);
CREATE INDEX items_order ON order_items (order_id);

-- FK berantai menyinkronkan status dan waktu mulai dalam transaksi pesanan.
CREATE TABLE hall_bookings (
    order_id uuid PRIMARY KEY,
    kind text NOT NULL DEFAULT 'hall' CHECK (kind = 'hall'),
    status text NOT NULL,
    starts_at timestamptz NOT NULL,
    ends_at timestamptz NOT NULL CHECK (ends_at > starts_at),
    FOREIGN KEY (order_id, kind, status, starts_at)
        REFERENCES orders (id, kind, status, scheduled_at) ON UPDATE CASCADE,
    EXCLUDE USING gist (tstzrange(starts_at, ends_at, '[)') WITH &&)
        WHERE (status IN ('confirmed','in_progress','ready'))
);

CREATE TABLE bazaar_agreements (
    order_id uuid PRIMARY KEY,
    kind text GENERATED ALWAYS AS ('bazaar'::text) STORED,
    organization text NOT NULL CHECK (btrim(organization) <> ''),
    coupon_price bigint CHECK (coupon_price >= 0),
    organization_share bigint CHECK (organization_share >= 0),
    restaurant_share bigint CHECK (restaurant_share >= 0),
    minimum_quantity integer CHECK (minimum_quantity >= 0),
    terms text,
    FOREIGN KEY (order_id, kind) REFERENCES orders (id, kind)
);

CREATE TABLE bazaar_dates (
    order_id uuid NOT NULL REFERENCES bazaar_agreements,
    redemption_date date NOT NULL,
    PRIMARY KEY (order_id, redemption_date)
);
CREATE INDEX bazaar_calendar ON bazaar_dates (redemption_date);

CREATE TABLE bazaar_redemptions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id uuid NOT NULL,
    redemption_date date NOT NULL,
    quantity integer NOT NULL CHECK (quantity > 0),
    physical_reference text,
    recorded_by uuid NOT NULL REFERENCES users,
    recorded_at timestamptz NOT NULL DEFAULT now(),
    idempotency_key text NOT NULL CHECK (btrim(idempotency_key) <> ''),
    reversal_of uuid UNIQUE,
    reason text,
    CHECK (reversal_of IS NULL OR
           (reversal_of <> id AND nullif(btrim(reason), '') IS NOT NULL)),
    FOREIGN KEY (order_id, redemption_date) REFERENCES bazaar_dates,
    UNIQUE (order_id, idempotency_key),
    UNIQUE (id, order_id, redemption_date, quantity),
    FOREIGN KEY (reversal_of, order_id, redemption_date, quantity)
        REFERENCES bazaar_redemptions (id, order_id, redemption_date, quantity)
);

CREATE TABLE payments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id uuid NOT NULL REFERENCES orders,
    amount bigint NOT NULL CHECK (amount > 0),
    method text NOT NULL CHECK (method IN ('cash','qris','transfer')),
    recorded_by uuid NOT NULL REFERENCES users,
    recorded_at timestamptz NOT NULL DEFAULT now(),
    idempotency_key text NOT NULL CHECK (btrim(idempotency_key) <> ''),
    reversal_of uuid UNIQUE,
    reason text,
    CHECK (reversal_of IS NULL OR
           (reversal_of <> id AND nullif(btrim(reason), '') IS NOT NULL)),
    UNIQUE (order_id, idempotency_key),
    UNIQUE (id, order_id, amount),
    FOREIGN KEY (reversal_of, order_id, amount) REFERENCES payments (id, order_id, amount)
);

CREATE TABLE audit_events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id uuid NOT NULL REFERENCES users,
    order_id uuid REFERENCES orders,
    action text NOT NULL CHECK (btrim(action) <> ''),
    changes jsonb NOT NULL CHECK (jsonb_typeof(changes) = 'object'),
    reason text,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_order ON audit_events (order_id, created_at);

CREATE FUNCTION prevent_history_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'Riwayat tidak boleh ditimpa atau dihapus' USING ERRCODE = '23514';
END $$;
CREATE TRIGGER preserve_orders BEFORE DELETE ON orders
    FOR EACH ROW EXECUTE FUNCTION prevent_history_change();
CREATE TRIGGER preserve_audit BEFORE UPDATE OR DELETE ON audit_events
    FOR EACH ROW EXECUTE FUNCTION prevent_history_change();
CREATE TRIGGER preserve_payments BEFORE UPDATE OR DELETE ON payments
    FOR EACH ROW EXECUTE FUNCTION prevent_history_change();
CREATE TRIGGER preserve_redemptions BEFORE UPDATE OR DELETE ON bazaar_redemptions
    FOR EACH ROW EXECUTE FUNCTION prevent_history_change();

-- Boleh membuat pesanan dan interval secara berurutan sebelum commit.
ALTER TABLE orders ADD COLUMN active_hall_id uuid GENERATED ALWAYS AS (
    CASE WHEN kind = 'hall' AND status IN ('confirmed','in_progress','ready') THEN id END
) STORED REFERENCES hall_bookings (order_id) DEFERRABLE INITIALLY DEFERRED;

-- Koreksi membalik satu entri awal. Nilai pengganti dicatat sebagai entri baru.
CREATE FUNCTION check_original_entry() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
    original boolean;
BEGIN
    EXECUTE format('SELECT reversal_of IS NULL FROM %I.%I WHERE id = $1',
                   TG_TABLE_SCHEMA, TG_TABLE_NAME)
    INTO original USING NEW.reversal_of;
    IF original IS DISTINCT FROM true THEN
        RAISE EXCEPTION 'Referensi koreksi harus entri awal' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER payment_original BEFORE INSERT ON payments
    FOR EACH ROW WHEN (NEW.reversal_of IS NOT NULL) EXECUTE FUNCTION check_original_entry();
CREATE TRIGGER redemption_original BEFORE INSERT ON bazaar_redemptions
    FOR EACH ROW WHEN (NEW.reversal_of IS NOT NULL) EXECUTE FUNCTION check_original_entry();
