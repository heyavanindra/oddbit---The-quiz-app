import { auth } from "@/features/auth/server";

function authUnavailable() {
  return Response.json(
    { message: "Sign-in is unavailable." },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}

export const { GET, POST, PUT, PATCH, DELETE } = auth?.handler() ?? {
  GET: authUnavailable,
  POST: authUnavailable,
  PUT: authUnavailable,
  PATCH: authUnavailable,
  DELETE: authUnavailable,
};
