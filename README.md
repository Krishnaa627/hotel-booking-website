# 🏨 Hotel Grand — Full-Stack Hotel Management & Booking Portal

A complete, production-grade hotel management and guest booking platform developed as a diploma capstone project. Built with a lightweight, high-performance architecture utilizing **Vanilla HTML5/CSS3/JavaScript** for the client, a **Python Flask JSON REST API** backend, and a **MySQL relational database**.

---

## 🏛️ Project Overview & Architecture

Hotel Grand provides two distinct, synchronized portal interfaces powered by a single unified REST API:

1. **Guest Booking & Self-Service Portal (`/guest.html`)**:
   - Real-time room search and availability engine with client-side date validation (`check_out > check_in >= today`).
   - Responsive room showcase with capacity badges, feature chips, and nightly rates in INR.
   - Live pricing calculation breakdown ($nights \times rate + 12\%\ \text{GST} = \text{Total Payable}$).
   - 3-Step checkout flow: Guest Details $\rightarrow$ Interactive Payment Selector (UPI / Credit Card / Cash at Desk) $\rightarrow$ Confirmation Receipt with printable summary and one-click booking code copy.
   - Self-service booking management: Lookup by reservation code (`HB-2026-XXXX`), reservation tracking, and dynamic **48-Hour Cancellation & Refund Policy** engine (100% full refund if cancelled $> 48$ hours before 12:00 PM check-in; 50% partial refund if $\le 48$ hours).

2. **Admin Management Portal (`/index.html`)**:
   - Single-Page Application (SPA) with persistent collapsing sidebar and hash-based routing.
   - Comprehensive Analytics Dashboard: Occupancy rate, revenue, confirmed stays, and active guest metrics.
   - Room Management: Create, update, filter, maintenance toggles, and 2-column modal forms.
   - Customer Directory: Search by name, email, or phone with customer stay histories.
   - Reservations & Booking Management: Double-booking prevention, calendar view, check-in/out scheduling, and reservation status tracking.
   - Payments Ledger: Audit trail of all transactions, method breakdowns, and refund logging.
   - Built-in Design System: Warm paper palette (`#FAF8F5`), Fraunces serif headings, Source Sans 3 body text, deep forest green accent (`#1E4D3B`), light/dark mode theme switch with zero FOUC, and zero drop shadows.

```
                      ┌─────────────────────────────────────────┐
                      │             Web Browser                 │
                      │  Guest Portal        Admin Portal       │
                      │  (/guest.html)       (/index.html)      │
                      └────────────────────┬────────────────────┘
                                           │ HTTP / JSON
                                           ▼
                      ┌─────────────────────────────────────────┐
                      │          Python Flask Backend           │
                      │               (app.py)                  │
                      │  ┌───────────────────────────────────┐  │
                      │  │  Blueprints:                      │  │
                      │  │  • /api/rooms     • /api/bookings │  │
                      │  │  • /api/customers • /api/payments │  │
                      │  │  • /api/auth      • /api/admin    │  │
                      │  └─────────────────┬─────────────────┘  │
                      └────────────────────┼────────────────────┘
                                           │ MySQL Connector
                                           ▼
                      ┌─────────────────────────────────────────┐
                      │            MySQL Database               │
                      │            (hotel_booking)              │
                      │  • admins          • rooms              │
                      │  • customers       • reservations       │
                      │  • payments                             │
                      └─────────────────────────────────────────┘
```

---

## 📁 Folder Structure

```
Hotel Booking Website/
├── backend/
│   ├── app.py                # Flask application entry point & static file routing
│   ├── config.py             # Environment configuration (.env loader)
│   ├── db.py                 # MySQL database connection & query execution helpers
│   ├── helpers.py            # JSON responses, date parser, and auth decorators
│   ├── schema.sql            # DDL database schema definitions
│   ├── seed.sql              # Clean sample database seed data
│   └── routes/
│       ├── auth.py           # Admin login, session state, and dashboard stats
│       ├── rooms.py          # Room listings, availability search, and CRUD
│       ├── customers.py      # Customer directory and search
│       ├── bookings.py       # Reservation creation, confirmation, and cancellation
│       └── payments.py       # Payment recording and refund logging
├── database/
│   ├── schema.sql            # Relational database schema (tables, foreign keys, indexes)
│   └── seed.sql              # Initial admin account, rooms, customers, and bookings
├── frontend/
│   ├── index.html            # Admin Management Portal (SPA shell)
│   ├── guest.html            # Guest Booking & Self-Service Portal
│   ├── css/
│   │   ├── styles.css        # Core design system tokens, typography, and UI components
│   │   ├── sidebar.css       # Persistent admin sidebar and collapse layout
│   │   ├── dashboard.css     # Admin dashboard metric cards and analytics tables
│   │   └── guest.css         # Guest portal search bar, room cards, stepper, and receipt
│   ├── js/
│   │   ├── api.js            # Unified async fetch() client and toast notifications
│   │   ├── theme.js          # Dark/Light mode theme switch with localStorage persistence
│   │   ├── sidebar.js        # Admin sidebar collapse/expand interaction
│   │   ├── router.js         # Admin client-side hash routing
│   │   ├── dashboard.js      # Dashboard metric cards and revenue analytics
│   │   ├── rooms.js          # Room inventory management and modal forms
│   │   ├── customers.js      # Customer directory and search handling
│   │   ├── bookings.js       # Admin reservation management and status updates
│   │   ├── payments.js       # Payment transaction ledger
│   │   ├── auth.js           # Admin login modal and session checks
│   │   └── guest.js          # Guest search, 3-step checkout, and cancellation logic
│   └── pages/
│       ├── terms.html        # Hotel Grand Terms of Service
│       └── privacy.html      # Hotel Grand Privacy Policy
├── .env                      # Database credentials and secret keys (not committed)
├── .gitignore                # Git ignore rules
├── requirements.txt          # Python package dependencies
└── README.md                 # Project documentation
```

---

## ⚙️ Setup & Run Instructions

### Prerequisites
- **Python 3.10+** installed
- **MySQL Server 8.0+** running locally or remotely

### 1. Install Python Dependencies
Open your terminal in the project root directory and run:

```bash
pip install -r requirements.txt
```

### 2. Set Up the MySQL Database
Log into your MySQL client and load the schema and seed files from the `database/` folder:

```bash
# 1. Create database and tables
mysql -u root -p < database/schema.sql

# 2. Populate default admin, rooms, customers, and bookings
mysql -u root -p hotel_booking < database/seed.sql
```

> **Note:** On Windows PowerShell, you can also execute:
> ```powershell
> Get-Content database\schema.sql | mysql -u root -p
> Get-Content database\seed.sql | mysql -u root -p hotel_booking
> ```

### 3. Configure the Environment (`.env`)
Create or verify the `.env` file in the project root directory with your MySQL credentials:

```ini
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_actual_mysql_password
DB_NAME=hotel_booking
FLASK_SECRET_KEY=super-secret-key-hotel-grand-2026
FLASK_DEBUG=True
```

### 4. Start the Application
Run the Flask server:

```bash
python backend/app.py
```

The application will start on:
```
* Running on http://127.0.0.1:5000
```

---

## 🔑 Portals & Default Credentials

| Portal | URL | Description | Default Login |
|---|---|---|---|
| **Guest Booking Portal** | `http://localhost:5000/guest.html` | Public guest room search, booking checkout, receipt printing, and self-service cancellation | No login required |
| **Admin Portal** | `http://localhost:5000/index.html` | Hotel staff management interface for rooms, reservations, customers, and payments | **Username:** `admin`<br>**Password:** `admin123` |
| **Terms of Service** | `http://localhost:5000/pages/terms.html` | Legal terms, quiet hours, and 48-hour cancellation policy | Public |
| **Privacy Policy** | `http://localhost:5000/pages/privacy.html` | Guest data collection and ID proof retention policy | Public |

---

## 🌐 REST API Endpoint Summary

All API endpoints strictly communicate using JSON payloads and standard HTTP status codes (`200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `409 Conflict`, `500 Internal Error`). Every response follows the envelope format `{"success": true, "data": ...}` or `{"success": false, "error": "message"}`.

### 1. Authentication & System (`/api/auth`, `/api/admin`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/login` | Authenticate admin credentials and initialize session cookie | Public |
| `POST` | `/api/auth/logout` | Terminate active admin session | Public |
| `GET` | `/api/auth/me` | Check active admin session status | Public |
| `GET` | `/api/admin/stats` | Retrieve KPI metrics (occupancy, total revenue, stays, guest counts) | **Admin** |

### 2. Rooms & Availability (`/api/rooms`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/rooms` | List all rooms with optional filters (`type`, `max_price`, `capacity`, `status`) | Public |
| `GET` | `/api/rooms/available` | Filter rooms with status `available` having no overlapping bookings for `check_in` & `check_out` | Public |
| `GET` | `/api/rooms/<id>/booked-dates` | Retrieve array of booked date strings for calendar synchronization | Public |
| `GET` | `/api/rooms/<id>` | Retrieve specifications for a single room | Public |
| `POST` | `/api/rooms` | Create a new room with type, price, capacity, and amenities | **Admin** |
| `PUT` | `/api/rooms/<id>` | Update room details, nightly rates, or status (`available` / `maintenance`) | **Admin** |
| `DELETE` | `/api/rooms/<id>` | Delete room (rejected if active reservations exist) | **Admin** |

### 3. Customers (`/api/customers`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/customers` | List customers with search by name, email, or telephone | **Admin** |
| `GET` | `/api/customers/<id>` | Retrieve customer details along with complete reservation history | **Admin** |
| `POST` | `/api/customers` | Register a new customer record | Public |
| `PUT` | `/api/customers/<id>` | Update customer contact information or ID document reference | **Admin** |
| `DELETE` | `/api/customers/<id>` | Delete customer record (rejected if active reservations exist) | **Admin** |

### 4. Reservations & Bookings (`/api/reservations` & `/api/bookings`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/reservations` | List reservations with status, room, customer, and date range filters | **Admin** |
| `GET` | `/api/reservations/<identifier>` | Get reservation details by numeric ID or booking code (`HB-2026-XXXX`) with payment records | Public |
| `POST` | `/api/reservations` | Create a new pending reservation with conflict prevention and automatic tax calculation | Public |
| `POST` | `/api/reservations/<identifier>/confirm` | Confirm reservation and record payment (`upi`, `card`, or `cash`) | Public |
| `POST` | `/api/reservations/<identifier>/cancel` | Cancel reservation and apply 48-hour refund policy calculation | Public |
| `PUT` | `/api/reservations/<identifier>` | Update reservation dates, guest count, or status | **Admin** |
| `DELETE` | `/api/reservations/<identifier>` | Cancel or remove reservation record | Public |

### 5. Payments (`/api/payments`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/payments` | List payment ledger transactions with reservation details | **Admin** |
| `GET` | `/api/payments/<id>` | Retrieve single payment receipt | **Admin** |
| `POST` | `/api/payments` | Record a payment transaction manually | **Admin** |
| `POST` | `/api/payments/<id>/refund` | Mark an existing payment transaction as refunded | **Admin** |

---

## 🎨 Design System & Aesthetic Principles

- **Color Palette**: Warm off-white paper canvas (`#FAF8F5`), crisp white card surfaces (`#FFFFFF`), warm borders (`#E5E0D8`), and deep forest green (`#1E4D3B`) as the singular muted accent.
- **Dark Mode**: Defined via `[data-theme="dark"]` using warm charcoal surfaces (`#161513`, `#1F1D1A`) and sage green (`#4D8B72`).
- **Typography**: Google Fonts **Fraunces** (optical-size serif) for headings and **Source Sans 3** for body text.
- **Geometry**: Sharp 1px borders, 2px–4px corner radii, and zero drop shadows.
- **Icons**: Handcrafted 1.5px stroke inline SVG icons throughout both portals (no emojis).
