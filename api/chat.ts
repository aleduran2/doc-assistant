import type { VercelRequest, VercelResponse } from "@vercel/node";

// Esta función corre en el servidor (Vercel), nunca en el browser.
// Así la API key nunca queda expuesta en el código del cliente.

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatRequestBody {
  messages: ChatMessage[];
  documentContext?: string; // texto extraído del PDF, si el usuario subió uno
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Método no permitido" });
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "Falta configurar ANTHROPIC_API_KEY en el servidor" });
    return;
  }

  const { messages, documentContext } = req.body as ChatRequestBody;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: "Se requiere al menos un mensaje" });
    return;
  }

  const systemPrompt = documentContext
    ? `Respondé las preguntas del usuario basándote en el siguiente documento. Si la respuesta no está en el documento, decilo claramente en vez de inventar.\n\n--- DOCUMENTO ---\n${documentContext.slice(0, 50000)}\n--- FIN DOCUMENTO ---`
    : "Sos un asistente conversacional útil y conciso.";

  try {
    const anthropicResponse = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1500,
        system: systemPrompt,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        stream: true,
      }),
    });

    if (!anthropicResponse.ok || !anthropicResponse.body) {
      const errText = await anthropicResponse.text();
      res.status(anthropicResponse.status).json({ error: errText });
      return;
    }

    // Reenviamos el stream de Server-Sent Events tal cual al cliente.
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const reader = anthropicResponse.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(decoder.decode(value, { stream: true }));
    }

    res.end();
  } catch (err) {
    console.error("Error llamando a la API de Anthropic:", err);
    res.status(500).json({ error: "Error interno al contactar la API" });
  }
}
