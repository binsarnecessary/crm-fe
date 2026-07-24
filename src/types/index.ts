export type Role = "ADMIN" | "MANAGER" | "STAFF";

export type Permission =
  | "users:read"
  | "users:write"
  | "users:delete"
  | "contacts:read"
  | "contacts:write"
  | "contacts:delete"
  | "deals:read"
  | "deals:write"
  | "deals:delete"
  | "reports:read"
  | "analytics:read"
  | "audit:read"
  | "hr:read"
  | "hr:write"
  | "hr:delete"
  | "inventory:read"
  | "inventory:write"
  | "inventory:delete"
  | "finance:read"
  | "finance:write"
  | "finance:delete";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  permissions: Permission[];
  avatarColor?: string;
  createdAt?: string;
}

/** Payload for creating a user. */
export interface UserInput {
  name: string;
  email: string;
  password: string;
  role: Role;
}

/** Payload for editing a user. */
export interface UserUpdateInput {
  name?: string;
  role?: Role;
}

export type DealStage =
  | "LEAD"
  | "QUALIFIED"
  | "PROPOSAL"
  | "NEGOTIATION"
  | "WON"
  | "LOST";

/** UI-level bucket used for filter chips and pills. */
export type StageBucket = "won" | "open" | "lost";

export interface Contact {
  id: string;
  name: string;
  email: string;
  company: string;
  phone?: string;
  stage: DealStage;
  value: number;
  owner: {
    id: string;
    name: string;
    role: Role;
  };
  lastActivityAt: string;
  createdAt?: string;
}

/** Payload for creating / editing a contact. */
export interface ContactInput {
  name: string;
  email: string;
  company?: string;
  phone?: string;
}

export interface Deal {
  id: string;
  title: string;
  value: number;
  stage: DealStage;
  contact: {
    id: string;
    name: string;
    company: string;
  };
  owner: {
    id: string;
    name: string;
    avatarColor: string;
  };
  /** Present on write payloads / legacy rows; list responses use `contact`. */
  contactId?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** Payload for creating a deal. */
export interface DealInput {
  title: string;
  contactId: string;
  value: number;
  stage?: DealStage;
}

/** Payload for editing a deal (all fields optional). */
export interface DealUpdateInput {
  title?: string;
  value?: number;
  stage?: DealStage;
  contactId?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ApiError {
  error: {
    message: string;
    code: string;
    details?: unknown;
  };
}

export interface AnalyticsSummary {
  revenueMtd: number;
  revenueDeltaPct: number;
  activeDeals: number;
  winRate: number;
  newContacts: number;
  contactsDeltaPct: number;
}

export interface RevenuePoint {
  label: string;
  actual: number;
  target: number;
}

export interface AnalyticsRevenue {
  points: RevenuePoint[];
}

export type RevenueRange = "12m" | "6m" | "30d";

export interface PipelineStage {
  stage: DealStage;
  count: number;
  value: number;
}

export interface AnalyticsPipeline {
  stages: PipelineStage[];
}

export interface AnalyticsWinLoss {
  won: number;
  open: number;
  lost: number;
}

export interface AuditLog {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  user: {
    id: string;
    name: string;
  };
  createdAt: string;
  meta?: Record<string, unknown>;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  data: Notification[];
  unread: number;
}

/* -------- Global search -------- */
export interface SearchContactItem {
  id: string;
  name: string;
  company: string;
}

export interface SearchDealItem {
  id: string;
  title: string;
  stage: DealStage;
}

export interface SearchEmployeeItem {
  id: string;
  name: string;
  position: string;
}

export interface SearchProductItem {
  id: string;
  name: string;
  sku: string;
}

export interface SearchInvoiceItem {
  id: string;
  number: string;
  clientName: string;
}

export interface SearchUserItem {
  id: string;
  name: string;
  email: string;
}

/**
 * Grouped global-search payload. The backend only includes groups the caller
 * has read permission for, but every group is typed as present-and-array here
 * so the UI can iterate without guards (missing groups default to `[]`).
 */
export interface SearchResults {
  contacts: SearchContactItem[];
  deals: SearchDealItem[];
  employees: SearchEmployeeItem[];
  products: SearchProductItem[];
  invoices: SearchInvoiceItem[];
  users: SearchUserItem[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse extends AuthTokens {
  user: User;
}

export interface ListQuery {
  page?: number;
  limit?: number;
  search?: string;
  sort?: string;
  order?: "asc" | "desc";
  stage?: DealStage | string;
  status?: string;
  departmentId?: string;
  category?: string;
  lowStock?: boolean;
  role?: string;
}

/* -------- HRIS -------- */
export type EmployeeStatus = "ACTIVE" | "ON_LEAVE" | "TERMINATED";

export interface Department {
  id: string;
  name: string;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  position: string;
  department: Department;
  salary: number;
  status: EmployeeStatus;
  hireDate: string;
  createdAt?: string;
}

export interface EmployeeInput {
  name: string;
  email: string;
  position: string;
  departmentId: string;
  salary: number;
  status?: EmployeeStatus;
  hireDate?: string;
}

export interface EmployeeUpdateInput {
  name?: string;
  email?: string;
  position?: string;
  departmentId?: string;
  salary?: number;
  status?: EmployeeStatus;
  hireDate?: string;
}

export interface HrSummary {
  headcount: number;
  active: number;
  onLeave: number;
  terminated: number;
  avgSalary: number;
  byDepartment: { department: string; count: number }[];
}

/* -------- Inventory -------- */
export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  reorderLevel: number;
  createdAt?: string;
}

export interface ProductInput {
  sku: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  reorderLevel: number;
}

export type ProductUpdateInput = Partial<ProductInput>;

export interface InventorySummary {
  totalProducts: number;
  totalStockValue: number;
  lowStockCount: number;
  byCategory: { category: string; count: number; value: number }[];
}

/* -------- Finance -------- */
export type InvoiceStatus = "DRAFT" | "SENT" | "PAID" | "OVERDUE";

export interface Invoice {
  id: string;
  number: string;
  clientName: string;
  amount: number;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  createdAt?: string;
}

export interface InvoiceInput {
  number: string;
  clientName: string;
  amount: number;
  status?: InvoiceStatus;
  issueDate?: string;
  dueDate: string;
}

export type InvoiceUpdateInput = Partial<InvoiceInput>;

export interface FinanceSummary {
  totalInvoiced: number;
  paid: number;
  outstanding: number;
  overdueCount: number;
  byStatus: { status: InvoiceStatus; count: number; amount: number }[];
  monthlyRevenue: { label: string; amount: number }[];
}
