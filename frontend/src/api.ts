export type User = { _id: string; name: string; email: string; systemUser?: boolean; ledgerId?: string; phone?: string; address?: string; avatarData?: string };
export type Account = { _id: string; currency: string; status: "ACTIVE" | "FROZEN" | "CLOSED"; createdAt?: string };
export type AccountWithBalance = Account & { balance: number };
export type TransactionHistoryItem = {
  _id: string;
  amount: number;
  status: "PENDING" | "COMPLETED" | "FAILED" | "REVERSED";
  createdAt: string;
  direction: "sent" | "received";
  category: string;
  reason: string;
  fromAccount: string;
  toAccount: string;
  counterpartyAccount: string;
};
export type TransactionHistory = {
  transactions: TransactionHistoryItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

const API_URL = (import.meta.env.VITE_API_URL || "https://bank-transaction-system-4qad.onrender.com").replace(/\/$/, "");
export const transactionCategories = ["TRANSFER", "FOOD", "BILLS", "SHOPPING", "TRANSPORT", "HEALTH", "EDUCATION", "HOUSING", "ENTERTAINMENT", "OTHER"] as const;
export type TransactionCategory = typeof transactionCategories[number];

async function request<T>(path: string, token?: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || `Request failed (${response.status})`);
  return body as T;
}

export const api = {
  register: (input: { name: string; email: string; password: string }) =>
    request<{ user: User; token: string }>("/api/auth/register", undefined, { method: "POST", body: JSON.stringify(input) }),
  login: (input: { email: string; password: string }) =>
    request<{ user: User; token: string }>("/api/auth/login", undefined, { method: "POST", body: JSON.stringify(input) }),
  forgotPassword: (email: string) =>
    request<{ message: string }>("/api/auth/forgot-password", undefined, { method: "POST", body: JSON.stringify({ email }) }),
  resetPassword: (input: { token: string; password: string }) =>
    request<{ message: string }>("/api/auth/reset-password", undefined, { method: "POST", body: JSON.stringify(input) }),
  profile: (token: string) => request<{ profile: User }>("/api/profile", token),
  updateProfile: (token: string, input: { name: string; phone: string; address: string; avatarData?: string | null }) =>
    request<{ profile: User }>("/api/profile", token, { method: "PATCH", body: JSON.stringify(input) }),
  logout: (token: string) => request<{ message: string }>("/api/auth/logout", token, { method: "POST" }),
  accounts: (token: string) => request<{ accounts: Account[] }>("/api/accounts", token),
  createAccount: (token: string) => request<{ account: Account }>("/api/accounts", token, { method: "POST" }),
  balance: (token: string, id: string) => request<{ accountId: string; balance: number }>(`/api/accounts/balance/${encodeURIComponent(id)}`, token),
  transfer: (token: string, input: { fromAccount: string; toAccount: string; amount: number; category: TransactionCategory; reason: string; idempotencyKey: string }) =>
    request<{ message: string }>("/api/transactions", token, { method: "POST", body: JSON.stringify(input) }),
  fundAccount: (token: string, input: { toAccount: string; amount: number; idempotencyKey: string }) =>
    request<{ message: string }>("/api/transactions/system/initial-funds", token, { method: "POST", body: JSON.stringify(input) }),
  history: (token: string, filters: { page: number; limit: number; accountId?: string; direction?: "sent" | "received"; category?: string; from?: string }) => {
    const params = new URLSearchParams({ page: String(filters.page), limit: String(filters.limit) });
    if (filters.accountId) params.set("accountId", filters.accountId);
    if (filters.direction) params.set("direction", filters.direction);
    if (filters.category) params.set("category", filters.category);
    if (filters.from) params.set("from", filters.from);
    return request<TransactionHistory>(`/api/transactions/history?${params.toString()}`, token);
  },
  statement: async (token: string, filters: { accountId?: string; direction?: "sent" | "received"; category?: string; from?: string }) => {
    const params = new URLSearchParams();
    if (filters.accountId) params.set("accountId", filters.accountId);
    if (filters.direction) params.set("direction", filters.direction);
    if (filters.category) params.set("category", filters.category);
    if (filters.from) params.set("from", filters.from);
    const response = await fetch(`${API_URL}/api/transactions/statement.pdf?${params.toString()}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.message || `Statement download failed (${response.status})`);
    }
    return response.blob();
  },
};

export function money(amount: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
}
