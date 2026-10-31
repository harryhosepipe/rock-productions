// Logs only the error's identity, never request headers, bodies, or configured URLs.
export function logError(context: string, error: unknown) {
  if (error instanceof Error) {
    const { statusCode } = error as { statusCode?: unknown };
    console.error(context, {
      name: error.name,
      message: error.message,
      ...(typeof statusCode === "number" ? { statusCode } : {}),
    });
  } else {
    console.error(context, { error: String(error) });
  }
}
