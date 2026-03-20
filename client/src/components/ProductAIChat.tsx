import { useState, useRef, useEffect } from "react";
import { Bot, Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ProductContext {
  nameEn: string;
  nameAr?: string | null;
  category?: string | null;
  descriptionEn?: string | null;
  descriptionAr?: string | null;
  detailsEn?: string | null;
  detailsAr?: string | null;
}

interface ProductAIChatProps {
  product: ProductContext;
  lang: string;
}

function MarkdownMessage({ content, isStreaming }: { content: string; isStreaming: boolean }) {
  return (
    <div className="prose-chat text-sm leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h3: ({ children }) => (
            <h3 className="text-[hsl(348,70%,32%)] font-bold text-sm mt-3 mb-1 first:mt-0 border-b border-primary/20 pb-0.5">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-foreground font-semibold text-xs mt-2 mb-0.5 uppercase tracking-wide opacity-70">
              {children}
            </h4>
          ),
          strong: ({ children }) => (
            <strong className="font-bold text-[hsl(348,70%,30%)]">{children}</strong>
          ),
          em: ({ children }) => (
            <em className="italic text-muted-foreground">{children}</em>
          ),
          ul: ({ children }) => (
            <ul className="my-1.5 space-y-0.5 list-none pl-0">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="my-1.5 space-y-0.5 list-decimal pl-4">{children}</ol>
          ),
          li: ({ children }) => (
            <li className="flex items-start gap-1.5 text-sm">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary/50 shrink-0" />
              <span>{children}</span>
            </li>
          ),
          p: ({ children }) => (
            <p className="my-1 leading-relaxed text-sm">{children}</p>
          ),
          hr: () => (
            <hr className="my-3 border-border/60" />
          ),
          code: ({ children }) => (
            <code className="bg-muted px-1 py-0.5 rounded text-xs font-mono">{children}</code>
          ),
          a: ({ href, children }) => (
            <a href={href} className="text-primary underline hover:text-primary/80 transition-colors">
              {children}
            </a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
      {isStreaming && (
        <span className="inline-block w-1.5 h-4 bg-primary/60 ml-0.5 animate-pulse rounded-sm align-middle" />
      )}
    </div>
  );
}

export default function ProductAIChat({ product, lang }: ProductAIChatProps) {
  const isAr = lang === "ar";
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingIndex, setStreamingIndex] = useState<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [autoAsked, setAutoAsked] = useState(false);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!autoAsked && messages.length === 0) {
      setAutoAsked(true);
      const autoMessage = isAr
        ? `أخبرني عن منتج ${product.nameAr || product.nameEn}`
        : `Tell me about ${product.nameEn}`;
      sendMessage(autoMessage);
    }
  }, []);

  async function sendMessage(text: string) {
    if (!text.trim() || isStreaming) return;

    const userMsg: ChatMessage = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsStreaming(true);

    const history = messages.map((m) => ({ role: m.role, content: m.content }));

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history,
          lang,
          productContext: {
            nameEn: product.nameEn,
            nameAr: product.nameAr,
            category: product.category,
            descriptionEn: product.descriptionEn || "",
            descriptionAr: product.descriptionAr || "",
            detailsEn: product.detailsEn || "",
            detailsAr: product.detailsAr || "",
          },
        }),
      });

      if (!res.ok || !res.body) {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: isAr ? "عذراً، حدث خطأ. حاول مرة أخرى." : "Sorry, an error occurred. Please try again." },
        ]);
        setIsStreaming(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = "";

      setMessages((prev) => {
        const next = [...prev, { role: "assistant" as const, content: "" }];
        setStreamingIndex(next.length - 1);
        return next;
      });

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") break;
            try {
              const parsed = JSON.parse(data);
              if (parsed.content) {
                assistantText += parsed.content;
                setMessages((prev) => {
                  const updated = [...prev];
                  updated[updated.length - 1] = { role: "assistant", content: assistantText };
                  return updated;
                });
              }
            } catch {}
          }
        }
      }
    } catch {
      setMessages((prev) => [
        ...prev.slice(0, -1),
        { role: "assistant", content: isAr ? "عذراً، حدث خطأ." : "Sorry, an error occurred." },
      ]);
    }

    setIsStreaming(false);
    setStreamingIndex(null);
  }

  return (
    <div className="flex flex-col h-full" data-testid="product-ai-chat">
      {/* Header */}
      <div className="flex items-center gap-2.5 px-4 py-3 border-b bg-gradient-to-r from-primary/8 to-primary/4 rounded-t-lg">
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/15 ring-1 ring-primary/30">
          <Bot className="h-3.5 w-3.5 text-primary" />
        </div>
        <div>
          <p className="text-sm font-semibold leading-none">
            {isAr ? "مساعد المنتج الذكي" : "AI Product Assistant"}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {isAr ? "مدعوم بالذكاء الاصطناعي · عمّان للصناعات الدوائية" : "Powered by AI · Amman Pharmaceutical Industries"}
          </p>
        </div>
        {isStreaming && (
          <div className="ms-auto flex items-center gap-1 text-[10px] text-primary/70">
            <span className="inline-flex gap-0.5">
              <span className="h-1.5 w-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "0ms" }} />
              <span className="h-1.5 w-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="h-1.5 w-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "300ms" }} />
            </span>
            <span>{isAr ? "يكتب..." : "Typing..."}</span>
          </div>
        )}
      </div>

      {/* Messages */}
      <div
        className="flex-1 overflow-y-auto px-3 py-3 space-y-3 min-h-[220px] max-h-[420px] scroll-smooth"
        dir={isAr ? "rtl" : "ltr"}
      >
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === "user" ? (isAr ? "justify-start" : "justify-end") : (isAr ? "justify-end" : "justify-start")}`}
            data-testid={`chat-bubble-${msg.role}-${i}`}
          >
            {msg.role === "assistant" && (
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20 mt-1 me-1.5">
                <Bot className="h-3 w-3 text-primary" />
              </div>
            )}
            <div
              className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground rounded-br-sm"
                  : "bg-muted/60 border border-border/50 rounded-bl-sm"
              }`}
              data-testid={`chat-message-${msg.role}-${i}`}
            >
              {msg.role === "user" ? (
                <p className="leading-relaxed">{msg.content}</p>
              ) : msg.content ? (
                <MarkdownMessage
                  content={msg.content}
                  isStreaming={isStreaming && i === streamingIndex}
                />
              ) : (
                <div className="flex items-center gap-1.5 py-0.5">
                  <Loader2 className="h-3 w-3 animate-spin text-primary/60" />
                  <span className="text-xs text-muted-foreground">
                    {isAr ? "جاري الكتابة..." : "Thinking..."}
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t bg-muted/20">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isAr ? "اسأل عن هذا المنتج..." : "Ask about this product..."}
            disabled={isStreaming}
            className="flex-1 h-9 text-sm bg-background border-border/60 focus-visible:ring-primary/30"
            dir={isAr ? "rtl" : "ltr"}
            data-testid="input-ai-chat"
          />
          <Button
            type="submit"
            size="sm"
            disabled={!input.trim() || isStreaming}
            className="h-9 w-9 p-0 bg-primary hover:bg-primary/90 shrink-0"
            data-testid="button-ai-send"
          >
            {isStreaming
              ? <Loader2 className="h-4 w-4 animate-spin" />
              : <Send className="h-3.5 w-3.5" />
            }
          </Button>
        </form>
        <p className="text-[10px] text-muted-foreground text-center mt-2">
          {isAr
            ? "المعلومات عامة فقط · استشر طبيبك أو صيدلانيك"
            : "For informational purposes only · Consult your doctor or pharmacist"}
        </p>
      </div>
    </div>
  );
}
