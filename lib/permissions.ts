export type Role = "OWNER" | "MANAGER" | "CASHIER" | "WAITER" | "CHEF" | "INVENTORY" | "DELIVERY";
const P = {
  OWNER: ["*"],
  MANAGER: ["register:write", "menu:write", "orders:write", "orders:read", "staff:read", "inventory:write", "inventory:read", "tables:write", "suppliers:write", "refunds:write", "delivery:read", "delivery:write", "customers:write", "reports:read", "kitchen:read", "kitchen:write"],
  CASHIER: ["register:write", "customers:write", "orders:write", "orders:read", "payments:write"],
  WAITER: ["orders:write", "orders:read", "tables:write"],
  CHEF: ["kitchen:read", "kitchen:write"],
  INVENTORY: ["inventory:read", "inventory:write", "suppliers:write"],
  DELIVERY: ["delivery:read", "delivery:write"],
} as const satisfies Record<Role, readonly string[]>;
export const can = (role: Role, perm: string) => (P[role] as readonly string[]).some((p) => p === "*" || p === perm);
