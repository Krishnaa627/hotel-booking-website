-- ============================================================
--  Hotel Booking — Seed Data (MySQL)
--  Run AFTER schema.sql:
--      mysql -u root -p hotel_booking < backend/seed.sql
-- ============================================================

USE hotel_booking;

-- ── Admin ────────────────────────────────────────────────────
-- password = "admin123"  hashed with Werkzeug pbkdf2:sha256
INSERT INTO admins (username, password_hash) VALUES
('admin', 'pbkdf2:sha256:1000000$7SQCOYvCfy3KXj9T$df65d838c6ed46b4459ecf93b9cae12a16387a2ed25781313fca960d741a0cb6')
ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash);


-- ── Rooms (15 rooms across all types) ────────────────────────
INSERT INTO rooms (room_number, type, price_per_night, capacity, status, description, image_url) VALUES
-- Single rooms (6)
('101', 'Single', 999.00,  1, 'available',    'Cozy single room with garden view and complimentary breakfast.',   'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600'),
('102', 'Single', 999.00,  1, 'available',    'Quiet single room on ground floor, ideal for solo travellers.',    'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=600'),
('103', 'Single', 999.00,  1, 'maintenance',  'Single room - temporarily under renovation.',                       NULL),
('104', 'Single', 1199.00, 1, 'available',    'Solo executive room with dedicated workstation and serene courtyard view.', 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=600'),
('105', 'Single', 1299.00, 1, 'available',    'Quiet-wing executive single featuring an ergonomic desk and high-speed Wi-Fi.', 'https://images.unsplash.com/photo-1595576508898-0ad5c879a061?w=600'),
('106', 'Single', 1399.00, 1, 'available',    'Premium corner solo room with plush lounge chair and complimentary morning coffee.', 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=600'),
-- Double rooms (3)
('201', 'Double', 1799.00, 2, 'available',    'Spacious double room with AC, smart TV and city view.',            'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=600'),
('202', 'Double', 1799.00, 2, 'available',    'Double room with king-size bed and work desk.',                    'https://images.unsplash.com/photo-1560185893-a55cbc8c57e8?w=600'),
('203', 'Double', 1799.00, 2, 'available',    'Double room with balcony overlooking the pool.',                   'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=600'),
-- Deluxe rooms (3)
('301', 'Deluxe', 2999.00, 2, 'available',    'Deluxe room with premium furnishings, mini-bar and sea view.',     'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=600'),
('302', 'Deluxe', 2999.00, 3, 'available',    'Deluxe family room with two double beds and lounge area.',         'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=600'),
('303', 'Deluxe', 2999.00, 2, 'maintenance',  'Deluxe room - plumbing work in progress.',                         NULL),
-- Suites (3)
('401', 'Suite',  5499.00, 2, 'available',    'Premium suite with separate living area, jacuzzi and skyline view.','https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600'),
('402', 'Suite',  5499.00, 4, 'available',    'Presidential suite with two bedrooms, dining room and butler service.','https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=600'),
('403', 'Suite',  4999.00, 2, 'available',    'Honeymoon suite with rose-petal décor and private terrace.',       'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=600')
ON DUPLICATE KEY UPDATE
    type            = VALUES(type),
    price_per_night = VALUES(price_per_night),
    capacity        = VALUES(capacity),
    status          = VALUES(status),
    description     = VALUES(description),
    image_url       = VALUES(image_url);


-- ── Customers (8) ────────────────────────────────────────────
INSERT INTO customers (full_name, email, phone, id_proof) VALUES
('Ravi Kumar',       'ravi.kumar@gmail.com',     '9876543210', 'Aadhaar 1234 5678 9012'),
('Priya Sharma',     'priya.sharma@gmail.com',   '9123456780', 'PAN ABCDE1234F'),
('Amit Verma',       'amit.verma@outlook.com',   '9988776655', 'Aadhaar 9999 8888 7777'),
('Sneha Patel',      'sneha.patel@yahoo.com',    '9871234567', 'Passport Z1234567'),
('Rahul Mehta',      'rahul.mehta@gmail.com',    '9765432100', 'Aadhaar 5555 6666 7777'),
('Anjali Singh',     'anjali.singh@gmail.com',   '9654321098', 'PAN FGHIJ5678K'),
('Vikram Nair',      'vikram.nair@hotmail.com',  '9543210987', 'Aadhaar 1111 2222 3333'),
('Meera Krishnan',   'meera.k@gmail.com',        '9432109876', 'Passport A9876543')
ON DUPLICATE KEY UPDATE
    full_name = VALUES(full_name),
    phone     = VALUES(phone),
    id_proof  = VALUES(id_proof);


-- ── Reservations (10 with mixed statuses) ────────────────────
-- Amounts = price_per_night * nights (rounded)
INSERT INTO reservations
    (booking_code, customer_id, room_id, check_in, check_out, guests, total_amount, status, created_at)
VALUES
-- completed
('HB-2026-0001', 1, 1, '2026-10-01', '2026-10-03', 1,  1998.00, 'completed', '2026-09-25 10:00:00'),
('HB-2026-0002', 2, 4, '2026-10-05', '2026-10-08', 2,  5397.00, 'completed', '2026-09-28 11:30:00'),
('HB-2026-0003', 3, 7, '2026-10-10', '2026-10-12', 2,  5998.00, 'completed', '2026-10-02 09:15:00'),
-- confirmed (currently staying)
('HB-2026-0004', 4, 10, '2026-11-20', '2026-11-25', 2, 27495.00, 'confirmed', '2026-11-15 14:00:00'),
('HB-2026-0005', 5,  5, '2026-11-21', '2026-11-23', 2,  3598.00, 'confirmed', '2026-11-16 10:45:00'),
('HB-2026-0006', 6, 11, '2026-11-22', '2026-11-26', 4, 21996.00, 'confirmed', '2026-11-17 16:20:00'),
-- pending (upcoming)
('HB-2026-0007', 7,  2, '2026-12-01', '2026-12-03', 1,  1998.00, 'pending',   '2026-11-20 08:00:00'),
('HB-2026-0008', 8,  8, '2026-12-05', '2026-12-10', 3, 14995.00, 'pending',   '2026-11-21 12:00:00'),
-- cancelled
('HB-2026-0009', 1,  6, '2026-11-10', '2026-11-12', 2,  3598.00, 'cancelled', '2026-11-01 09:00:00'),
('HB-2026-0010', 3, 12, '2026-11-15', '2026-11-18', 2, 14997.00, 'cancelled', '2026-11-05 11:00:00')
ON DUPLICATE KEY UPDATE
    status       = VALUES(status),
    total_amount = VALUES(total_amount);


-- ── Payments (matching the reservations above) ────────────────
-- Completed reservations → paid
-- Confirmed reservations → paid
-- Pending reservations   → pending
-- Cancelled reservations → refunded
INSERT INTO payments (reservation_id, amount, method, status, paid_at) VALUES
(1, 1998.00,  'upi',  'paid',     '2026-10-01 12:00:00'),
(2, 5397.00,  'card', 'paid',     '2026-10-05 13:30:00'),
(3, 5998.00,  'cash', 'paid',     '2026-10-10 10:00:00'),
(4, 27495.00, 'card', 'paid',     '2026-11-20 14:30:00'),
(5, 3598.00,  'upi',  'paid',     '2026-11-21 11:00:00'),
(6, 21996.00, 'card', 'paid',     '2026-11-22 09:00:00'),
(7, 1998.00,  'upi',  'pending',  NULL),
(8, 14995.00, 'cash', 'pending',  NULL),
(9, 3598.00,  'card', 'refunded', '2026-11-02 10:00:00'),
(10,14997.00, 'upi',  'refunded', '2026-11-06 09:00:00');
