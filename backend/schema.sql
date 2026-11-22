-- ============================================================
--  Hotel Booking Database Schema
--  Run this once to create all tables.
--  Usage: mysql -u root -p hotel_booking < schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS hotel_booking;
USE hotel_booking;

-- ── Users (admin / staff who log into the dashboard) ────────
CREATE TABLE IF NOT EXISTS users (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(50)  NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          ENUM('admin','staff') DEFAULT 'staff',
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ── Rooms ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS rooms (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    room_number     VARCHAR(10)  NOT NULL UNIQUE,
    room_type       ENUM('single','double','suite','deluxe') NOT NULL,
    price_per_night DECIMAL(10,2) NOT NULL,
    status          ENUM('available','occupied','maintenance') DEFAULT 'available',
    description     TEXT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ── Customers ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customers (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(100) NOT NULL,
    email      VARCHAR(100) NOT NULL UNIQUE,
    phone      VARCHAR(20),
    address    TEXT,
    id_proof   VARCHAR(100),          -- e.g. "Aadhaar 1234"
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ── Bookings ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS bookings (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    customer_id  INT NOT NULL,
    room_id      INT NOT NULL,
    check_in     DATE NOT NULL,
    check_out    DATE NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    status       ENUM('confirmed','checked_in','checked_out','cancelled') DEFAULT 'confirmed',
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    FOREIGN KEY (room_id)     REFERENCES rooms(id)     ON DELETE CASCADE
);

-- ── Payments ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    amount     DECIMAL(10,2) NOT NULL,
    method     ENUM('cash','card','upi','online') DEFAULT 'cash',
    status     ENUM('paid','pending','refunded')  DEFAULT 'paid',
    paid_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);
