export async function api(path, method = "GET", body) {
  const response = await fetch("/api" + path, {
    method,
    credentials: "include",
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const result = await response.json()
    .catch(() => ({ message: "Server returned an invalid response" }))
    if (!response.ok) {
      const error = new Error(
        result.errors?.map((x) => `${x.path.join(".")}: ${x.message}`)
        .join("; ") ||
        result.message || `Request failed (${response.status})`,
      );
      error.status = response.status;
      throw error;
    }
  return result;
}
export const id = (x) => String(x?._id ?? x ?? "")
export const money = (n) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format((n || 0) / 100)
export function paise(s) {
  if (!/^\d+(\.\d{1,2})?$/.test(String(s))) throw Error("Enter a valid rupee amount with up to two decimal places")
  const [a, b = ""] = String(s).split(".")
  const n = Number(a) * 100 + Number(b.padEnd(2, "0"))
  if (!Number.isSafeInteger(n) || n > 1e12) throw Error("Amount is too large")
  return n;
}
export const date = (x) => x ? new Date(x).toLocaleDateString("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
}) : "—";
