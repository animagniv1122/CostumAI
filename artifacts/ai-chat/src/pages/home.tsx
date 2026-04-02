import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Bot, User, AlertCircle, Sparkles, Palette, RotateCcw } from "lucide-react";
import { useSendMessage, useGenerateTheme, useSaveTheme } from "@workspace/api-client-react";
import type { ChatMessage } from "@workspace/api-client-react";
import { useTheme } from "@/contexts/ThemeContext";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

const THEME_KEYWORDS = ["שנה עיצוב", "change design", "change theme", "design", "עיצוב", "theme", "style", "look like", "make it look", "transform to", "convert to"];

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "I am CostumAI. I can answer your questions, and if you ask me to change the design, I'll redesign this entire interface for you.",
    }
  ]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const sendMessageMutation = useSendMessage();
  const generateThemeMutation = useGenerateTheme();
  const saveThemeMutation = useSaveTheme();
  
  const { currentTheme, applyTheme, resetTheme } = useTheme();
  const { toast } = useToast();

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
    const textLower = input.toLowerCase();
    const isThemeRequest = THEME_KEYWORDS.some(kw => textLower.includes(kw));
    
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

    if (isThemeRequest) {
      toast({ title: "Generating your new design...", description: "Please wait a moment." });
      generateThemeMutation.mutate({
        data: { description: userMessage.content }
      }, {
        onSuccess: (theme) => {
          applyTheme(theme);
          saveThemeMutation.mutate({ data: theme });
          toast({ 
            title: "Theme applied!", 
            description: `Successfully switched to ${theme.name}`,
          });
        }
      });
    }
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

  const isGenerating = sendMessageMutation.isPending || generateThemeMutation.isPending;

  return (
    <div className="min-h-[100dvh] w-full flex flex-col text-foreground relative overflow-hidden transition-colors duration-1000">
      {!currentTheme && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden bg-mesh">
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
      )}

      {/* Header */}
      <motion.header 
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="flex-none p-4 md:p-6 flex items-center justify-between relative z-10 glass-panel border-x-0 border-t-0"
        style={{ borderColor: currentTheme?.inputBorderColor ? `${currentTheme.inputBorderColor}40` : undefined }}
      >
        <div className="flex items-center gap-3">
          <h1 className="text-xl md:text-2xl font-display font-light tracking-widest flex items-center gap-2"
              style={{ color: currentTheme?.primaryColor || 'currentColor' }}>
            <Sparkles className="w-5 h-5" />
            CostumAI
          </h1>
        </div>

        <div className="flex items-center gap-4">
          {currentTheme && (
            <div className="flex items-center gap-3 bg-black/20 rounded-full px-4 py-1.5 border border-white/10">
              <span className="text-xs font-medium truncate max-w-[100px] md:max-w-[200px]" style={{ color: currentTheme.primaryColor }}>
                {currentTheme.name}
              </span>
              <button 
                onClick={resetTheme}
                className="text-muted-foreground hover:text-foreground transition-colors"
                title="Reset Theme"
              >
                <RotateCcw size={14} />
              </button>
            </div>
          )}
          <Link href="/themes" className="flex items-center gap-2 text-sm font-medium hover:text-primary transition-colors">
            <Palette size={18} />
            <span className="hidden md:inline">My Themes</span>
          </Link>
        </div>
      </motion.header>

      {/* Chat Area */}
      <motion.main 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.3 }}
        className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 z-10 scroll-smooth relative"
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
                }`} style={msg.role === "user" && currentTheme ? { borderColor: currentTheme.primaryColor, color: currentTheme.primaryColor } : {}}>
                  {msg.role === "user" ? <User size={18} /> : <Bot size={18} />}
                </div>
                
                <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-6 py-4 leading-relaxed ${
                  msg.role === "user"
                    ? (currentTheme ? "theme-user-msg" : "bg-primary/10 border border-primary/20 text-primary-foreground/90 gold-glow")
                    : (currentTheme ? "theme-ai-msg backdrop-blur-xl" : "glass-panel shadow-2xl")
                }`} style={msg.role === "user" && currentTheme ? { borderColor: currentTheme.primaryColor, boxShadow: `0 0 10px ${currentTheme.primaryColor}40` } : {}}>
                  <p className="whitespace-pre-wrap font-medium">{msg.content}</p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {isGenerating && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-4 flex-row"
            >
              <div className="flex-none w-10 h-10 rounded-full flex items-center justify-center bg-gradient-to-br from-white/10 to-transparent border border-white/10 text-white/80 shadow-lg">
                <Bot size={18} />
              </div>
              <div className={`rounded-2xl px-6 py-5 flex items-center gap-2 ${currentTheme ? "theme-ai-msg backdrop-blur-xl" : "glass-panel"}`}>
                <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0 }} className="w-2 h-2 rounded-full" style={{ backgroundColor: currentTheme?.primaryColor || 'hsl(var(--primary))' }} />
                <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0.2 }} className="w-2 h-2 rounded-full" style={{ backgroundColor: currentTheme?.primaryColor || 'hsl(var(--primary))' }} />
                <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0.4 }} className="w-2 h-2 rounded-full" style={{ backgroundColor: currentTheme?.primaryColor || 'hsl(var(--primary))' }} />
              </div>
            </motion.div>
          )}

          {(sendMessageMutation.isError || generateThemeMutation.isError) && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-3 text-destructive p-4 rounded-xl glass-panel border-destructive/30"
            >
              <AlertCircle className="w-5 h-5" />
              <p className="text-sm">Connection disrupted or theme generation failed. Please try again.</p>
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
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/30 to-primary/0 rounded-3xl blur opacity-20 group-hover:opacity-40 transition duration-1000"
               style={{ background: currentTheme ? `linear-gradient(to right, ${currentTheme.inputGlowColor}, transparent)` : undefined }}></div>
          <div className={`relative flex items-end gap-3 rounded-3xl p-2 pl-4 md:p-3 md:pl-6 transition-all duration-300 border backdrop-blur-xl ${currentTheme ? "bg-black/20 theme-input-border" : "glass-panel gold-glow-focus border-transparent"}`}>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              placeholder="Initialize query or ask for a design change..."
              className="flex-1 bg-transparent border-0 focus:ring-0 resize-none py-3 text-foreground placeholder:text-foreground/40 max-h-[200px] min-h-[44px] overflow-y-auto text-base md:text-lg focus:outline-none"
              rows={1}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isGenerating}
              className="flex-none h-12 w-12 rounded-2xl flex items-center justify-center transition-all duration-300 disabled:opacity-50 disabled:hover:shadow-none mb-1 md:mb-0"
              style={{ 
                background: currentTheme ? currentTheme.primaryColor : 'linear-gradient(to bottom right, hsl(var(--primary)), hsl(var(--primary)/0.8))',
                color: currentTheme ? '#000' : 'hsl(var(--primary-foreground))',
                boxShadow: currentTheme && input.trim() && !isGenerating ? `0 0 20px ${currentTheme.inputGlowColor}` : (input.trim() && !isGenerating ? '0 0 20px rgba(212,160,23,0.5)' : 'none')
              }}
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
