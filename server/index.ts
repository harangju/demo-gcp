import { openai } from "@ai-sdk/openai";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { extname, join, normalize } from "node:path";

const port = Number(process.env.PORT ?? 8080);
const distRoot = normalize(join(import.meta.dir, "../web/dist"));

const contentTypes: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
};

type StreamTextResult = ReturnType<typeof streamText>;

function toStreamResponse(result: StreamTextResult): Response {
  const dataStreamResponse = (
    result as StreamTextResult & {
      toDataStreamResponse?: () => Response;
    }
  ).toDataStreamResponse;

  return dataStreamResponse
    ? dataStreamResponse.call(result)
    : result.toUIMessageStreamResponse();
}

async function handleChat(request: Request): Promise<Response> {
  if (!process.env.OPENAI_API_KEY) {
    return Response.json(
      { error: "OPENAI_API_KEY is not configured." },
      { status: 500 },
    );
  }

  const { messages } = (await request.json()) as { messages: UIMessage[] };

  const result = streamText({
    model: openai("gpt-5.4-nano"),
    messages: await convertToModelMessages(messages),
  });

  return toStreamResponse(result);
}

async function serveStatic(pathname: string): Promise<Response> {
  let decodedPathname: string;

  try {
    decodedPathname = decodeURIComponent(pathname);
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  const relativePath =
    decodedPathname === "/" ? "index.html" : decodedPathname.slice(1);

  if (relativePath.includes("\0")) {
    return new Response("Bad request", { status: 400 });
  }

  const requestedPath = normalize(join(distRoot, relativePath));

  if (!requestedPath.startsWith(distRoot)) {
    return new Response("Forbidden", { status: 403 });
  }

  let file = Bun.file(requestedPath);
  let contentType =
    contentTypes[extname(requestedPath)] ?? "application/octet-stream";

  if (!(await file.exists())) {
    file = Bun.file(join(distRoot, "index.html"));
    contentType = contentTypes[".html"] ?? "text/html; charset=utf-8";
  }

  return new Response(file, {
    headers: {
      "Content-Type": contentType,
    },
  });
}

Bun.serve({
  port,
  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        return new Response("Method not allowed", { status: 405 });
      }

      return handleChat(request);
    }

    if (url.pathname.startsWith("/api/")) {
      return new Response("Not found", { status: 404 });
    }

    return serveStatic(url.pathname);
  },
});

console.log(`Listening on http://localhost:${port}`);
