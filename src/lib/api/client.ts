/** Browser-side fetch for our own API envelope. Throws ApiClientError with the first useful message. */
export class ApiClientError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: unknown,
  ) {
    super(message);
  }
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit & { json?: unknown } = {},
): Promise<T> {
  const { json, headers, ...rest } = init;
  const res = await fetch(path, {
    ...rest,
    headers: {
      ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  let body: { data?: T; error?: { message?: string; details?: unknown } } = {};
  try {
    body = await res.json();
  } catch {
    /* empty body */
  }
  if (!res.ok) {
    const d = body.error?.details;
    const first = Array.isArray(d)
      ? (d[0] as { message?: string } | string | undefined)
      : undefined;
    const detail = typeof first === "string" ? first : first?.message;
    throw new ApiClientError(
      detail ?? body.error?.message ?? "Request failed",
      res.status,
      d,
    );
  }
  return body.data as T;
}
