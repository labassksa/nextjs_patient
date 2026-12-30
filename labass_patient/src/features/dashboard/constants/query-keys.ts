export const queryKeys = {
  labs: {
    report: (months: number) => ["labs", "report", months] as const,
    orders: (filters?: Record<string, unknown>) => ["labs", "orders", filters] as const,
    ordersSummary: (months: number) => ["labs", "orders-summary", months] as const,
    catalog: (q: string) => ["labs", "catalog", q] as const,
    orderDetail: (id: number) => ["labs", "order-detail", id] as const,
    pricedLabs: () => ["labs", "priced-labs"] as const,
    panels: (labId: number) => ["labs", "panels", labId] as const,
    priceList: (labId: number, q: string) => ["labs", "price-list", labId, q] as const,
  },
  users: {
    all: ["users"] as const,
    list: (filters?: Record<string, unknown>) => ["users", "list", filters] as const,
    detail: (id: number) => ["users", "detail", id] as const,
  },
  doctors: {
    all: ["doctors"] as const,
    list: (filters?: Record<string, unknown>) => ["doctors", "list", filters] as const,
    detail: (id: number) => ["doctors", "detail", id] as const,
  },
  marketers: {
    all: ["marketers"] as const,
    list: (filters?: Record<string, unknown>) => ["marketers", "list", filters] as const,
    detail: (id: number) => ["marketers", "detail", id] as const,
    promoCodes: (marketerId: number) => ["marketers", "promoCodes", marketerId] as const,
    consultations: (marketerId: number, fromDate: string, toDate: string) => ["marketers", "consultations", marketerId, fromDate, toDate] as const,
  },
  organizations: {
    all: ["organizations"] as const,
    list: (filters?: Record<string, unknown>) => ["organizations", "list", filters] as const,
    detail: (id: number) => ["organizations", "detail", id] as const,
    consultations: (orgId: number) => ["organizations", "consultations", orgId] as const,
    report: (orgId: number, fromDate: string, toDate: string) => ["organizations", "report", orgId, fromDate, toDate] as const,
    subscriptionConsultations: (orgId: number, bundleType?: string, subscriptionId?: number, fromDate?: string, toDate?: string, page?: number, limit?: number) =>
      ["organizations", "subscriptionConsultations", orgId, bundleType, subscriptionId, fromDate, toDate, page, limit] as const,
  },
  consultations: {
    all: ["consultations"] as const,
    list: (filters?: Record<string, unknown>) => ["consultations", "list", filters] as const,
    detail: (id: number) => ["consultations", "detail", id] as const,
    report: (filters?: unknown) => ["consultations", "report", filters] as const,
    drugSearch: (filters?: unknown) => ["consultations", "drugSearch", filters] as const,
  },
  subscriptionConsultations: {
    all: ["subscriptionConsultations"] as const,
    list: (variant: string, params: Record<string, unknown>) =>
      ["subscriptionConsultations", variant, params] as const,
  },
  bundles: {
    all: ["bundles"] as const,
    list: (filters?: Record<string, unknown>) => ["bundles", "list", filters] as const,
  },
  subscriptions: {
    all: ["subscriptions"] as const,
    list: (filters?: Record<string, unknown>) => ["subscriptions", "list", filters] as const,
    detail: (id: number) => ["subscriptions", "detail", id] as const,
    referralReport: (params: Record<string, unknown>) => ["subscriptions", "referralReport", params] as const,
  },
  promoCodes: {
    all: ["promoCodes"] as const,
    list: (filters?: Record<string, unknown>) => ["promoCodes", "list", filters] as const,
  },
  wallets: {
    myWallet: ["wallet", "me"] as const,
    myTransactions: ["wallet", "me", "transactions"] as const,
    adminList: ["wallet", "admin", "list"] as const,
    adminDetail: (marketerId: number) => ["wallet", "admin", marketerId] as const,
    adminTransactions: (marketerId: number, page: number, limit: number) =>
      ["wallet", "admin", marketerId, "transactions", page, limit] as const,
  },
};
