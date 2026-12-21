import { useState, useRef, useEffect } from "react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessageCircle, X, Send, Bot, User, Loader2 } from "lucide-react";
import { PATH_DROP } from "@/components/brand/logoPaths";
import { DROP_VIEWBOX, DropDots } from "@/components/liquid/LiquidDrop";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export default function ChatWidget() {
  const { lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || streaming) return;

    const userMsg: ChatMessage = { role: "user", content: trimmed };
    const currentMessages = [...messages, userMsg];
    setMessages(currentMessages);
    setInput("");
    setStreaming(true);

    const assistantMsg: ChatMessage = { role: "assistant", content: "" };
    setMessages([...currentMessages, assistantMsg]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: messages.map(m => ({ role: m.role === "user" ? "user" : "model", content: m.content })),
          lang,
        }),
      });

      if (!res.ok) throw new Error("Failed to send message");

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";
      let buffer = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.error) throw new Error(data.error);
                if (data.content) {
                  accumulated += data.content;
                  setMessages(prev => {
                    const updated = [...prev];
                    updated[updated.length - 1] = { role: "assistant", content: accumulated };
                    return updated;
                  });
                }
                if (data.done) break;
              } catch (parseErr) {
                if (parseErr instanceof Error && parseErr.message !== "Unexpected end of JSON input") {
                  throw parseErr;
                }
              }
            }
          }
        }
      }
    } catch (err) {
      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          role: "assistant",
          content: lang === "en"
            ? "Sorry, I encountered an error. Please try again."
            : "عذرًا، حدث خطأ. يرجى المحاولة مرة أخرى.",
        };
        return updated;
      });
    } finally {
      setStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const welcomeMessage = lang === "en"
    ? "Welcome to API! How can I help you today with our products or corporate information?"
    : "مرحبًا بكم في شركة عمّان للصناعات الدوائية! كيف يمكنني مساعدتك اليوم بشأن منتجاتنا أو معلومات الشركة؟";

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="chat-drop group fixed bottom-5 z-50 flex items-end justify-center outline-none transition-transform duration-300 hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-primary/40 rounded-full"
          style={{ [lang === "ar" ? "left" : "right"]: "1.25rem" }}
          aria-label={lang === "ar" ? "تحدّث مع مساعد الشركة" : "Chat with the API assistant"}
          data-testid="button-chat-open"
        >
          {/* the logo drop: white with a red outline, red dots fill it up on hover */}
          <svg viewBox={DROP_VIEWBOX} className="h-[4.4rem] w-auto overflow-visible drop-shadow-[0_8px_16px_hsl(343_40%_25%/0.25)]" aria-hidden="true">
            <defs>
              <clipPath id="chat-drop-fill">
                <rect x="240" y="2" width="70" height="90" className="chat-drop-level" />
              </clipPath>
            </defs>
            <path d={PATH_DROP} fill="#fff" />
            <g clipPath="url(#chat-drop-fill)"><DropDots shine={false} /></g>
            <path d={PATH_DROP} fill="none" stroke="hsl(var(--brand))" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="absolute bottom-[18%] left-1/2 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full bg-white text-primary shadow-sm ring-1 ring-primary/15">
            <MessageCircle className="h-4 w-4" />
          </span>
        </button>
      )}

      {open && (
        <div
          className="fixed bottom-6 z-50 w-[360px] max-w-[calc(100vw-2rem)] flex flex-col bg-background border rounded-2xl shadow-2xl overflow-hidden"
          style={{
            [lang === "ar" ? "left" : "right"]: "1.5rem",
            height: "min(520px, calc(100vh - 6rem))",
          }}
          data-testid="chat-widget"
        >
          <div className="bg-primary text-white px-4 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold leading-tight">
                  {lang === "en" ? "API Assistant" : "مساعد API"}
                </p>
                <p className="text-[10px] text-white/70 leading-tight">
                  {lang === "en" ? "Powered by AI" : "مدعوم بالذكاء الاصطناعي"}
                </p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="h-7 w-7 rounded-full hover:bg-white/20 flex items-center justify-center transition-colors"
              data-testid="button-chat-close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3" data-testid="chat-messages">
            <div className="flex gap-2">
              <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="h-3.5 w-3.5 text-primary" />
              </div>
              <div className="bg-muted rounded-xl rounded-tl-sm px-3 py-2 max-w-[85%]">
                <p className="text-sm leading-relaxed" data-testid="text-welcome-message">{welcomeMessage}</p>
              </div>
            </div>

            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                <div className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  msg.role === "user" ? "bg-primary text-white" : "bg-primary/10"
                }`}>
                  {msg.role === "user"
                    ? <User className="h-3.5 w-3.5" />
                    : <Bot className="h-3.5 w-3.5 text-primary" />
                  }
                </div>
                <div className={`rounded-xl px-3 py-2 max-w-[85%] ${
                  msg.role === "user"
                    ? "bg-primary text-white rounded-tr-sm"
                    : "bg-muted rounded-tl-sm"
                }`}>
                  {msg.content ? (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <div className="flex items-center gap-1.5 py-1">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                      <span className="text-xs text-muted-foreground">
                        {lang === "en" ? "Thinking..." : "جاري التفكير..."}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t px-3 py-2.5 shrink-0">
            <div className="flex items-center gap-2">
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={lang === "en" ? "Ask about API products, markets..." : "اسأل عن منتجات API، الأسواق..."}
                disabled={streaming}
                className="text-sm h-9"
                data-testid="input-chat-message"
              />
              <Button
                size="icon"
                className="h-9 w-9 shrink-0"
                onClick={sendMessage}
                disabled={!input.trim() || streaming}
                data-testid="button-chat-send"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
