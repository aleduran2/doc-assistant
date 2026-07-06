import ReactMarkdown from "react-markdown";
import type { Message } from "../hooks/useChatStream";

interface MessageBubbleProps {
  message: Message;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === "user";

  return (
    <div className={`bubble-row ${isUser ? "bubble-row--user" : "bubble-row--assistant"}`}>
      <div className={`bubble ${isUser ? "bubble--user" : "bubble--assistant"}`}>
        {message.content ? (
          <ReactMarkdown>{message.content}</ReactMarkdown>
        ) : (
          <span className="bubble__typing" aria-label="Escribiendo">
            <span />
            <span />
            <span />
          </span>
        )}
        {message.status === "error" && <p className="bubble__error-tag">Error</p>}
      </div>
    </div>
  );
}
