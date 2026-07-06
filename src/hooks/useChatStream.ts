import { useCallback, useRef, useState } from "react";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  status: "complete" | "streaming" | "error";
}

const STORAGE_KEY = "doc-assistant:history";

function loadHistory(): Message[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Message[]) : [];
  } catch {
    return [];
  }
}

function saveHistory(messages: Message[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  } catch {
    // localStorage lleno o no disponible: no rompemos la app por esto.
  }
}

let idCounter = 0;
function nextId() {
  idCounter += 1;
  return `msg_${Date.now()}_${idCounter}`;
}

export function useChatStream(documentContext: string | null) {
  const [messages, setMessages] = useState<Message[]>(() => loadHistory());
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const persist = useCallback((next: Message[]) => {
    setMessages(next);
    saveHistory(next);
  }, []);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isStreaming) return;

      const userMsg: Message = { id: nextId(), role: "user", content: text, status: "complete" };
      const assistantMsg: Message = { id: nextId(), role: "assistant", content: "", status: "streaming" };

      const historyForApi = [...messages, userMsg];
      persist([...historyForApi, assistantMsg]);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: historyForApi.map((m) => ({ role: m.role, content: m.content })),
            documentContext: documentContext ?? undefined,
          }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          throw new Error(`Respuesta del servidor: ${res.status}`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let fullText = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const dataStr = line.slice(6).trim();
            if (!dataStr || dataStr === "[DONE]") continue;

            try {
              const event = JSON.parse(dataStr);
              if (event.type === "content_block_delta" && event.delta?.text) {
                fullText += event.delta.text;
                persist(
                  historyForApi.concat({ ...assistantMsg, content: fullText, status: "streaming" })
                );
              }
            } catch {
              // Ignoramos líneas de evento que no sean JSON válido (ej: "event: ...")
            }
          }
        }

        persist(historyForApi.concat({ ...assistantMsg, content: fullText, status: "complete" }));
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        console.error("Error en el streaming:", err);
        persist(
          historyForApi.concat({
            ...assistantMsg,
            content: "Hubo un error al generar la respuesta. Probá de nuevo.",
            status: "error",
          })
        );
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [messages, isStreaming, documentContext, persist]
  );

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const clearHistory = useCallback(() => {
    persist([]);
  }, [persist]);

  return { messages, sendMessage, isStreaming, stopStreaming, clearHistory };
}
