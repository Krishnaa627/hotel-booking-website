-- ============================================================
--  Hotel Booking — Database Schema (MySQL)
--  Run:  mysql -u root -p < backend/schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS hotel_booking
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE hotel_booking;

-- ── admins ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admins (
    id            INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(50)     NOT NULL,
    password_hash VARCHAR(255)    NOT NULL,
    UNIQUE INDEX uq_admins_username (username)
);

-- ── rooms ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS rooms (
    id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
    room_number     VARCHAR(10)     NOT NULL,
    type            ENUM('Single','Double','Deluxe','Suite') NOT NULL,
    price_per_night DECIMAL(10,2)   NOT NULL,
    capacity        TINYINT UNSIGNED NOT NULL DEFAULT 1,
    status          ENUM('available','maintenance')          NOT NULL DEFAULT 'available',
    description     TEXT,
    image_url       VARCHAR(500),
    UNIQUE INDEX uq_rooms_room_number (room_number),
    INDEX idx_rooms_type   (type),
    INDEX idx_rooms_status (status)
);

-- ── customers ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customers (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name  VARCHAR(100) NOT NULL,
    email      VARCHAR(150) NOT NULL,
    phone      VARCHAR(20),
    id_proof   VARCHAR(100),
    created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE INDEX uq_customers_email (email),
    INDEX idx_customers_created (created_at)
);

-- ── reservations ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reservations (
    id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    booking_code VARCHAR(20)  NOT NULL,                       -- e.g. HB-2026-0001
    customer_id  INT UNSIGNED NOT NULL,
    room_id      INT UNSIGNED NOT NULL,
    check_in     DATE         NOT NULL,
    check_out    DATE         NOT NULL,
    guests       TINYINT UNSIGNED NOT NULL DEFAULT 1,
    total_amount DECIMAL(10,2)    NOT NULL,
    status       ENUM('pending','confirmed','cancelled','completed') NOT NULL DEFAULT 'pending',
    created_at   DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE INDEX uq_reservations_booking_code (booking_code),
    INDEX idx_reservations_customer (customer_id),
    INDEX idx_reservations_room     (room_id),
    INDEX idx_reservations_dates    (check_in, check_out),
    INDEX idx_reservations_status   (status),

    CONSTRAINT fk_res_customer FOREIGN KEY (customer_id)
        REFERENCES customers(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_res_room FOREIGN KEY (room_id)
        REFERENCES rooms(id) ON DELETE RESTRICT ON UPDATE CASCADE,

    -- check_out must be strictly after check_in
    CONSTRAINT chk_checkout_after_checkin CHECK (check_out > check_in)
);

-- ── payments ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
    id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    reservation_id INT UNSIGNED NOT NULL,
    amount         DECIMAL(10,2) NOT NULL,
    method         ENUM('card','upi','cash') NOT NULL DEFAULT 'cash',
    status         ENUM('paid','pending','refunded')  NOT NULL DEFAULT 'pending',
    paid_at        DATETIME DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_payments_reservation (reservation_id),
    INDEX idx_payments_status      (status),

    CONSTRAINT fk_pay_reservation FOREIGN KEY (reservation_id)
        REFERENCES reservations(id) ON DELETE RESTRICT ON UPDATE CASCADE
);
