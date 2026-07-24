/**
 * Offline fallback datasets.
 *
 * Every GET the app performs has a realistic mock here so the frontend stays
 * usable when the backend is unreachable ("demo mode"). Shapes mirror
 * `src/types` exactly. Money fields are plain numbers.
 */
import type {
  AnalyticsPipeline,
  AnalyticsRevenue,
  AnalyticsSummary,
  AnalyticsWinLoss,
  AuditLog,
  Contact,
  Deal,
  DealStage,
  Department,
  Employee,
  FinanceSummary,
  HrSummary,
  InventorySummary,
  Invoice,
  ListQuery,
  NotificationsResponse,
  Paginated,
  Product,
  RevenuePoint,
  RevenueRange,
  User,
} from "@/types";

/* ------------------------------------------------------------------ */
/* Generic helpers                                                     */
/* ------------------------------------------------------------------ */

/** Deterministic pseudo-random from a seed, so datasets are stable. */
function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function daysAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString();
}

function daysAhead(n: number): string {
  return new Date(Date.now() + n * 86_400_000).toISOString();
}

/** Search + sort + page an in-memory array into the standard envelope. */
export function paginate<T extends Record<string, unknown>>(
  rows: T[],
  q: ListQuery,
  searchFields: (keyof T)[] = []
): Paginated<T> {
  let out = rows;

  const term = q.search?.trim().toLowerCase();
  if (term && searchFields.length) {
    out = out.filter((row) =>
      searchFields.some((f) =>
        String(row[f] ?? "")
          .toLowerCase()
          .includes(term)
      )
    );
  }

  if (q.sort) {
    const key = q.sort;
    const dir = q.order === "asc" ? 1 : -1;
    out = [...out].sort((a, b) => {
      const av = a[key as keyof T];
      const bv = b[key as keyof T];
      if (typeof av === "number" && typeof bv === "number") {
        return (av - bv) * dir;
      }
      return String(av ?? "").localeCompare(String(bv ?? "")) * dir;
    });
  }

  const page = q.page ?? 1;
  const limit = q.limit ?? 10;
  const total = out.length;
  const start = (page - 1) * limit;
  return {
    data: out.slice(start, start + limit),
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

/* ------------------------------------------------------------------ */
/* Analytics                                                           */
/* ------------------------------------------------------------------ */

export const mockSummary: AnalyticsSummary = {
  revenueMtd: 284_500,
  revenueDeltaPct: 12.4,
  activeDeals: 37,
  winRate: 58.2,
  newContacts: 46,
  contactsDeltaPct: 8.1,
};

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function mockRevenue(range: RevenueRange): AnalyticsRevenue {
  const rnd = seeded(42);
  const full: RevenuePoint[] = MONTHS.map((label, i) => {
    const base = 180_000 + i * 9_000;
    const actual = Math.round(base + (rnd() - 0.4) * 40_000);
    return { label, actual, target: base + 6_000 };
  });
  if (range === "6m") return { points: full.slice(-6) };
  if (range === "30d") {
    const rnd2 = seeded(7);
    return {
      points: Array.from({ length: 6 }, (_, i) => {
        const label = `D${i * 5 + 1}`;
        const actual = Math.round(9_000 + rnd2() * 6_000);
        return { label, actual, target: 11_000 };
      }),
    };
  }
  return { points: full };
}

export const mockPipeline: AnalyticsPipeline = {
  stages: [
    { stage: "LEAD", count: 24, value: 312_000 },
    { stage: "QUALIFIED", count: 18, value: 486_000 },
    { stage: "PROPOSAL", count: 12, value: 528_000 },
    { stage: "NEGOTIATION", count: 8, value: 402_000 },
    { stage: "WON", count: 15, value: 690_000 },
    { stage: "LOST", count: 6, value: 148_000 },
  ],
};

export const mockWinLoss: AnalyticsWinLoss = { won: 15, open: 62, lost: 6 };

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

export const mockUsers: User[] = [
  {
    id: "u-1",
    name: "Ava Thornton",
    email: "ava@novacrm.io",
    role: "ADMIN",
    permissions: [],
    createdAt: daysAgo(420),
  },
  {
    id: "u-2",
    name: "Marcus Lee",
    email: "marcus@novacrm.io",
    role: "MANAGER",
    permissions: [],
    createdAt: daysAgo(300),
  },
  {
    id: "u-3",
    name: "Priya Nair",
    email: "priya@novacrm.io",
    role: "MANAGER",
    permissions: [],
    createdAt: daysAgo(250),
  },
  {
    id: "u-4",
    name: "Diego Alvarez",
    email: "diego@novacrm.io",
    role: "STAFF",
    permissions: [],
    createdAt: daysAgo(180),
  },
  {
    id: "u-5",
    name: "Sofia Rossi",
    email: "sofia@novacrm.io",
    role: "STAFF",
    permissions: [],
    createdAt: daysAgo(120),
  },
  {
    id: "u-6",
    name: "Kenji Watanabe",
    email: "kenji@novacrm.io",
    role: "STAFF",
    permissions: [],
    createdAt: daysAgo(60),
  },
];

export function mockUserList(q: ListQuery): Paginated<User> {
  let rows = mockUsers;
  if (q.role) rows = rows.filter((u) => u.role === q.role);
  return paginate(rows as unknown as Record<string, unknown>[], q, [
    "name",
    "email",
  ]) as unknown as Paginated<User>;
}

/* ------------------------------------------------------------------ */
/* Contacts                                                            */
/* ------------------------------------------------------------------ */

const COMPANIES = [
  "Acme Inc.", "Globex", "Initech", "Umbrella Co.", "Soylent",
  "Hooli", "Vehement", "Massive Dynamic", "Stark Industries", "Wayne Enterprises",
  "Wonka", "Cyberdyne", "Tyrell Corp", "Aperture", "Black Mesa",
];
const FIRST = [
  "Jane", "Robert", "Emily", "Liam", "Noah", "Olivia", "Mia", "Lucas",
  "Ethan", "Amara", "Chloe", "Ivan", "Nadia", "Omar", "Yuki", "Zoe",
  "Hana", "Leo", "Ruth", "Sam", "Tara", "Uma", "Victor", "Wade",
];
const LAST = [
  "Cooper", "Fox", "Nguyen", "Patel", "Kim", "Silva", "Brown", "Novak",
  "Reyes", "Okoye", "Haddad", "Petrov", "Sato", "Muller", "Costa", "Diaz",
];
const STAGES: DealStage[] = [
  "LEAD", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "WON", "LOST",
];
const OWNERS = [
  { id: "u-1", name: "Ava Thornton", role: "ADMIN" as const },
  { id: "u-2", name: "Marcus Lee", role: "MANAGER" as const },
  { id: "u-4", name: "Diego Alvarez", role: "STAFF" as const },
];

export const mockContacts: Contact[] = Array.from({ length: 32 }, (_, i) => {
  const rnd = seeded(i + 1);
  const name = `${FIRST[i % FIRST.length]} ${LAST[i % LAST.length]}`;
  const owner = OWNERS[i % OWNERS.length];
  return {
    id: `c-${i + 1}`,
    name,
    email: `${name.toLowerCase().replace(/\s+/g, ".")}@${COMPANIES[
      i % COMPANIES.length
    ]
      .toLowerCase()
      .replace(/[^a-z]/g, "")}.com`,
    company: COMPANIES[i % COMPANIES.length],
    phone: `+1 555 0${(100 + i).toString().padStart(3, "0")}`,
    stage: STAGES[i % STAGES.length],
    value: Math.round(8_000 + rnd() * 92_000),
    owner,
    lastActivityAt: daysAgo(Math.floor(rnd() * 40)),
    createdAt: daysAgo(60 + i),
  };
});

export function mockContactList(q: ListQuery): Paginated<Contact> {
  let rows = mockContacts;
  if (q.stage) rows = rows.filter((c) => c.stage === q.stage);
  return paginate(rows as unknown as Record<string, unknown>[], q, [
    "name",
    "company",
    "email",
  ]) as unknown as Paginated<Contact>;
}

/* ------------------------------------------------------------------ */
/* Deals                                                               */
/* ------------------------------------------------------------------ */

const DEAL_TITLES = [
  "Enterprise plan renewal", "Q4 expansion", "Pilot rollout", "Annual license",
  "Onboarding package", "Premium upgrade", "Platform migration", "Support retainer",
  "Data add-on", "Seat expansion", "Custom integration", "Multi-year contract",
  "Security tier", "API access bundle", "Training workshop",
];

export const mockDeals: Deal[] = Array.from({ length: 18 }, (_, i) => {
  const rnd = seeded(i + 100);
  const c = mockContacts[i % mockContacts.length];
  return {
    id: `d-${i + 1}`,
    title: DEAL_TITLES[i % DEAL_TITLES.length],
    value: Math.round(12_000 + rnd() * 120_000),
    stage: STAGES[i % STAGES.length],
    contact: { id: c.id, name: c.name, company: c.company },
    owner: {
      id: OWNERS[i % OWNERS.length].id,
      name: OWNERS[i % OWNERS.length].name,
      avatarColor: "#6d28d9",
    },
    createdAt: daysAgo(50 + i),
    updatedAt: daysAgo(i),
  };
});

export function mockDealList(q: ListQuery): Paginated<Deal> {
  let rows = mockDeals;
  if (q.stage) rows = rows.filter((d) => d.stage === q.stage);
  return paginate(rows as unknown as Record<string, unknown>[], q, [
    "title",
  ]) as unknown as Paginated<Deal>;
}

/* ------------------------------------------------------------------ */
/* Audit logs                                                          */
/* ------------------------------------------------------------------ */

const AUDIT_ACTIONS = ["CREATED", "UPDATED", "DELETED", "MOVED", "EXPORTED"];
const AUDIT_ENTITIES = ["Contact", "Deal", "User", "Invoice", "Product", "Employee"];

export const mockAuditLogs: AuditLog[] = Array.from({ length: 24 }, (_, i) => {
  const u = mockUsers[i % mockUsers.length];
  return {
    id: `a-${i + 1}`,
    action: AUDIT_ACTIONS[i % AUDIT_ACTIONS.length],
    entity: AUDIT_ENTITIES[i % AUDIT_ENTITIES.length],
    entityId: `${100 + i}`,
    user: { id: u.id, name: u.name },
    createdAt: daysAgo(Math.floor(i / 2)),
  };
});

export function mockAuditList(q: ListQuery): Paginated<AuditLog> {
  return paginate(mockAuditLogs as unknown as Record<string, unknown>[], q, [
    "action",
    "entity",
  ]) as unknown as Paginated<AuditLog>;
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

export const mockNotifications: NotificationsResponse = {
  data: [
    {
      id: "n-1",
      title: "New deal assigned",
      body: "Q4 expansion was assigned to you.",
      read: false,
      createdAt: daysAgo(0),
    },
    {
      id: "n-2",
      title: "Invoice overdue",
      body: "Invoice INV-1043 is now overdue.",
      read: false,
      createdAt: daysAgo(1),
    },
    {
      id: "n-3",
      title: "Contact added",
      body: "Priya Nair added a new contact.",
      read: true,
      createdAt: daysAgo(2),
    },
  ],
  unread: 2,
};

/* ------------------------------------------------------------------ */
/* HRIS                                                                */
/* ------------------------------------------------------------------ */

export const mockDepartments: Department[] = [
  { id: "dep-1", name: "Engineering" },
  { id: "dep-2", name: "Sales" },
  { id: "dep-3", name: "Marketing" },
  { id: "dep-4", name: "Operations" },
  { id: "dep-5", name: "Finance" },
  { id: "dep-6", name: "People" },
];

const POSITIONS = [
  "Software Engineer", "Account Executive", "Growth Marketer", "Ops Analyst",
  "Accountant", "Recruiter", "Product Manager", "Support Specialist",
  "Data Analyst", "Designer",
];
const EMP_STATUS: Employee["status"][] = ["ACTIVE", "ACTIVE", "ACTIVE", "ON_LEAVE", "TERMINATED"];

export const mockEmployees: Employee[] = Array.from({ length: 28 }, (_, i) => {
  const rnd = seeded(i + 500);
  const name = `${FIRST[(i + 3) % FIRST.length]} ${LAST[(i + 5) % LAST.length]}`;
  const dep = mockDepartments[i % mockDepartments.length];
  return {
    id: `e-${i + 1}`,
    name,
    email: `${name.toLowerCase().replace(/\s+/g, ".")}@novacrm.io`,
    position: POSITIONS[i % POSITIONS.length],
    department: dep,
    salary: Math.round(52_000 + rnd() * 88_000),
    status: EMP_STATUS[i % EMP_STATUS.length],
    hireDate: daysAgo(90 + i * 20),
    createdAt: daysAgo(90 + i * 20),
  };
});

export function mockEmployeeList(q: ListQuery): Paginated<Employee> {
  let rows = mockEmployees;
  if (q.status) rows = rows.filter((e) => e.status === q.status);
  if (q.departmentId) rows = rows.filter((e) => e.department.id === q.departmentId);
  return paginate(rows as unknown as Record<string, unknown>[], q, [
    "name",
    "email",
    "position",
  ]) as unknown as Paginated<Employee>;
}

export function mockHrSummary(): HrSummary {
  const active = mockEmployees.filter((e) => e.status === "ACTIVE").length;
  const onLeave = mockEmployees.filter((e) => e.status === "ON_LEAVE").length;
  const terminated = mockEmployees.filter((e) => e.status === "TERMINATED").length;
  const avgSalary = Math.round(
    mockEmployees.reduce((s, e) => s + e.salary, 0) / mockEmployees.length
  );
  const byDepartment = mockDepartments.map((d) => ({
    department: d.name,
    count: mockEmployees.filter((e) => e.department.id === d.id).length,
  }));
  return {
    headcount: mockEmployees.length,
    active,
    onLeave,
    terminated,
    avgSalary,
    byDepartment,
  };
}

/* ------------------------------------------------------------------ */
/* Inventory                                                           */
/* ------------------------------------------------------------------ */

const CATEGORIES = ["Hardware", "Accessories", "Software", "Networking", "Peripherals"];
const PRODUCT_NAMES = [
  "Wireless Mouse", "Mechanical Keyboard", "USB-C Hub", "27\" Monitor",
  "Laptop Stand", "Webcam HD", "Noise-cancel Headset", "Docking Station",
  "Ethernet Switch", "Router Pro", "SSD 1TB", "RAM 16GB",
  "Cloud License", "Antivirus Suite", "Backup Plan", "Desk Lamp",
];

export const mockProducts: Product[] = Array.from({ length: 26 }, (_, i) => {
  const rnd = seeded(i + 900);
  const stock = Math.round(rnd() * 120);
  const reorder = 20 + (i % 3) * 10;
  return {
    id: `p-${i + 1}`,
    sku: `SKU-${(1000 + i).toString()}`,
    name: PRODUCT_NAMES[i % PRODUCT_NAMES.length],
    category: CATEGORIES[i % CATEGORIES.length],
    price: Math.round(15 + rnd() * 480),
    stock,
    reorderLevel: reorder,
    createdAt: daysAgo(30 + i),
  };
});

export function mockProductList(q: ListQuery): Paginated<Product> {
  let rows = mockProducts;
  if (q.category) rows = rows.filter((p) => p.category === q.category);
  if (q.lowStock) rows = rows.filter((p) => p.stock <= p.reorderLevel);
  return paginate(rows as unknown as Record<string, unknown>[], q, [
    "sku",
    "name",
    "category",
  ]) as unknown as Paginated<Product>;
}

export function mockInventorySummary(): InventorySummary {
  const totalStockValue = mockProducts.reduce((s, p) => s + p.price * p.stock, 0);
  const lowStockCount = mockProducts.filter((p) => p.stock <= p.reorderLevel).length;
  const byCategory = CATEGORIES.map((category) => {
    const rows = mockProducts.filter((p) => p.category === category);
    return {
      category,
      count: rows.length,
      value: rows.reduce((s, p) => s + p.price * p.stock, 0),
    };
  });
  return {
    totalProducts: mockProducts.length,
    totalStockValue,
    lowStockCount,
    byCategory,
  };
}

/* ------------------------------------------------------------------ */
/* Finance                                                             */
/* ------------------------------------------------------------------ */

const INVOICE_STATUS: Invoice["status"][] = ["DRAFT", "SENT", "PAID", "PAID", "OVERDUE"];

export const mockInvoices: Invoice[] = Array.from({ length: 30 }, (_, i) => {
  const rnd = seeded(i + 1300);
  const status = INVOICE_STATUS[i % INVOICE_STATUS.length];
  const issued = 60 - i * 2;
  return {
    id: `inv-${i + 1}`,
    number: `INV-${1000 + i}`,
    clientName: COMPANIES[i % COMPANIES.length],
    amount: Math.round(1_500 + rnd() * 48_000),
    status,
    issueDate: daysAgo(Math.max(1, issued)),
    dueDate: status === "OVERDUE" ? daysAgo(5) : daysAhead(15 - (i % 20)),
    createdAt: daysAgo(Math.max(1, issued)),
  };
});

export function mockInvoiceList(q: ListQuery): Paginated<Invoice> {
  let rows = mockInvoices;
  if (q.status) rows = rows.filter((inv) => inv.status === q.status);
  return paginate(rows as unknown as Record<string, unknown>[], q, [
    "number",
    "clientName",
  ]) as unknown as Paginated<Invoice>;
}

export function mockFinanceSummary(): FinanceSummary {
  const totalInvoiced = mockInvoices.reduce((s, inv) => s + inv.amount, 0);
  const paid = mockInvoices
    .filter((inv) => inv.status === "PAID")
    .reduce((s, inv) => s + inv.amount, 0);
  const outstanding = mockInvoices
    .filter((inv) => inv.status === "SENT" || inv.status === "OVERDUE")
    .reduce((s, inv) => s + inv.amount, 0);
  const overdueCount = mockInvoices.filter((inv) => inv.status === "OVERDUE").length;
  const statuses: Invoice["status"][] = ["DRAFT", "SENT", "PAID", "OVERDUE"];
  const byStatus = statuses.map((status) => {
    const rows = mockInvoices.filter((inv) => inv.status === status);
    return {
      status,
      count: rows.length,
      amount: rows.reduce((s, inv) => s + inv.amount, 0),
    };
  });
  const rnd = seeded(77);
  const monthlyRevenue = MONTHS.map((label) => ({
    label,
    amount: Math.round(28_000 + rnd() * 42_000),
  }));
  return {
    totalInvoiced,
    paid,
    outstanding,
    overdueCount,
    byStatus,
    monthlyRevenue,
  };
}
