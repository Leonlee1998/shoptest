const TOKEN_KEYS = ["shop_jwt", "auth_jwt", "customer_jwt", "admin_jwt"] as const;

export function getStorefrontToken(): string | null {
  if (typeof window === "undefined") return null;
  for (const key of TOKEN_KEYS) {
    const token = localStorage.getItem(key);
    if (token) return token;
  }
  return null;
}

export function setStorefrontToken(token: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem("shop_jwt", token);
}

export function storefrontAuthHeaders() {
  const token = getStorefrontToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}
