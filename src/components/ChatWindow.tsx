import { useEffect, useRef, useState } from "react";
import { useChatStream } from "../hooks/useChatStream";
import { MessageBubble } from "./MessageBubble";
import { FileUpload } from "./FileUpload";

export function ChatWindow() {
  const [documentText, setDocumentText] = useState<string | null>(null);
  const [documentName, setDocumentName] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const { messages, sendMessage, isStreaming, stopStreaming, clearHistory } =
    useChatStream(documentText);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = input;
    setInput("");
    sendMessage(text);
  }

  return (
    <div className="chat-window">
      <header className="chat-header">
        <div>
          <h1>Doc Assistant</h1>
          <p className="chat-header__subtitle">
            {documentName ? `Chateando sobre: ${documentName}` : "Chat general — subí un PDF para enfocar la conversación"}
          </p>
        </div>
        {messages.length > 0 && (
          <button className="btn-ghost" onClick={clearHistory}>
            Limpiar chat
          </button>
        )}
      </header>

      <FileUpload
        activeFileName={documentName}
        onDocumentReady={(name, text) => {
          setDocumentName(name);
          setDocumentText(text);
        }}
        onClear={() => {
          setDocumentName(null);
          setDocumentText(null);
        }}
      />

      <div className="chat-messages" ref={scrollRef}>
        {messages.length === 0 && (
          <div className="empty-state">
            <p>Empezá la conversación escribiendo abajo.</p>
          </div>
        )}
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} />
        ))}
      </div>

      <form className="chat-input-row" onSubmit={handleSubmit}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Escribí tu mensaje..."
          disabled={isStreaming}
        />
        {isStreaming ? (
          <button type="button" className="btn-secondary" onClick={stopStreaming}>
            Detener
          </button>
        ) : (
          <button type="submit" className="btn-primary" disabled={!input.trim()}>
            Enviar
          </button>
        )}
      </form>
    </div>
  );
}
