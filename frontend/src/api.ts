export type User = { _id: string; name: string; email: string; systemUser?: boolean };
export type Account = { _id: string; currency: string; status: "ACTIVE" | "FROZEN" | "CLOSED"; createdAt?: string };
export type AccountWithBalance = Account & { balance: number };

const API_URL = (import.meta.env.VITE_API_URL || "https://bank-transaction-system-4qad.onrender.com").replace(/\/$/, "");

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
  logout: (token: string) => request<{ message: string }>("/api/auth/logout", token, { method: "POST" }),
  accounts: (token: string) => request<{ accounts: Account[] }>("/api/accounts", token),
  createAccount: (token: string) => request<{ account: Account }>("/api/accounts", token, { method: "POST" }),
  balance: (token: string, id: string) => request<{ accountId: string; balance: number }>(`/api/accounts/balance/${encodeURIComponent(id)}`, token),
  transfer: (token: string, input: { fromAccount: string; toAccount: string; amount: number; idempotencyKey: string }) =>
    request<{ message: string }>("/api/transactions", token, { method: "POST", body: JSON.stringify(input) }),
  fundAccount: (token: string, input: { toAccount: string; amount: number; idempotencyKey: string }) =>
    request<{ message: string }>("/api/transactions/system/initial-funds", token, { method: "POST", body: JSON.stringify(input) }),
};

export function money(amount: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
}
