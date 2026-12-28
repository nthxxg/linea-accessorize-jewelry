# Linea Jewelry

Linea Jewelry is an online jewelry shop with an admin site: React, Express and PostgreSQL. The user interface is in Vietnamese.

This is a portfolio demo that runs on a local machine, not a real shop. The shop name, address, phone number and email addresses in the app are made up.

I also tested this app as a QA project: test plan, 158 test cases, 61 bug reports, API and browser tests in CI. See [linea-qa-portfolio](https://github.com/nthxxg/linea-qa-portfolio).

| Home | Product |
|---|---|
| ![Home page with a large banner](docs/images/home.jpg) | ![Product page with material, size and price](docs/images/product.jpg) |

| Checkout | Admin dashboard |
|---|---|
| ![Checkout page with delivery form and order total](docs/images/checkout.jpg) | ![Admin dashboard with sales figures](docs/images/admin-dashboard.jpg) |

## Features

| Role | Can do |
|---|---|
| Guest | Browse, search and filter products, use a cart and a voucher, order with an email address |
| Customer | Order history, order status, cancel an order, request a return, saved addresses |
| Staff | Products, orders, return requests, stock, goods receipts |
| Admin | Everything staff can do, plus approvals, refunds, vouchers, suppliers, staff accounts, reports, settings |

## Technology

| Part | Tools |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Query, Zustand |
| Backend | Express 4, TypeScript, Prisma, Zod, JWT, Swagger |
| Database | PostgreSQL |
| Other services | VNPay sandbox (payment), Cloudinary (images), SMTP (email) |

## Run it locally

You need Node.js 20.11 or newer, npm, and PostgreSQL. Tested with Node.js 24 and PostgreSQL 16 on macOS.

**1. Get the code and create a database**

```bash
git clone https://github.com/nthxxg/linea-accessorize-jewelry.git
cd linea-accessorize-jewelry
createdb linea_jewelry
```

**2. Set up the backend**

```bash
cd backend
npm ci
cp .env.example .env
```

Open `backend/.env` and put your PostgreSQL user and password in `DATABASE_URL` and `DIRECT_URL`. The other values work as they are for a first run.

**3. Create the tables, add demo data and start the backend**

```bash
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

**4. Start the frontend in a second terminal**, from the project folder

```bash
cd frontend
npm ci
cp .env.example .env
npm run dev
```

| Open | Address |
|---|---|
| Shop | <http://localhost:8080> |
| Admin site (sign in as admin or staff first) | <http://localhost:8080/quan-tri> |
| API documentation (Swagger) | <http://localhost:3001/api-docs> |

### Demo accounts

Created by the seed script. The passwords are public, so use this data only on a local machine.

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Staff | `staff` | `staff123` |
| Customer | `customer1` | `customer123` |

### Optional services

| Service | Without it |
|---|---|
| SMTP | Emails go to a temporary [Ethereal](https://ethereal.email) test inbox. The link to each email is printed in the backend log. This needs an internet connection |
| Cloudinary | Uploading images does not work |
| VNPay sandbox | Paying with VNPay does not work. Cash on delivery does |

`backend/.env.example` explains how to set up each one.

### Checks

| Folder | Command | What it checks |
|---|---|---|
| `backend/` | `npm test` | Price rules and hiding of the cost price |
| `backend/` | `npm run docs:check` | Swagger matches the routes |
| `frontend/` | `npm test` | Unit tests |
| `frontend/` | `npm run lint` | Code style |

## Documentation

All pages are listed in [docs/README.md](docs/README.md).

| Document | Content |
|---|---|
| [Requirements](docs/requirements/README.md) | Requirements, business rules, use cases, diagrams |
| [Architecture](docs/architecture/README.md) | Layers, sign-in, orders, payment |
| [Database](docs/database/README.md) | 36 tables with diagrams |
| [API](docs/api-specification/README.md) | Swagger, Postman, list of endpoints |

## Known limitations

The QA result of 25/12/2026 is Go for a local demo and No-Go for production.

- 50 known bugs are open, none critical and 23 major. The list is in the [QA repository](https://github.com/nthxxg/linea-qa-portfolio/tree/main/bug-reports).
- The product review form says that the review was sent, but it does not call the API, so nothing is saved.
- The wishlist page works, but the heart button does not add products to it.
- Blog pages show sample posts, not posts from the database.
- Some admin settings, such as delivery zones, have no effect. Delivery always costs 30,000 VND.
- Admins can manage home page banners, but the shop does not show them.
- A product in two materials, such as gold and silver, cannot have a separate price in the admin form (LQ-112). The workaround is one product per material.
- The first page load is slow on mobile because of large images (LQ-104).
- `npm audit` on 25/12/2026 reported 22 vulnerable packages in the backend (1 critical) and 34 in the frontend (4 critical), development tools included.

The status of every feature is in [Functional requirements](docs/requirements/functional-requirements.md).

## License

The code is under the [MIT License](LICENSE). The license does not cover the images, which may not be reused.

