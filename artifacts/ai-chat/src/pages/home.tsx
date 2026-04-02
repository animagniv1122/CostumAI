import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Bot, User, AlertCircle, Sparkles } from "lucide-react";
import { useSendMessage } from "@workspace/api-client-react";
import type { ChatMessage } from "@workspace/api-client-react";

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "I am ready. How may I assist you today?",
    }
  ]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const sendMessageMutation = useSendMessage();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || sendMessageMutation.isPending) return;

    const userMessage: ChatMessage = { role: "user", content: input.trim() };
    const newHistory = [...messages, userMessage];
    
    setMessages(newHistory);
    setInput("");

    sendMessageMutation.mutate({
      data: {
        messages: newHistory,
        model: "llama-3.3-70b-versatile"
      }
    }, {
      onSuccess: (response) => {
        setMessages([...newHistory, response.message]);
      },
      onError: (error) => {
        console.error("Failed to send message:", error);
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col bg-mesh text-foreground relative overflow-hidden">
      {/* Background Particles/Glows */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 0.15, scale: 1 }}
          transition={{ duration: 3, ease: "easeOut" }}
          className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary blur-[120px]"
        />
        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 0.05, scale: 1 }}
          transition={{ duration: 4, ease: "easeOut", delay: 0.5 }}
          className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-500 blur-[150px]"
        />
      </div>

      {/* Header */}
      <motion.header 
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="flex-none p-6 text-center relative z-10 glass-panel border-x-0 border-t-0"
      >
        <h1 className="text-2xl md:text-3xl font-display font-light tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-primary/80 via-primary to-white flex items-center justify-center gap-3">
          <Sparkles className="w-6 h-6 text-primary" />
          NEXUS
        </h1>
        <p className="text-muted-foreground/60 text-xs tracking-[0.2em] mt-2 uppercase font-medium">Cognitive Interface</p>
      </motion.header>

      {/* Chat Area */}
      <motion.main 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.3 }}
        className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 z-10 scroll-smooth"
      >
        <div className="max-w-4xl mx-auto space-y-8">
          <AnimatePresence initial={false}>
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className={`flex gap-4 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
              >
                <div className={`flex-none w-10 h-10 rounded-full flex items-center justify-center shadow-lg ${
                  msg.role === "user" 
                    ? "bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/30 text-primary" 
                    : "bg-gradient-to-br from-white/10 to-transparent border border-white/10 text-white/80"
                }`}>
                  {msg.role === "user" ? <User size={18} /> : <Bot size={18} />}
                </div>
                
                <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-6 py-4 leading-relaxed ${
                  msg.role === "user"
                    ? "bg-primary/10 border border-primary/20 text-primary-foreground/90 gold-glow"
                    : "glass-panel text-foreground shadow-2xl"
                }`}>
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {sendMessageMutation.isPending && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-4 flex-row"
            >
              <div className="flex-none w-10 h-10 rounded-full flex items-center justify-center bg-gradient-to-br from-white/10 to-transparent border border-white/10 text-white/80 shadow-lg">
                <Bot size={18} />
              </div>
              <div className="glass-panel rounded-2xl px-6 py-5 flex items-center gap-2">
                <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0 }} className="w-2 h-2 rounded-full bg-primary/80" />
                <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0.2 }} className="w-2 h-2 rounded-full bg-primary/80" />
                <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0.4 }} className="w-2 h-2 rounded-full bg-primary/80" />
              </div>
            </motion.div>
          )}

          {sendMessageMutation.isError && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-3 text-destructive p-4 rounded-xl glass-panel border-destructive/30"
            >
              <AlertCircle className="w-5 h-5" />
              <p className="text-sm">Connection disrupted. Please try again.</p>
            </motion.div>
          )}
          <div ref={messagesEndRef} className="h-4" />
        </div>
      </motion.main>

      {/* Input Area */}
      <motion.footer 
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="flex-none p-4 md:p-8 z-20 relative"
      >
        <div className="max-w-4xl mx-auto relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/30 to-primary/0 rounded-3xl blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>
          <div className="relative flex items-end gap-3 glass-panel rounded-3xl p-2 pl-4 md:p-3 md:pl-6 gold-glow-focus transition-all duration-300">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              placeholder="Initialize query..."
              className="flex-1 bg-transparent border-0 focus:ring-0 resize-none py-3 text-foreground placeholder:text-muted-foreground/50 max-h-[200px] min-h-[44px] overflow-y-auto text-base md:text-lg focus:outline-none"
              rows={1}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || sendMessageMutation.isPending}
              className="flex-none h-12 w-12 rounded-2xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground flex items-center justify-center hover:shadow-[0_0_20px_rgba(212,160,23,0.5)] transition-all duration-300 disabled:opacity-50 disabled:hover:shadow-none mb-1 md:mb-0"
              data-testid="button-send"
            >
              <Send size={20} className={input.trim() ? "translate-x-0.5 -translate-y-0.5" : ""} />
            </button>
          </div>
        </div>
      </motion.footer>
    </div>
  );
}
