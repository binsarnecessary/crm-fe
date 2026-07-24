import axios from "axios";
import api from "./api";
import * as mock from "./mock";
import type {
  AnalyticsPipeline,
  AnalyticsRevenue,
  AnalyticsSummary,
  AnalyticsWinLoss,
  AuditLog,
  Contact,
  ContactInput,
  Deal,
  DealInput,
  DealUpdateInput,
  Department,
  Employee,
  EmployeeInput,
  EmployeeUpdateInput,
  FinanceSummary,
  HrSummary,
  InventorySummary,
  Invoice,
  InvoiceInput,
  InvoiceUpdateInput,
  ListQuery,
  NotificationsResponse,
  Paginated,
  Product,
  ProductInput,
  ProductUpdateInput,
  RevenueRange,
  SearchResults,
  User,
  UserInput,
  UserUpdateInput,
} from "@/types";

/* ================================================================== */
/* Offline mode plumbing                                              */
/* ================================================================== */

/**
 * True when the error looks like the backend is unreachable — a request was
 * made but no response came back (connection refused / DNS / timeout). A 4xx
 * or 5xx from a reachable server has a `response` and is NOT offline.
 */
export function isOfflineError(err: unknown): boolean {
  if (!axios.isAxiosError(err)) return false;
  if (err.response) return false;
  return (
    err.code === "ERR_NETWORK" ||
    err.code === "ECONNABORTED" ||
    err.code === "ETIMEDOUT" ||
    Boolean(err.request)
  );
}

let offlineMode = false;
const offlineListeners = new Set<() => void>();

export function getOfflineMode(): boolean {
  return offlineMode;
}

/** Subscribe to offline-mode changes. Returns an unsubscribe fn. */
export function subscribeOffline(cb: () => void): () => void {
  offlineListeners.add(cb);
  return () => {
    offlineListeners.delete(cb);
  };
}

export function setOfflineMode(next: boolean): void {
  if (offlineMode === next) return;
  offlineMode = next;
  offlineListeners.forEach((cb) => cb());
}

/**
 * Run a GET; if it fails with an offline error, flip offline mode on and
 * return the supplied mock instead of throwing. Real API errors still throw.
 */
export async function withFallback<T>(
  fn: () => Promise<T>,
  fallback: () => T
): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (isOfflineError(err)) {
      setOfflineMode(true);
      return fallback();
    }
    throw err;
  }
}

/* ================================================================== */
/* Auth — password flow                                               */
/* ================================================================== */

/**
 * Request a password-reset email. Always resolves 200 (no user-existence
 * leak). In non-production the backend also returns `resetUrl` for convenience.
 */
export async function forgotPassword(
  email: string
): Promise<{ message: string; resetUrl?: string }> {
  const { data } = await api.post<{ message: string; resetUrl?: string }>(
    "/auth/forgot-password",
    { email }
  );
  return data;
}

/** Complete a password reset with the single-use token from the email link. */
export async function resetPassword(
  token: string,
  newPassword: string
): Promise<{ message: string }> {
  const { data } = await api.post<{ message: string }>("/auth/reset-password", {
    token,
    newPassword,
  });
  return data;
}

/** Change the signed-in user's password. Resolves on 204. */
export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  await api.post("/auth/change-password", { currentPassword, newPassword });
}

/* ================================================================== */
/* Global search                                                      */
/* ================================================================== */

const EMPTY_SEARCH: SearchResults = {
  contacts: [],
  deals: [],
  employees: [],
  products: [],
  invoices: [],
  users: [],
};

/** Normalize a (possibly partial) backend payload into full grouped results. */
function normalizeSearch(raw: Partial<SearchResults> | undefined): SearchResults {
  return {
    contacts: raw?.contacts ?? [],
    deals: raw?.deals ?? [],
    employees: raw?.employees ?? [],
    products: raw?.products ?? [],
    invoices: raw?.invoices ?? [],
    users: raw?.users ?? [],
  };
}

/**
 * Grouped global search. Offline (backend unreachable) falls back to empty
 * groups rather than throwing. The backend omits groups the caller can't read;
 * we normalize those to empty arrays.
 */
export async function search(q: string): Promise<SearchResults> {
  const term = q.trim();
  if (!term) return EMPTY_SEARCH;
  return withFallback(
    async () =>
      normalizeSearch(
        (await api.get<Partial<SearchResults>>("/search", { params: { q: term } }))
          .data
      ),
    () => EMPTY_SEARCH
  );
}

/* ================================================================== */
/* Query params                                                       */
/* ================================================================== */

function buildParams(q: ListQuery): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {};
  if (q.page) params.page = q.page;
  if (q.limit) params.limit = q.limit;
  if (q.search) params.search = q.search;
  if (q.sort) params.sort = q.sort;
  if (q.order) params.order = q.order;
  if (q.stage) params.stage = q.stage;
  if (q.status) params.status = q.status;
  if (q.departmentId) params.departmentId = q.departmentId;
  if (q.category) params.category = q.category;
  if (q.lowStock) params.lowStock = true;
  if (q.role) params.role = q.role;
  return params;
}

/* ================================================================== */
/* Analytics                                                          */
/* ================================================================== */

export async function fetchSummary(): Promise<AnalyticsSummary> {
  return withFallback(
    async () => (await api.get<AnalyticsSummary>("/analytics/summary")).data,
    () => mock.mockSummary
  );
}

export async function fetchRevenue(range: RevenueRange): Promise<AnalyticsRevenue> {
  return withFallback(
    async () =>
      (await api.get<AnalyticsRevenue>("/analytics/revenue", { params: { range } }))
        .data,
    () => mock.mockRevenue(range)
  );
}

export async function fetchPipeline(): Promise<AnalyticsPipeline> {
  return withFallback(
    async () => (await api.get<AnalyticsPipeline>("/analytics/pipeline")).data,
    () => mock.mockPipeline
  );
}

export async function fetchWinLoss(): Promise<AnalyticsWinLoss> {
  return withFallback(
    async () => (await api.get<AnalyticsWinLoss>("/analytics/winloss")).data,
    () => mock.mockWinLoss
  );
}

/* ================================================================== */
/* Contacts                                                           */
/* ================================================================== */

export async function fetchContacts(q: ListQuery): Promise<Paginated<Contact>> {
  return withFallback(
    async () =>
      (await api.get<Paginated<Contact>>("/contacts", { params: buildParams(q) }))
        .data,
    () => mock.mockContactList(q)
  );
}

export async function createContact(input: ContactInput): Promise<Contact> {
  const { data } = await api.post<{ data: Contact }>("/contacts", input);
  return data.data;
}

export async function updateContact(id: string, input: ContactInput): Promise<Contact> {
  const { data } = await api.patch<{ data: Contact }>(`/contacts/${id}`, input);
  return data.data;
}

export async function deleteContact(id: string): Promise<void> {
  await api.delete(`/contacts/${id}`);
}

/* ================================================================== */
/* Deals                                                              */
/* ================================================================== */

export async function fetchDeals(q: ListQuery): Promise<Paginated<Deal>> {
  return withFallback(
    async () =>
      (await api.get<Paginated<Deal>>("/deals", { params: buildParams(q) })).data,
    () => mock.mockDealList(q)
  );
}

export async function createDeal(input: DealInput): Promise<Deal> {
  const { data } = await api.post<{ data: Deal }>("/deals", input);
  return data.data;
}

export async function updateDeal(id: string, input: DealUpdateInput): Promise<Deal> {
  const { data } = await api.patch<{ data: Deal }>(`/deals/${id}`, input);
  return data.data;
}

export async function deleteDeal(id: string): Promise<void> {
  await api.delete(`/deals/${id}`);
}

/* ================================================================== */
/* Audit logs                                                         */
/* ================================================================== */

export async function fetchAuditLogs(
  q: ListQuery = { page: 1, limit: 6 }
): Promise<Paginated<AuditLog>> {
  return withFallback(
    async () =>
      (await api.get<Paginated<AuditLog>>("/audit-logs", { params: buildParams(q) }))
        .data,
    () => mock.mockAuditList(q)
  );
}

/* ================================================================== */
/* Notifications                                                      */
/* ================================================================== */

export async function fetchNotifications(): Promise<NotificationsResponse> {
  return withFallback(
    async () => (await api.get<NotificationsResponse>("/notifications")).data,
    () => mock.mockNotifications
  );
}

export async function markNotificationRead(id: string): Promise<void> {
  await api.patch(`/notifications/${id}/read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  await api.patch("/notifications/read-all");
}

/* ================================================================== */
/* Users / RBAC                                                       */
/* ================================================================== */

export async function fetchUsers(q: ListQuery): Promise<Paginated<User>> {
  return withFallback(
    async () =>
      (await api.get<Paginated<User>>("/users", { params: buildParams(q) })).data,
    () => mock.mockUserList(q)
  );
}

export async function createUser(input: UserInput): Promise<User> {
  const { data } = await api.post<{ user: User }>("/users", input);
  return data.user;
}

export async function updateUser(id: string, input: UserUpdateInput): Promise<User> {
  const { data } = await api.patch<{ user: User }>(`/users/${id}`, input);
  return data.user;
}

export async function deleteUser(id: string): Promise<void> {
  await api.delete(`/users/${id}`);
}

/* ================================================================== */
/* HRIS                                                               */
/* ================================================================== */

export async function fetchEmployees(q: ListQuery): Promise<Paginated<Employee>> {
  return withFallback(
    async () =>
      (await api.get<Paginated<Employee>>("/hr/employees", { params: buildParams(q) }))
        .data,
    () => mock.mockEmployeeList(q)
  );
}

export async function fetchDepartments(): Promise<Department[]> {
  return withFallback(
    async () => (await api.get<{ data: Department[] }>("/hr/departments")).data.data,
    () => mock.mockDepartments
  );
}

export async function fetchHrSummary(): Promise<HrSummary> {
  return withFallback(
    async () => (await api.get<HrSummary>("/hr/summary")).data,
    () => mock.mockHrSummary()
  );
}

export async function createEmployee(input: EmployeeInput): Promise<Employee> {
  const { data } = await api.post<{ data: Employee }>("/hr/employees", input);
  return data.data;
}

export async function updateEmployee(
  id: string,
  input: EmployeeUpdateInput
): Promise<Employee> {
  const { data } = await api.patch<{ data: Employee }>(`/hr/employees/${id}`, input);
  return data.data;
}

export async function deleteEmployee(id: string): Promise<void> {
  await api.delete(`/hr/employees/${id}`);
}

/* ================================================================== */
/* Inventory                                                          */
/* ================================================================== */

export async function fetchProducts(q: ListQuery): Promise<Paginated<Product>> {
  return withFallback(
    async () =>
      (await api.get<Paginated<Product>>("/inventory/products", {
        params: buildParams(q),
      })).data,
    () => mock.mockProductList(q)
  );
}

export async function fetchInventorySummary(): Promise<InventorySummary> {
  return withFallback(
    async () => (await api.get<InventorySummary>("/inventory/summary")).data,
    () => mock.mockInventorySummary()
  );
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const { data } = await api.post<{ data: Product }>("/inventory/products", input);
  return data.data;
}

export async function updateProduct(
  id: string,
  input: ProductUpdateInput
): Promise<Product> {
  const { data } = await api.patch<{ data: Product }>(
    `/inventory/products/${id}`,
    input
  );
  return data.data;
}

export async function deleteProduct(id: string): Promise<void> {
  await api.delete(`/inventory/products/${id}`);
}

/* ================================================================== */
/* Finance                                                            */
/* ================================================================== */

export async function fetchInvoices(q: ListQuery): Promise<Paginated<Invoice>> {
  return withFallback(
    async () =>
      (await api.get<Paginated<Invoice>>("/finance/invoices", {
        params: buildParams(q),
      })).data,
    () => mock.mockInvoiceList(q)
  );
}

export async function fetchFinanceSummary(): Promise<FinanceSummary> {
  return withFallback(
    async () => (await api.get<FinanceSummary>("/finance/summary")).data,
    () => mock.mockFinanceSummary()
  );
}

export async function createInvoice(input: InvoiceInput): Promise<Invoice> {
  const { data } = await api.post<{ data: Invoice }>("/finance/invoices", input);
  return data.data;
}

export async function updateInvoice(
  id: string,
  input: InvoiceUpdateInput
): Promise<Invoice> {
  const { data } = await api.patch<{ data: Invoice }>(`/finance/invoices/${id}`, input);
  return data.data;
}

export async function deleteInvoice(id: string): Promise<void> {
  await api.delete(`/finance/invoices/${id}`);
}

/* ================================================================== */
/* Reports (downloads)                                                */
/* ================================================================== */

async function downloadReport(path: string, filename: string, query: ListQuery) {
  const response = await api.get(path, {
    params: buildParams(query),
    responseType: "blob",
  });
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export function exportContactsXlsx(query: ListQuery) {
  return downloadReport("/reports/contacts.xlsx", "contacts.xlsx", query);
}

export function exportContactsPdf(query: ListQuery) {
  return downloadReport("/reports/contacts.pdf", "contacts.pdf", query);
}
