-- ============================================================
--  Seed Data — sample rows so the UI is not empty on first run
--  Usage: mysql -u root -p hotel_booking < seed.sql
-- ============================================================

USE hotel_booking;

-- Admin user  (password = "admin123" hashed with SHA-256)
INSERT IGNORE INTO users (username, password_hash, role) VALUES
('admin', '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', 'admin');

-- Sample rooms
INSERT IGNORE INTO rooms (room_number, room_type, price_per_night, status, description) VALUES
('101', 'single',  800.00,  'available', 'Cozy single room with garden view'),
('102', 'double',  1500.00, 'available', 'Spacious double room with AC'),
('201', 'suite',   3500.00, 'available', 'Luxury suite with sea view and jacuzzi'),
('202', 'deluxe',  2500.00, 'available', 'Deluxe room with king bed'),
('103', 'single',  800.00,  'maintenance', 'Under renovation');

-- Sample customers
INSERT IGNORE INTO customers (name, email, phone, address, id_proof) VALUES
('Ravi Kumar',    'ravi@example.com',  '9876543210', 'Mumbai, MH',    'Aadhaar 1234 5678 9012'),
('Priya Sharma',  'priya@example.com', '9123456780', 'Delhi, DL',     'PAN ABCDE1234F'),
('Amit Verma',    'amit@example.com',  '9988776655', 'Pune, MH',      'Aadhaar 9999 8888 7777');

-- Sample bookings (uses IDs from above — adjust if auto_increment differs)
INSERT IGNORE INTO bookings (customer_id, room_id, check_in, check_out, total_amount, status) VALUES
(1, 2, '2026-11-20', '2026-11-23', 4500.00, 'checked_in'),
(2, 3, '2026-11-22', '2026-11-25', 10500.00, 'confirmed');

-- Sample payment
INSERT IGNORE INTO payments (booking_id, amount, method, status) VALUES
(1, 4500.00, 'upi', 'paid');
