-- AgriDesk baseline schema.
-- Portable between PostgreSQL 16 (prod) and H2 in PostgreSQL mode (dev/test).
-- Money is numeric(12,2) (rupees, 2dp), quantities numeric(12,3).
-- All timestamps are UTC instants.

CREATE TABLE dealers (
    id              VARCHAR(36)  PRIMARY KEY,
    shop_name       VARCHAR(120) NOT NULL,
    owner_name      VARCHAR(120) NOT NULL,
    phone           VARCHAR(20)  NOT NULL,
    email           VARCHAR(254),
    address         VARCHAR(500),
    gstin           VARCHAR(15),
    language        VARCHAR(5)   NOT NULL DEFAULT 'hi',
    plan            VARCHAR(20)  NOT NULL DEFAULT 'trial',
    trial_ends_at   TIMESTAMP WITH TIME ZONE,
    paid_until      TIMESTAMP WITH TIME ZONE,
    next_bill_seq   BIGINT       NOT NULL DEFAULT 1,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_dealers_language CHECK (language IN ('hi', 'en')),
    CONSTRAINT ck_dealers_plan CHECK (plan IN ('trial', 'active'))
);

CREATE TABLE users (
    id          VARCHAR(36)  PRIMARY KEY,
    name        VARCHAR(120) NOT NULL,
    email       VARCHAR(254) NOT NULL,
    password    VARCHAR(100) NOT NULL,
    phone       VARCHAR(20),
    role        VARCHAR(10)  NOT NULL DEFAULT 'staff',
    dealer_id   VARCHAR(36)  NOT NULL REFERENCES dealers (id) ON DELETE CASCADE,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT ck_users_role CHECK (role IN ('owner', 'staff'))
);
CREATE INDEX ix_users_dealer ON users (dealer_id);

CREATE TABLE farmers (
    id                  VARCHAR(36)   PRIMARY KEY,
    name                VARCHAR(120)  NOT NULL,
    phone               VARCHAR(20)   NOT NULL,
    village             VARCHAR(120),
    crops               VARCHAR(255),
    outstanding_balance NUMERIC(12,2) NOT NULL DEFAULT 0,
    dealer_id           VARCHAR(36)   NOT NULL REFERENCES dealers (id) ON DELETE CASCADE,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX ix_farmers_dealer ON farmers (dealer_id);

CREATE TABLE products (
    id                  VARCHAR(36)   PRIMARY KEY,
    name                VARCHAR(120)  NOT NULL,
    category            VARCHAR(20)   NOT NULL,
    unit                VARCHAR(20)   NOT NULL DEFAULT 'kg',
    hsn_code            VARCHAR(8),
    gst_rate            NUMERIC(5,2)  NOT NULL DEFAULT 0,
    low_stock_threshold NUMERIC(12,3),
    dealer_id           VARCHAR(36)   NOT NULL REFERENCES dealers (id) ON DELETE CASCADE,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_products_gst CHECK (gst_rate >= 0 AND gst_rate <= 28)
);
CREATE INDEX ix_products_dealer ON products (dealer_id);

CREATE TABLE stock_batches (
    id              VARCHAR(36)   PRIMARY KEY,
    batch_no        VARCHAR(50),
    quantity        NUMERIC(12,3) NOT NULL,
    cost_price      NUMERIC(12,2) NOT NULL DEFAULT 0,
    selling_price   NUMERIC(12,2) NOT NULL,
    expiry_date     TIMESTAMP WITH TIME ZONE,
    supplier_name   VARCHAR(120),
    product_id      VARCHAR(36)   NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_batches_qty CHECK (quantity >= 0)
);
CREATE INDEX ix_batches_product ON stock_batches (product_id);
CREATE INDEX ix_batches_expiry ON stock_batches (expiry_date);

CREATE TABLE bills (
    id              VARCHAR(36)   PRIMARY KEY,
    bill_no         VARCHAR(20)   NOT NULL,
    subtotal        NUMERIC(12,2) NOT NULL DEFAULT 0,
    gst_amount      NUMERIC(12,2) NOT NULL DEFAULT 0,
    cgst_amount     NUMERIC(12,2) NOT NULL DEFAULT 0,
    sgst_amount     NUMERIC(12,2) NOT NULL DEFAULT 0,
    total_amount    NUMERIC(12,2) NOT NULL,
    paid_amount     NUMERIC(12,2) NOT NULL DEFAULT 0,
    credit_amount   NUMERIC(12,2) NOT NULL DEFAULT 0,
    method          VARCHAR(10)   NOT NULL DEFAULT 'cash',
    status          VARCHAR(10)   NOT NULL DEFAULT 'paid',
    cancelled_at    TIMESTAMP WITH TIME ZONE,
    farmer_id       VARCHAR(36)   NOT NULL REFERENCES farmers (id) ON DELETE RESTRICT,
    dealer_id       VARCHAR(36)   NOT NULL REFERENCES dealers (id) ON DELETE CASCADE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_bills_dealer_no UNIQUE (dealer_id, bill_no),
    CONSTRAINT ck_bills_method CHECK (method IN ('cash', 'upi', 'credit')),
    CONSTRAINT ck_bills_status CHECK (status IN ('paid', 'partial', 'cancelled')),
    CONSTRAINT ck_bills_amounts CHECK (total_amount >= 0 AND paid_amount >= 0 AND credit_amount >= 0)
);
CREATE INDEX ix_bills_dealer_created ON bills (dealer_id, created_at);
CREATE INDEX ix_bills_farmer ON bills (farmer_id);

CREATE TABLE bill_items (
    id          VARCHAR(36)   PRIMARY KEY,
    quantity    NUMERIC(12,3) NOT NULL,
    unit_price  NUMERIC(12,2) NOT NULL,
    total       NUMERIC(12,2) NOT NULL,
    gst_rate    NUMERIC(5,2)  NOT NULL DEFAULT 0,
    gst_amount  NUMERIC(12,2) NOT NULL DEFAULT 0,
    hsn_code    VARCHAR(8),
    bill_id     VARCHAR(36)   NOT NULL REFERENCES bills (id) ON DELETE CASCADE,
    product_id  VARCHAR(36)   NOT NULL REFERENCES products (id) ON DELETE RESTRICT,
    batch_id    VARCHAR(36)   REFERENCES stock_batches (id) ON DELETE SET NULL,
    CONSTRAINT ck_items_qty CHECK (quantity > 0)
);
CREATE INDEX ix_items_bill ON bill_items (bill_id);
CREATE INDEX ix_items_product ON bill_items (product_id);
CREATE INDEX ix_items_batch ON bill_items (batch_id);

CREATE TABLE credit_entries (
    id          VARCHAR(36)   PRIMARY KEY,
    type        VARCHAR(10)   NOT NULL,
    amount      NUMERIC(12,2) NOT NULL,
    note        VARCHAR(255),
    bill_id     VARCHAR(36)   REFERENCES bills (id) ON DELETE SET NULL,
    farmer_id   VARCHAR(36)   NOT NULL REFERENCES farmers (id) ON DELETE RESTRICT,
    date        TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_entries_type CHECK (type IN ('credit', 'payment')),
    CONSTRAINT ck_entries_amount CHECK (amount > 0)
);
CREATE INDEX ix_entries_farmer_date ON credit_entries (farmer_id, date);
CREATE INDEX ix_entries_bill ON credit_entries (bill_id);

CREATE TABLE expenses (
    id          VARCHAR(36)   PRIMARY KEY,
    category    VARCHAR(50)   NOT NULL,
    amount      NUMERIC(12,2) NOT NULL,
    note        VARCHAR(255),
    date        TIMESTAMP WITH TIME ZONE NOT NULL,
    dealer_id   VARCHAR(36)   NOT NULL REFERENCES dealers (id) ON DELETE CASCADE,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX ix_expenses_dealer_date ON expenses (dealer_id, date);

CREATE TABLE payments (
    id                  VARCHAR(36)  PRIMARY KEY,
    dealer_id           VARCHAR(36)  NOT NULL REFERENCES dealers (id) ON DELETE CASCADE,
    razorpay_order_id   VARCHAR(64)  NOT NULL,
    razorpay_payment_id VARCHAR(64),
    amount_paise        BIGINT       NOT NULL,
    status              VARCHAR(10)  NOT NULL DEFAULT 'created',
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_payments_order UNIQUE (razorpay_order_id),
    CONSTRAINT ck_payments_status CHECK (status IN ('created', 'paid'))
);
CREATE INDEX ix_payments_dealer ON payments (dealer_id);
