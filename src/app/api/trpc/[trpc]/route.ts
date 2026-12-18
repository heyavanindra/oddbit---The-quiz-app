import { TRPCError } from "@trpc/server";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { MAX_QUIZ_JSON_BYTES } from "@/schema/quiz/quiz-import.schema";
import { appRouter } from "@/trpc/router";

function limitPostBody(request: Request) {
  if (request.method !== "POST" || !request.body) return request;

  let bytesRead = 0;
  const body = request.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        bytesRead += chunk.byteLength;
        if (bytesRead > MAX_QUIZ_JSON_BYTES) {
          throw new TRPCError({
            code: "PAYLOAD_TOO_LARGE",
            message: "JSON file exceeds the 5 MB limit.",
          });
        }
        controller.enqueue(chunk);
      },
    }),
  );

  const init = {
    method: request.method,
    headers: request.headers,
    signal: request.signal,
    body,
    duplex: "half" as const,
  };
  return new Request(request.url, init);
}

async function handler(request: Request) {
  const response = await fetchRequestHandler({
    endpoint: "/api/trpc",
    req: limitPostBody(request),
    router: appRouter,
    allowBatching: false,
    createContext() {
      const contentType = request.headers
        .get("content-type")
        ?.split(";")[0]
        ?.trim()
        .toLowerCase();
      if (request.method === "POST" && contentType !== "application/json") {
        throw new TRPCError({
          code: "UNSUPPORTED_MEDIA_TYPE",
          message: "Send the JSON file as application/json.",
        });
      }
      return {};
    },
    onError({ error, path }) {
      if (error.code === "INTERNAL_SERVER_ERROR") {
        console.error("tRPC request failed", { path, code: error.code });
      }
    },
  });

  response.headers.set("Cache-Control", "no-store");
  return response;
}

export { handler as GET, handler as POST };
