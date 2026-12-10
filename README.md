# The Zayra — Hotel & Suites

A full-stack hotel reservation and property management system built with a **Vanilla HTML5 / CSS3 / ES6+ JavaScript** frontend, a **Python Flask** JSON REST API backend, and a **MySQL** relational database, styled with a **Midnight Sapphire & Gold** hospitality design system.

The project brings guest self-service booking and hotel staff operations into one application: guests can find rooms, reserve stays, and manage bookings, while administrators manage inventory, customers, payments, and refunds.

## Screenshots

### Guest experience

| Welcome page | Room search | Room catalog |
| --- | --- | --- |
| ![The Zayra welcome page](docs/screenshots/welcome-page.png) | ![Guest booking search](docs/screenshots/guest-booking-search.png) | ![Available rooms](docs/screenshots/room-catalog.png) |

| Booking benefits & FAQ | Terms of service | Privacy policy |
| --- | --- | --- |
| ![Booking benefits and frequently asked questions](docs/screenshots/booking-benefits-faq.png) | ![Terms of service](docs/screenshots/terms-of-service.png) | ![Privacy policy](docs/screenshots/privacy-policy.png) |

### Admin portal

| Dashboard | Payment analytics |
| --- | --- |
| ![Admin dashboard](docs/screenshots/admin-dashboard.png) | ![Payment analytics](docs/screenshots/payments-analytics.png) |

---

## Architecture & Design System

```
┌──────────────────────────────────────────────────────────────────────┐
│                      Vanilla Frontend (/frontend)                    │
│  Guest Portal (/guest.html) │ Admin Portal (/index.html) │ Legal     │
│  Playfair Display + Plus Jakarta Sans • Wave-Z SVG • Zero Frameworks │
└─────────────────────────────────┬────────────────────────────────────┘
                                  │ HTTP / JSON REST API (fetch)
                                  ▼
┌──────────────────────────────────────────────────────────────────────┐
│                       Python Flask API (/backend)                    │
│  app.py launcher -> backend/app.py (Port 5000)                       │
│  Auth • Rooms • Customers • Reservations • Payments • Admin Stats    │
└─────────────────────────────────┬────────────────────────────────────┘
                                  │ mysql-connector-python
                                  ▼
┌──────────────────────────────────────────────────────────────────────┐
│                      MySQL Database (hotel_booking)                  │
│  rooms • customers • reservations • payments                         │
└──────────────────────────────────────────────────────────────────────┘
```

### Midnight Sapphire & Gold Design System
- **Color Palette:** Light-first canvas (`#F4F6FA`) paired with crisp white cards (`#FFFFFF`), Midnight Sapphire navigation surfaces (`#0F172A` to `#172033`), Royal Indigo interactive accents (`#4F46E5`), and warm Champagne Gold highlights (`#D97706` / `#F59E0B`). No `backdrop-filter` glassmorphism is used anywhere.
- **Typography:** Google Fonts **Playfair Display** (weights `600`, `700`) for editorial headings and **Plus Jakarta Sans** (weights `400`, `500`, `600`, `700`) for UI controls, data tables, and financial figures.
- **Brand Identity:** Custom inline **Wave-Z SVG** emblem and bespoke favicon shared across the Guest Portal, Admin Portal, and Legal Pages.
- **Zero External UI or Chart Frameworks:** Built with 100% pure HTML5, CSS3, ES6+ JavaScript, and inline SVG graphics (no Chart.js, D3, Tailwind, or Bootstrap).

---

## Key Features

### Guest Booking Portal (`/guest.html`)
- **Date-Overlap Availability Search:** Filter available suites by check-in/check-out dates, guest count, and room type (`Standard`, `Deluxe`, `Suite`, `Penthouse`), with booked dates dynamically reflected from the backend.
- **3-Step Guided Checkout:** Room selection, guest profile details, and booking summary with automatic night count and **12% GST** tax calculation.
- **Instant Printable Confirmation Receipt:** Generates a reservation reference (e.g., `ZAY-...`) with a print-ready confirmation card.
- **Self-Service Booking Lookup & Cancellation:** Look up existing reservations by booking ID, email, or phone number, and cancel eligible stays with clear **48-hour refund tiers**:
  - `> 48 hours` before check-in: **100% full refund**
  - `<= 48 hours` before check-in: **50% partial refund**

### Admin Portal (`/index.html`)
- **Split-Card Login Screen:** Centered Midnight Sapphire & white editorial split-card login screen (`POST /api/auth/login`) with session persistence and role verification. Default credentials: **`admin` / `admin123`**.
- **Collapsible Midnight Sapphire Sidebar:** Smooth toggle between `252px` expanded and `68px` collapsed icon-rail states, complete with a **Gold Bending Nav Indicator** for the active route (`#dashboard`, `#rooms`, `#customers`, `#bookings`, `#payments`).
- **Live Executive KPI Dashboard:** Real-time cards powered by `/api/admin/stats` (`total_bookings`, `total_revenue`, `available_rooms`, `confirmed_stays`) with Indian Rupee formatting (`₹`) and recent activity tables.
- **Full CRUD Management Modals:** Dedicated modals (`#modal-room`, `#modal-customer`, `#modal-booking`, `#detailModal`) for creating, editing, inspecting, checking in/out, and deleting rooms, guests, and reservations.
- **Pure-SVG Isometric 3D Payment Analytics:**
  - **3D Isometric Cashflow Pillars:** Collected vs. Refunded revenue pillars by room category with crisp orthographic faces, gridlines, and hover tooltips.
  - **3D Extruded Gold Net Revenue Ribbon:** Continuous 3D ribbon spine tracking net revenue (`Collected - Refunded`) across room categories, synced to the pillar scale.
  - **3D Payment Method Ring:** Pure-SVG concentric 3D ring breakdown (`UPI`, `Card`, `Cash`) with an integrated SVG center readout and interactive legend.
  - **Payment Ledger & Refunds:** Record payments and trigger partial/full refunds directly from the ledger.

### Legal & Policy Pages (`/pages/terms.html`, `/pages/privacy.html`)
- **Editorial Policy Layout:** Matching Midnight Sapphire header/footer, sticky quick-navigation sidebar, structured policy cards, and support contacts (`desk@thezayra.in` and `privacy@thezayra.in`).

---

## Security

The application includes several security safeguards:

- Admin passwords are stored as Werkzeug password hashes; the login endpoint compares hashes rather than storing or returning passwords.
- Admin-only API routes use an authentication decorator, and signed bearer tokens expire after seven days.
- Database reads and writes use parameterized SQL values to keep user input separate from query text.
- Session cookies are `HttpOnly` and `SameSite=Lax`; they use the `Secure` flag by default when debug mode is disabled.
- Credentialed CORS requests are limited to the configured origins. The defaults are the local development origins.
- Responses include browser security headers, and API responses are marked non-cacheable.

### Before deployment

- Replace the sample admin credentials (`admin` / `admin123`) with a strong, unique password. The seed script is for local demonstration and inserts this account.
- Set a unique, long `FLASK_SECRET_KEY`; never use a development or example value.
- Serve the app over HTTPS and keep `SESSION_COOKIE_SECURE=True` (the default with debug mode disabled).
- Set `FLASK_DEBUG=False` and configure `CORS_ORIGINS` with only the exact trusted origins that need cross-origin access.
- Use a dedicated MySQL account with only the privileges this app needs, and keep database credentials in the untracked `.env` file.
- Do not use the sample customer, booking, or payment records with real personal or payment data.

---

## Folder Structure

```text
Hotel Booking Website/
├── app.py                     # Root launcher (sets cwd to backend/ and runs backend/app.py)
├── requirements.txt           # Python dependencies
├── .env                       # Local environment variables (not committed)
├── LICENSE                    # MIT License
├── README.md                  # Project documentation
├── docs/
│   └── screenshots/           # README product screenshots
├── tests/
│   └── test_security.py       # Flask security configuration tests
├── backend/
│   ├── app.py                 # Flask app factory, static file serving, no-cache headers
│   ├── config.py              # Environment & DB configuration
│   ├── db.py                  # MySQL connection pool helpers
│   ├── helpers.py             # Auth decorators & response utilities
│   ├── schema.sql             # Database schema (rooms, customers, reservations, payments)
│   ├── seed.sql               # Initial sample data & admin user seed
│   └── routes/
│       ├── auth.py            # /api/auth/* and /api/admin/stats
│       ├── rooms.py           # /api/rooms/*
│       ├── customers.py       # /api/customers/*
│       ├── bookings.py        # /api/reservations/* and /api/bookings/*
│       └── payments.py        # /api/payments/*
├── database/
│   ├── schema.sql             # Reference database schema copy
│   └── seed.sql               # Reference seed script copy
└── frontend/
    ├── index.html             # Admin Portal SPA shell
    ├── guest.html             # Guest Booking Portal
    ├── css/
    │   ├── styles.css         # Global design tokens, login screen, base components
    │   ├── sidebar.css        # Midnight Sapphire sidebar & Gold Bending Nav Indicator
    │   ├── dashboard.css      # Admin KPIs, tables, modals & 3D analytics charts
    │   └── guest.css          # Guest portal hero, booking steps, cards & receipt
    ├── js/
    │   ├── api.js             # Fetch wrapper & endpoint helpers
    │   ├── auth.js            # Admin session login/logout & route guard
    │   ├── sidebar.js         # Sidebar collapse/mobile drawer & active indicator
    │   ├── router.js          # Hash routing (#dashboard, #rooms, #customers, #bookings, #payments)
    │   ├── dashboard.js       # Admin overview KPIs & summary view
    │   ├── rooms.js           # Rooms CRUD & filtering
    │   ├── customers.js       # Customers CRUD & search
    │   ├── bookings.js        # Reservations workflow, status filters & detail modal
    │   ├── payments.js        # Payment ledger, refunds & Pure-SVG 3D Analytics
    │   ├── guest.js           # Guest search, 3-step checkout, receipt & cancellation
    │   └── theme.js           # Theme utilities
    └── pages/
        ├── terms.html         # Terms & Conditions (desk@thezayra.in)
        └── privacy.html       # Privacy Policy (privacy@thezayra.in)
```

---

## Setup & Run Instructions

### Prerequisites
- **Python 3.10+**
- **MySQL Server 8.0+** running locally

### 1. Create a Virtual Environment & Install Dependencies
From the project root (`Hotel Booking Website/`):

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

*(On macOS/Linux, activate with `source .venv/bin/activate`.)*

### 2. Initialize the MySQL Database
Load the schema and seed data into your local MySQL server:

```bash
mysql -u root -p < backend/schema.sql
mysql -u root -p hotel_booking < backend/seed.sql
```

### 3. Configure `.env`
Create or update `.env` in the project root with your database credentials and Flask settings:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=hotel_booking
FLASK_SECRET_KEY=<paste-a-generated-secret-here>
FLASK_DEBUG=False
SESSION_COOKIE_SECURE=False
CORS_ORIGINS=http://localhost:5000,http://127.0.0.1:5000
```

Generate a unique secret key with `python -c "import secrets; print(secrets.token_urlsafe(48))"` and paste the output as `FLASK_SECRET_KEY`. Keep `SESSION_COOKIE_SECURE=False` only for local HTTP development; use `True` when serving the application over HTTPS. Debug mode is off by default, and a secret key is required when it is off.

### 4. Start the Application
Run the root launcher from the project root:

```bash
python app.py
```

The Flask server starts on **`http://localhost:5000`** with static asset caching disabled for HTML/CSS/JS development updates.

### Portals & Default Credentials

| Surface | URL | Notes |
| --- | --- | --- |
| **Guest Portal** | `http://localhost:5000/guest.html` | Public room search, booking & self-service lookup |
| **Admin Portal** | `http://localhost:5000/index.html` | Default login: `admin` / `admin123` |
| **Terms & Conditions** | `http://localhost:5000/pages/terms.html` | Contact: `desk@thezayra.in` |
| **Privacy Policy** | `http://localhost:5000/pages/privacy.html` | Contact: `privacy@thezayra.in` |

---

## REST API Endpoint Summary

### Authentication & Admin
| Method | Endpoint | Description | Auth Required |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Authenticate admin user and start session | Public |
| `POST` | `/api/auth/logout` | Clear active admin session | Public |
| `GET` | `/api/auth/me` | Return current authenticated admin user | Admin |
| `GET` | `/api/admin/stats` | Fetch dashboard KPIs (`total_bookings`, `total_revenue`, `available_rooms`, `confirmed_stays`) | Admin |

### Rooms
| Method | Endpoint | Description | Auth Required |
| --- | --- | --- | --- |
| `GET` | `/api/rooms` | List all rooms | Public |
| `GET` | `/api/rooms/available` | Search rooms free between check-in and check-out dates | Public |
| `GET` | `/api/rooms/<id>` | Get single room details | Public |
| `GET` | `/api/rooms/<id>/booked-dates` | Get reserved date ranges for a room | Public |
| `POST` | `/api/rooms` | Create a new room | Admin |
| `PUT` | `/api/rooms/<id>` | Update room details or status | Admin |
| `DELETE` | `/api/rooms/<id>` | Delete a room | Admin |

### Customers
| Method | Endpoint | Description | Auth Required |
| --- | --- | --- | --- |
| `GET` | `/api/customers` | List all guests (supports search filters) | Admin |
| `GET` | `/api/customers/<id>` | Get single guest profile and stay stats | Admin |
| `POST` | `/api/customers` | Create or look up a guest profile during checkout | Public |
| `PUT` | `/api/customers/<id>` | Update guest contact or ID details | Admin |
| `DELETE` | `/api/customers/<id>` | Delete a guest record | Admin |

### Reservations
*(Also accessible via `/api/bookings` alias routes.)*

| Method | Endpoint | Description | Auth Required |
| --- | --- | --- | --- |
| `GET` | `/api/reservations` | List all reservations (filterable by status/dates) | Admin |
| `GET` | `/api/reservations/<identifier>` | Look up a reservation by numeric ID or booking code | Public |
| `POST` | `/api/reservations` | Create a new reservation with server-side overlap & tax checks | Public |
| `POST` | `/api/reservations/<identifier>/confirm` | Confirm a pending reservation | Public |
| `POST` | `/api/reservations/<identifier>/cancel` | Cancel reservation and apply 48h refund tier policy | Public |
| `PUT` | `/api/reservations/<identifier>` | Update reservation dates, room, or lifecycle status | Admin |
| `DELETE` | `/api/reservations/<identifier>` | Delete/cancel reservation record | Public |

### Payments
| Method | Endpoint | Description | Auth Required |
| --- | --- | --- | --- |
| `GET` | `/api/payments` | List all payment transactions and summary totals | Admin |
| `GET` | `/api/payments/<id>` | Get single payment transaction details | Admin |
| `POST` | `/api/payments` | Record a new payment against a reservation | Admin |
| `POST` | `/api/payments/<id>/refund` | Issue a refund on a paid transaction | Admin |

---

## License

This project is distributed under the [MIT License](LICENSE).
