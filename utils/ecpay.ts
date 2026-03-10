import crypto from "crypto";

/**
 * Compute ECPay HMAC_SHA256 CheckMacValue.
 * Used by both Payment and Logistics APIs.
 */
export function ecpayCheckMac(
  params: Record<string, string>,
  hashKey: string,
  hashIV: string
): string {
  const sorted = Object.keys(params)
    .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
    .map((k) => `${k}=${params[k]}`)
    .join("&");

  const raw = `HashKey=${hashKey}&${sorted}&HashIV=${hashIV}`;
  const encoded = encodeURIComponent(raw)
    .toLowerCase()
    .replace(/%20/g, "+")
    .replace(/%2a/g, "*")
    .replace(/%28/g, "(")
    .replace(/%29/g, ")");

  return crypto.createHash("sha256").update(encoded).digest("hex").toUpperCase();
}

/**
 * Format a Date as ECPay's MerchantTradeDate value.
 * Returns "YYYY/MM/DD HH:MM:SS"
 */
export function ecpayDateString(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

/**
 * Verify an incoming ECPay webhook / callback signature.
 * Strips CheckMacValue from params before computing.
 */
export function verifyEcpayMac(
  params: Record<string, string>,
  hashKey: string,
  hashIV: string
): boolean {
  const { CheckMacValue, ...rest } = params;
  if (!CheckMacValue) return false;
  const computed = ecpayCheckMac(rest, hashKey, hashIV);
  return computed === CheckMacValue.toUpperCase();
}

/**
 * Build a hidden-field HTML form that auto-submits to ECPay.
 * The page auto-submits via JavaScript on load.
 */
export function buildAutoSubmitForm(
  actionUrl: string,
  params: Record<string, string>
): string {
  const fields = Object.entries(params)
    .map(([k, v]) => `<input type="hidden" name="${k}" value="${v.replace(/"/g, "&quot;")}" />`)
    .join("\n    ");

  return `<!DOCTYPE html>
<html lang="zh-TW">
<head>
  <meta charset="utf-8" />
  <title>跳轉中...</title>
</head>
<body>
  <form id="f" method="POST" action="${actionUrl}">
    ${fields}
  </form>
  <script>document.getElementById("f").submit();</script>
</body>
</html>`;
}
