import { getApiBaseUrl } from "@/api/client";
import { useAuthStore } from "@/stores/authStore";
import type { ChatMessage, ChatRequestPayload } from "@/types";

type StreamEventName = "meta" | "chunk" | "done" | "error";

interface StreamMeta {
  conversation_id?: string;
  provider?: string;
  model_name?: string;
}

interface ParsedStreamEvent {
  event: StreamEventName;
  data: {
    delta?: string;
    message?: ChatMessage;
    message_text?: string;
    [key: string]: unknown;
  };
}

function parseEvent(rawBlock: string): ParsedStreamEvent | null {
  const lines = rawBlock.split("\n");
  let event: StreamEventName = "chunk";
  let data = "";

  for (const line of lines) {
    if (line.startsWith("event:")) {
      event = line.slice(6).trim() as StreamEventName;
    }
    if (line.startsWith("data:")) {
      data += line.slice(5).trim();
    }
  }

  if (!data) {
    return null;
  }

  return {
    event,
    data: JSON.parse(data),
  };
}

export async function streamChat(
  payload: ChatRequestPayload,
  handlers: {
    onMeta?: (meta: StreamMeta) => void;
    onChunk: (delta: string) => void;
    onDone: (message: ChatMessage) => void;
    onError: (message: string) => void;
  },
  options?: {
    signal?: AbortSignal;
  },
) {
  const token = useAuthStore.getState().token;
  const response = await fetch(`${getApiBaseUrl()}/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token ?? ""}`,
    },
    body: JSON.stringify(payload),
    signal: options?.signal,
  });

  if (!response.ok || !response.body) {
    throw new Error("流式请求失败");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let aborted = false;

  const handleAbort = () => {
    aborted = true;
    void reader.cancel();
  };

  options?.signal?.addEventListener("abort", handleAbort, { once: true });

  try {
    while (true) {
      if (aborted) {
        throw new DOMException("The user aborted a request.", "AbortError");
      }

      const { value, done } = await reader.read();
      if (done) {
        if (aborted) {
          throw new DOMException("The user aborted a request.", "AbortError");
        }
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split("\n\n");
      buffer = blocks.pop() ?? "";

      for (const block of blocks) {
        const parsed = parseEvent(block);
        if (!parsed) {
          continue;
        }

        if (parsed.event === "meta") {
          handlers.onMeta?.({
            conversation_id: typeof parsed.data.conversation_id === "string" ? parsed.data.conversation_id : undefined,
            provider: typeof parsed.data.provider === "string" ? parsed.data.provider : undefined,
            model_name: typeof parsed.data.model_name === "string" ? parsed.data.model_name : undefined,
          });
        }

        if (parsed.event === "chunk" && parsed.data.delta) {
          handlers.onChunk(parsed.data.delta);
        }

        if (parsed.event === "done" && parsed.data.message) {
          handlers.onDone(parsed.data.message);
        }

        if (parsed.event === "error") {
          handlers.onError(String(parsed.data.message ?? "流式响应出错"));
        }
      }
    }
  } finally {
    options?.signal?.removeEventListener("abort", handleAbort);
  }
}
