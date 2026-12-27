/** An error whose message is safe to show to the user. */
export class ApiError extends Error {
  constructor(message, { status = 0, code = "unknown" } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

/** Call the backend. Pass `json` to send a JSON body. */
export async function api(path, { json, ...options } = {}) {
  if (json !== undefined) {
    options.body = JSON.stringify(json);
    options.headers = { "Content-Type": "application/json" };
  }

  let response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch {
    throw new ApiError("Could not reach the server. Check your connection.", {
      code: "network",
    });
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      body?.error?.message ?? "Something went wrong. Please try again.",
      { status: response.status, code: body?.error?.code },
    );
  }
  return body;
}
