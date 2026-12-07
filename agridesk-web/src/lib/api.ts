"use client";

import { clearSession, getToken } from "./session";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8080";

export class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(status: number, body: unknown, message?: string) {
    super(message || `API error ${status}`);
    this.status = status;
    this.body = body;
  }
}

async function request<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    body?: unknown;
    auth?: boolean;
    params?: Record<string, string | number | undefined | null>;
  } = {}
): Promise<T> {
  const { method = "GET", body, auth = true, params } = options;

  let url = `${API_URL}${path}`;
  if (params) {
    const usp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") usp.set(k, String(v));
    }
    const query = usp.toString();
    if (query) url += `?${query}`;
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (auth) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new ApiError(0, null, "network_error");
  }

  if (res.status === 204) return undefined as T;

  let parsed: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (!res.ok) {
    if (res.status === 402 && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("agridesk:subscription-expired"));
    }
    if (res.status === 401 && auth) {
      clearSession();
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
        window.location.replace("/login"); // full reload drops all in-memory data
      }
    }
    throw new ApiError(res.status, parsed, (parsed as { error?: string })?.error || res.statusText);
  }
  return parsed as T;
}

// ---------- Types ----------
export type AuthResponse = {
  token: string;
  userId: string;
  email: string | null;
  phone: string | null;
  name: string;
  role: string;
  dealerId: string;
  shopName: string;
  language: string;
};

export type Farmer = {
  id: string;
  name: string;
  phone: string;
  village: string | null;
  crops: string | null;
  outstandingBalance: number;
  createdAt: string;
};

export type StockBatch = {
  id: string;
  batchNo: string | null;
  quantity: number;
  costPrice: number;
  sellingPrice: number;
  expiryDate: string | null;
  supplierName: string | null;
};

export type Product = {
  id: string;
  name: string;
  category: string;
  unit: string;
  hsnCode: string | null;
  gstRate: number;
  lowStockThreshold: number | null;
  totalQuantity: number;
  lowStock: boolean;
  stockBatches: StockBatch[];
};

export type ProductInput = {
  name: string;
  category: string;
  unit?: string;
  hsnCode?: string;
  gstRate?: number;
  lowStockThreshold?: number | null;
};

export type LedgerEntry = {
  id: string;
  type: "credit" | "payment";
  amount: number;
  note: string | null;
  billId: string | null;
  billNo: string | null;
  farmerId: string;
  farmerName: string;
  farmerPhone: string;
  date: string;
};

export type BillItem = {
  id: string;
  quantity: number;
  unitPrice: number;
  /** taxable value (GST exclusive) */
  total: number;
  gstRate: number;
  gstAmount: number;
  hsnCode: string | null;
  productId: string;
  productName: string;
  unit: string;
  batchId: string | null;
  batchNo: string | null;
};

export type BillStatus = "paid" | "partial" | "cancelled";

export type Bill = {
  id: string;
  billNo: string;
  subtotal: number;
  gstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  totalAmount: number;
  paidAmount: number;
  creditAmount: number;
  method: "cash" | "upi" | "credit";
  status: BillStatus;
  farmerId: string;
  farmerName: string;
  farmerPhone: string;
  farmerVillage: string | null;
  items: BillItem[];
  createdAt: string;
  cancelledAt: string | null;
};

export type StatementLine = {
  id: string;
  type: "credit" | "payment";
  amount: number;
  note: string | null;
  billId: string | null;
  billNo: string | null;
  date: string;
  balanceAfter: number;
};

export type FarmerStatement = {
  farmer: Farmer;
  totalCredit: number;
  totalPayment: number;
  entries: StatementLine[];
};

export type ExpiringBatch = {
  id: string;
  batchNo: string | null;
  expiryDate: string;
  quantity: number;
  productId: string;
  productName: string;
  unit: string;
};

export type Dealer = {
  id: string;
  shopName: string;
  ownerName: string;
  phone: string;
  email: string | null;
  address: string | null;
  gstin: string | null;
  language: string;
  plan: string;
  trialEndsAt: string | null;
  paidUntil: string | null;
  subscriptionStatus: "trial" | "active" | "expired";
  daysLeft: number;
};

export type Staff = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: string;
  createdAt: string;
};

export type DashboardData = {
  totalFarmers: number;
  totalOutstanding: number;
  /** null for staff: sales totals are owner-only. */
  todaySales: number | null;
  monthSales: number | null;
  expiringStock: number;
  lowStock: number;
  topDebtors: Farmer[];
  recentBills: Bill[];
};

// ---------- API namespaces ----------
export const api = {
  auth: {
    signup: (body: {
      shopName: string;
      ownerName: string;
      phone: string;
      email?: string;
      password: string;
      language?: string;
    }) => request<AuthResponse>("/api/auth/signup", { method: "POST", body, auth: false }),
    /** login: the 10-digit mobile number (or an email, for older accounts). */
    login: (body: { login: string; password: string }) =>
      request<AuthResponse>("/api/auth/login", { method: "POST", body, auth: false }),
    changePassword: (body: { currentPassword: string; newPassword: string }) =>
      request<{ success: boolean }>("/api/auth/password", { method: "PUT", body }),
  },
  farmers: {
    list: () => request<Farmer[]>("/api/farmers"),
    get: (id: string) => request<Farmer>(`/api/farmers/${id}`),
    statement: (id: string) => request<FarmerStatement>(`/api/farmers/${id}/statement`),
    create: (body: { name: string; phone: string; village?: string; crops?: string }) =>
      request<Farmer>("/api/farmers", { method: "POST", body }),
    update: (id: string, body: { name: string; phone: string; village?: string; crops?: string }) =>
      request<Farmer>(`/api/farmers/${id}`, { method: "PUT", body }),
    delete: (id: string) => request<void>(`/api/farmers/${id}`, { method: "DELETE" }),
  },
  ledger: {
    list: (params?: { from?: string; to?: string }) =>
      request<LedgerEntry[]>("/api/ledger", { params }),
    addCredit: (body: { farmerId: string; amount: number; note?: string }) =>
      request<LedgerEntry>("/api/ledger/credit", { method: "POST", body }),
    addPayment: (body: { farmerId: string; amount: number; note?: string }) =>
      request<LedgerEntry>("/api/ledger/payment", { method: "POST", body }),
    delete: (id: string) => request<void>(`/api/ledger/${id}`, { method: "DELETE" }),
  },
  products: {
    list: () => request<Product[]>("/api/products"),
    create: (body: ProductInput) => request<Product>("/api/products", { method: "POST", body }),
    update: (id: string, body: ProductInput) =>
      request<Product>(`/api/products/${id}`, { method: "PUT", body }),
    delete: (id: string) => request<void>(`/api/products/${id}`, { method: "DELETE" }),
    addStock: (body: {
      productId: string;
      batchNo?: string;
      quantity: number;
      costPrice: number;
      sellingPrice: number;
      expiryDate?: string;
      supplierName?: string;
    }) => request<StockBatch>("/api/stock", { method: "POST", body }),
    expiring: () => request<ExpiringBatch[]>("/api/stock/expiring"),
  },
  bills: {
    list: () => request<Bill[]>("/api/bills"),
    get: (id: string) => request<Bill>(`/api/bills/${id}`),
    /** paidAmount omitted = paid in full for cash/UPI, nothing paid for credit. */
    create: (body: {
      farmerId: string;
      items: { productId: string; batchId?: string; quantity: number; unitPrice: number }[];
      method?: string;
      paidAmount?: number;
    }) => request<Bill>("/api/bills", { method: "POST", body }),
    /** Cancels (does not delete): restores stock and reverses the bill's udhari. */
    cancel: (id: string) => request<Bill>(`/api/bills/${id}`, { method: "DELETE" }),
  },
  dashboard: {
    overview: () => request<DashboardData>("/api/dashboard"),
  },
  settings: {
    getDealer: () => request<Dealer>("/api/settings/dealer"),
    updateDealer: (body: {
      shopName: string;
      phone?: string;
      email?: string;
      address?: string;
      gstin?: string;
      language?: string;
    }) => request<Dealer>("/api/settings/dealer", { method: "PUT", body }),
    listStaff: () => request<Staff[]>("/api/settings/staff"),
    addStaff: (body: { name: string; phone: string; email?: string; password: string }) =>
      request<Staff>("/api/settings/staff", { method: "POST", body }),
    removeStaff: (id: string) => request<void>(`/api/settings/staff/${id}`, { method: "DELETE" }),
  },
  payment: {
    createOrder: () =>
      request<{ orderId: string; amount: number; currency: string; keyId: string }>(
        "/api/payment/create-order",
        { method: "POST" }
      ),
    verify: (body: {
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
    }) => request<{ success: boolean; paidUntil: string }>("/api/payment/verify", { method: "POST", body }),
  },
};
