# 🏨 Hotel Grand — Management System

A diploma project: a full-stack hotel booking management system built with **Flask + MySQL + plain HTML/CSS/JS**.

---

## Project Structure

```
Hotel Booking Website/
├── backend/
│   ├── app.py          ← Flask entry point
│   ├── config.py       ← reads .env settings
│   ├── db.py           ← MySQL helpers (query / execute)
│   ├── schema.sql      ← creates all tables
│   ├── seed.sql        ← sample data
│   └── routes/
│       ├── rooms.py
│       ├── customers.py
│       ├── bookings.py
│       ├── payments.py
│       └── auth.py
├── frontend/
│   ├── index.html      ← single HTML file (SPA shell)
│   ├── css/
│   │   ├── styles.css
│   │   ├── sidebar.css
│   │   └── dashboard.css
│   └── js/
│       ├── api.js           ← fetch() helper
│       ├── theme.js         ← dark/light mode
│       ├── sidebar.js       ← sidebar toggle
│       ├── spacing-tips.js  ← dev console hints
│       ├── router.js        ← hash-based routing
│       ├── dashboard.js
│       ├── rooms.js
│       ├── customers.js
│       ├── bookings.js
│       ├── payments.js
│       └── auth.js
├── .env                ← your database credentials (never commit this)
├── requirements.txt
└── README.md
```

---

## ⚙️ Step-by-Step Setup

### 1 — Install Python packages

```bash
cd "Hotel Booking Website"
pip install -r requirements.txt
```

### 2 — Set up the database

Make sure MySQL is running, then run:

```bash
mysql -u root -p < backend/schema.sql
mysql -u root -p hotel_booking < backend/seed.sql
```

> The first command creates the database and all tables.
> The second command adds sample rooms, customers, bookings, and an admin user.

### 3 — Configure your database credentials

Edit the `.env` file:

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_actual_password
DB_NAME=hotel_booking
FLASK_SECRET_KEY=any-random-string
FLASK_DEBUG=True
```

### 4 — Run the Flask server

```bash
cd backend
python app.py
```

You should see:
```
* Running on http://127.0.0.1:5000
```

### 5 — Open the website

Visit **http://localhost:5000** in your browser.

---

## 🔐 Default Login

| Username | Password  |
|----------|-----------|
| `admin`  | `admin123` |

> Created by `seed.sql`. Change it after your first login.

---

## 🌐 API Endpoints

| Resource   | GET all          | GET one             | POST (create)    | PUT (update)        | DELETE           |
|------------|------------------|---------------------|------------------|---------------------|------------------|
| Rooms      | `/api/rooms`     | `/api/rooms/<id>`   | `/api/rooms`     | `/api/rooms/<id>`   | `/api/rooms/<id>`|
| Customers  | `/api/customers` | `/api/customers/<id>` | `/api/customers` | `/api/customers/<id>` | `/api/customers/<id>` |
| Bookings   | `/api/bookings`  | `/api/bookings/<id>` | `/api/bookings`  | `/api/bookings/<id>` | `/api/bookings/<id>` |
| Payments   | `/api/payments`  | `/api/payments/<id>` | `/api/payments`  | —                   | —                |
| Auth       | `/api/auth/me`   | —                   | `/api/auth/login` | —                  | —                |

All endpoints return **JSON only**.

---

## 🛠️ Tech Stack

| Layer    | Technology |
|----------|------------|
| Frontend | HTML 5, CSS 3, Vanilla JavaScript |
| Backend  | Python 3, Flask 3 |
| Database | MySQL 8, mysql-connector-python |
| Config   | python-dotenv (.env file) |

---

## 📝 Notes

- No frameworks, no build tools — everything runs as-is.
- The `.env` file is listed in `.gitignore` — never commit real passwords.
- Each `js/<page>.js` file has a `// TODO` comment where the actual page UI will be built next.
