# CRM API Contract (v1)

Base URL: `http://localhost:4000/api`
Auth: `Authorization: Bearer <accessToken>` on all routes except `/auth/register`, `/auth/login`, `/auth/refresh`.

All list endpoints share query params: `page` (1), `limit` (10), `search`, `sort`, `order` (`asc|desc`).
List response envelope:
```json
{ "data": [ ... ], "meta": { "page": 1, "limit": 10, "total": 312, "totalPages": 32 } }
```
Error envelope: `{ "error": { "message": string, "code": string, "details"?: any } }` with proper HTTP status.

## Roles & Permissions
- `ADMIN`  → all permissions, incl. `users:*`, `audit:read`
- `MANAGER`→ `contacts:*`, `deals:*`, `reports:read`, `analytics:read`
- `STAFF`  → `contacts:read`, `contacts:write`, `deals:read`, `analytics:read`

Permission strings: `users:read|write|delete`, `contacts:read|write|delete`, `deals:read|write|delete`, `reports:read`, `analytics:read`, `audit:read`.

## Auth
- `POST /auth/register` body `{name,email,password}` → 201 `{user}`
- `POST /auth/login` body `{email,password}` → `{accessToken, refreshToken, user}`
- `POST /auth/refresh` body `{refreshToken}` → `{accessToken}`
- `POST /auth/logout` → 204
- `GET  /auth/me` → `{user}` (user includes `role` and flattened `permissions: string[]`)

## Users (ADMIN)
- `GET /users` → paginated users
- `POST /users` `{name,email,password,role}`
- `PATCH /users/:id` `{name?,role?}`
- `DELETE /users/:id`

## Contacts
- `GET /contacts` params + `stage?` (filters via linked deal stage optional)
- `GET /contacts/:id`
- `POST /contacts` `{name,email,company,phone}`
- `PATCH /contacts/:id`
- `DELETE /contacts/:id`

## Deals
- `GET /deals` params + `stage?` (LEAD|QUALIFIED|PROPOSAL|NEGOTIATION|WON|LOST)
- `POST /deals` `{title,contactId,value,stage}`
- `PATCH /deals/:id`  (used to move stage)
- `DELETE /deals/:id`

## Analytics (`analytics:read`)
- `GET /analytics/summary` → `{revenueMtd, revenueDeltaPct, activeDeals, winRate, newContacts, contactsDeltaPct}`
- `GET /analytics/revenue?range=12m|6m|30d` → `{ points: [{label, actual, target}] }`
- `GET /analytics/pipeline` → `{ stages: [{stage, count, value}] }`
- `GET /analytics/winloss` → `{ won, open, lost }` (counts)

## Reports (`reports:read`)
- `GET /reports/contacts.xlsx` → xlsx download (respects same filters as /contacts)
- `GET /reports/contacts.pdf`  → pdf download

## Audit Logs (`audit:read`)
- `GET /audit-logs` → paginated `{action, entity, entityId, user, createdAt, meta}`

## Notifications
- `GET /notifications` → `{data:[{id,title,body,read,createdAt}], unread:number}`
- `PATCH /notifications/:id/read` → 204

## Users create/update envelope note
`POST /users` and `PATCH /users/:id` return `{ user }` (NOT `{data}`). `GET /users` uses the standard `{data, meta}` list envelope. Each user = `{id,name,email,avatarColor,createdAt,role,permissions[]}`.

---

# Modules added later: HRIS / Inventory / Finance
All money fields (`salary`, `price`, `amount`) are returned as **numbers** (not Decimal strings). All list endpoints use the standard `{data, meta}` envelope + shared query params (`page,limit,search,sort,order`). Single create/update return `{data: <entity>}`, delete → 204.

## HRIS (`hr:read|write|delete`)
Entity Employee = `{id,name,email,position,department:{id,name},salary:number,status,hireDate,createdAt}`; status ∈ ACTIVE|ON_LEAVE|TERMINATED.
- `GET /hr/employees` + filters `status?`, `departmentId?`
- `POST /hr/employees` `{name,email,position,departmentId,salary,status?,hireDate?}`
- `PATCH /hr/employees/:id`
- `DELETE /hr/employees/:id`
- `GET /hr/departments` → `{data:[{id,name}]}` (unpaginated, for selects)
- `GET /hr/summary` → `{headcount, active, onLeave, terminated, avgSalary, byDepartment:[{department,count}]}`

## Inventory (`inventory:read|write|delete`)
Entity Product = `{id,sku,name,category,price:number,stock,reorderLevel,createdAt}`. `lowStock` = stock ≤ reorderLevel.
- `GET /inventory/products` + filters `category?`, `lowStock?=true`
- `POST /inventory/products` `{sku,name,category,price,stock,reorderLevel}`
- `PATCH /inventory/products/:id`
- `DELETE /inventory/products/:id`
- `GET /inventory/summary` → `{totalProducts, totalStockValue, lowStockCount, byCategory:[{category,count,value}]}`

## Finance (`finance:read|write|delete`)
Entity Invoice = `{id,number,clientName,amount:number,status,issueDate,dueDate,createdAt}`; status ∈ DRAFT|SENT|PAID|OVERDUE.
- `GET /finance/invoices` + filter `status?`
- `POST /finance/invoices` `{number,clientName,amount,status?,issueDate?,dueDate}`
- `PATCH /finance/invoices/:id`
- `DELETE /finance/invoices/:id`
- `GET /finance/summary` → `{totalInvoiced, paid, outstanding, overdueCount, byStatus:[{status,count,amount}], monthlyRevenue:[{label,amount}]}`

---

# Later additions: password flow, global search, notifications

## Auth — password flow
- `POST /auth/forgot-password` `{email}` → always `200 {message}` (no user-existence leak). In non-production also returns `{resetUrl}` for convenience. Creates a single-use PasswordResetToken (hashed, 1h expiry) and "sends" an email (dev: logged to server console).
- `POST /auth/reset-password` `{token, newPassword}` → validates (hash lookup, not used, not expired), updates password, marks token used, revokes all refresh tokens. `200 {message}` or 400 on invalid/expired.
- `POST /auth/change-password` (auth) `{currentPassword, newPassword}` → 204 (already implemented).

## Global search
- `GET /search?q=<term>` (auth) → `{ contacts:[{id,name,company}], deals:[{id,title,stage}], employees:[{id,name,position}], products:[{id,name,sku}], invoices:[{id,number,clientName}], users:[{id,name,email}] }`. Each group limited to ~5. Only include groups the caller has read permission for (contacts→contacts:read, deals→deals:read, employees→hr:read, products→inventory:read, invoices→finance:read, users→users:read). Empty `q` → all-empty groups.

## Notifications (addition)
- `PATCH /notifications/read-all` → 204 (mark all of caller's notifications read).

## Permission matrix (updated)
- ADMIN → all incl. `hr:*`, `inventory:*`, `finance:*`
- MANAGER → `hr:read`, `inventory:read|write`, `finance:read|write` (+ existing contacts/deals/reports/analytics)
- STAFF → `inventory:read`, `finance:read` (+ existing contacts:read|write, deals:read, analytics:read)
