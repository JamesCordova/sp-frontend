const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

if (!BASE_URL) {
  throw new Error("Falta NEXT_PUBLIC_API_BASE_URL en el entorno.");
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  token: string | null;
};

// FastAPI/Pydantic devuelve `detail` como string en nuestros errores propios,
// pero como lista de {msg, loc, type} en errores de validación (422).
function extractDetail(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object" || !("detail" in data)) return fallback;
  const detail = (data as { detail: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) =>
        item && typeof item === "object" && "msg" in item ? String((item as { msg: unknown }).msg) : JSON.stringify(item),
      )
      .join(" · ");
  }
  return JSON.stringify(detail);
}

async function request<T>(path: string, { method = "GET", body, token }: RequestOptions): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    if (!res.ok) throw new ApiError(res.status, `Error ${res.status}: el servidor no respondió correctamente.`);
    throw new Error("Respuesta inválida del servidor.");
  }

  if (!res.ok) {
    throw new ApiError(res.status, extractDetail(data, `Error ${res.status}`));
  }

  return data as T;
}

export const api = {
  get: <T>(path: string, token: string | null) => request<T>(path, { method: "GET", token }),
  post: <T>(path: string, body: unknown, token: string | null) =>
    request<T>(path, { method: "POST", body, token }),
};
