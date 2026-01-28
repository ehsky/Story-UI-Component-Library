export function normalizeError(error) {
  if (Array.isArray(error?.body)) {
    return error.body.map((item) => item.message).join(", ");
  }
  if (error?.body?.message) {
    return error.body.message;
  }
  return error?.message || "Unknown error";
}
