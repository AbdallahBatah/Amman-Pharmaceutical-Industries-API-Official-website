import { useState, useRef, useEffect } from "react";
import { Bot, Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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

export default function ProductAIChat({ product, lang }: ProductAIChatProps) {
  const isAr = lang === "ar";
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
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
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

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
  }

  return (
    <div className="flex flex-col h-full" data-testid="product-ai-chat">
      <div className="flex items-center gap-2 p-3 border-b bg-primary/5 rounded-t-lg">
        <Bot className="h-4 w-4 text-primary" />
        <span className="text-sm font-semibold">{isAr ? "مساعد المنتج الذكي" : "AI Product Assistant"}</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-[200px] max-h-[300px]">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
              }`}
              data-testid={`chat-message-${msg.role}-${i}`}
            >
              {msg.content || (
                <div className="flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span className="text-xs">{isAr ? "جاري الكتابة..." : "Typing..."}</span>
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>

      <div className="p-3 border-t">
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
            className="flex-1 h-9 text-sm"
            data-testid="input-ai-chat"
          />
          <Button
            type="submit"
            size="sm"
            disabled={!input.trim() || isStreaming}
            className="h-9 px-3"
            data-testid="button-ai-send"
          >
            {isStreaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
      </div>
    </div>
  );
}
