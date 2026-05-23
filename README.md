# GLAW Internal Management

Web app nội bộ quản lý HR, CRM, tài chính và vận hành cho GLAW.

## Tech stack

- **Backend:** Node.js, Express, Prisma, PostgreSQL
- **Frontend:** React, Vite, TailwindCSS, React Query
- **Auth:** JWT (access 15m + refresh 7d) trong HttpOnly cookies

## Khởi chạy nhanh (Docker)

```bash
cp .env.example .env
docker compose up -d postgres   # PostgreSQL chạy cổng 5433 (tránh xung đột với Postgres local)
cd backend && npm install && npx prisma migrate dev && npm run db:seed
npm run dev
```

Terminal khác:

```bash
cd frontend && npm install && npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:3001/api
- Tài khoản mặc định: `admin` / `Admin@123` (đổi ngay sau lần đăng nhập đầu)

## Cấu trúc

## Modules đã triển khai

| Module | API | UI |
|--------|-----|-----|
| Auth & Users | ✓ | ✓ |
| HR (employees, payroll, leave, attendance) | ✓ | ✓ |
| Catalog (sources, services) | ✓ | ✓ |
| CRM (companies, contacts, deals, recurring) | ✓ | ✓ |
| Finance (invoices, payments, quotations, commissions) | ✓ | ✓ |
| Operations (tasks, activities, reminders) | ✓ | ✓ |
| Admin (audit, email settings) | ✓ | ✓ |
| Email queue + cron jobs | ✓ | — |

Đăng nhập: `admin` / `Admin@123`
