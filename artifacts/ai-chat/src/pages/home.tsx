import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, Bot, User, AlertCircle, Sparkles, Palette,
  RotateCcw, Plus, MessageSquare, Trash2, Share2,
  ChevronLeft, ChevronRight, Menu, X, ArrowLeftRight,
  UserCircle2, Settings, LogOut, Search
} from "lucide-react";
import { useSendMessage, useGenerateTheme, useSaveTheme } from "@workspace/api-client-react";
import type { ChatMessage } from "@workspace/api-client-react";
import { useTheme } from "@/contexts/ThemeContext";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useConversations } from "@/hooks/useConversations";
import { toast as sonnerToast } from "sonner";

const THEME_KEYWORDS = [
  "שנה עיצוב", "change design", "change theme", "design", "עיצוב",
  "theme", "style", "look like", "make it look", "transform to", "convert to",
  "make it", "turn it"
];

const DEFAULT_MESSAGES: ChatMessage[] = [
  {
    role: "assistant",
    content: "I am CostumAI — your personal AI that can answer questions and redesign this entire interface on command.\n\nTry saying: \"Change the design to One Piece\" or \"Make it look like cyberpunk\".",
  }
];

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>(DEFAULT_MESSAGES);
  const [input, setInput] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [messageSide, setMessageSide] = useState<"left" | "right">("left");
  const [profileOpen, setProfileOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const sendMessageMutation = useSendMessage();
  const generateThemeMutation = useGenerateTheme();
  const saveThemeMutation = useSaveTheme();

  const { currentTheme, applyTheme, resetTheme } = useTheme();
  const { toast } = useToast();

  const {
    conversations,
    activeId,
    setActiveId,
    createConversation,
    updateConversation,
    deleteConversation,
  } = useConversations();

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const startNewChat = useCallback(() => {
    setMessages(DEFAULT_MESSAGES);
    setActiveId(null);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  }, [setActiveId]);

  const loadConversation = useCallback((id: string) => {
    const conv = conversations.find(c => c.id === id);
    if (conv) {
      setMessages(conv.messages.length ? conv.messages : DEFAULT_MESSAGES);
      setActiveId(id);
    }
  }, [conversations, setActiveId]);

  const handleSend = useCallback(() => {
    if (!input.trim() || sendMessageMutation.isPending) return;

    const userMessage: ChatMessage = { role: "user", content: input.trim() };
    const baseMessages = messages.filter(m => !(m.role === "assistant" && m === DEFAULT_MESSAGES[0]));
    const newHistory = [...baseMessages, userMessage];
    const textLower = input.toLowerCase();
    const isThemeRequest = THEME_KEYWORDS.some(kw => textLower.includes(kw));

    setMessages(newHistory);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    let currentConvId = activeId;
    if (!currentConvId) {
      const conv = createConversation(userMessage);
      currentConvId = conv.id;
    } else {
      updateConversation(currentConvId, newHistory);
    }

    sendMessageMutation.mutate(
      { data: { messages: newHistory, model: "llama-3.3-70b-versatile" } },
      {
        onSuccess: (response) => {
          const finalMessages = [...newHistory, response.message];
          setMessages(finalMessages);
          if (currentConvId) updateConversation(currentConvId, finalMessages);
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to get a response. Please try again." });
        }
      }
    );

    if (isThemeRequest) {
      sonnerToast.loading("Generating your new design...", { id: "theme-gen" });
      generateThemeMutation.mutate(
        { data: { description: userMessage.content } },
        {
          onSuccess: (theme) => {
            applyTheme(theme);
            saveThemeMutation.mutate({ data: theme });
            sonnerToast.success(`Theme applied: ${theme.name}`, { id: "theme-gen" });
          },
          onError: () => {
            sonnerToast.error("Theme generation failed. Try again.", { id: "theme-gen" });
          }
        }
      );
    }
  }, [input, messages, sendMessageMutation, generateThemeMutation, saveThemeMutation, activeId, createConversation, updateConversation, applyTheme, toast]);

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
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  };

  const handleShare = () => {
    const text = messages
      .filter(m => m.role !== "assistant" || m !== DEFAULT_MESSAGES[0])
      .map(m => `${m.role === "user" ? "You" : "CostumAI"}: ${m.content}`)
      .join("\n\n");
    navigator.clipboard.writeText(text).then(() => {
      sonnerToast.success("Conversation copied to clipboard!");
    });
  };

  const isGenerating = sendMessageMutation.isPending || generateThemeMutation.isPending;
  const isFlipped = messageSide === "right";

  const accentColor = currentTheme?.primaryColor || "hsl(var(--primary))";

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden text-foreground relative transition-colors duration-700">

      {/* Sidebar */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.aside
            key="sidebar"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 260, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            className="flex-none h-full flex flex-col overflow-hidden border-r border-white/8 relative z-10"
            style={{ background: "rgba(10,12,20,0.85)", backdropFilter: "blur(16px)" }}
          >
            <div className="flex flex-col h-full min-w-[260px]">
              {/* Sidebar header */}
              <div className="p-4 flex items-center gap-2 border-b border-white/8">
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="p-1.5 rounded-full hover:bg-white/10 transition-colors text-muted-foreground"
                >
                  <Menu size={18} />
                </button>
                <Search size={18} className="text-muted-foreground" />
              </div>

              {/* New Chat */}
              <div className="p-3">
                <button
                  onClick={startNewChat}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/8 transition-colors text-sm font-medium group"
                  style={{ color: activeId === null ? accentColor : undefined }}
                >
                  <Plus size={18} className="flex-none" style={{ color: activeId === null ? accentColor : undefined }} />
                  New chat
                </button>
              </div>

              {/* Conversation list */}
              <div className="flex-1 overflow-y-auto px-2 py-1 space-y-0.5 scrollbar-thin">
                {conversations.length === 0 ? (
                  <p className="text-xs text-muted-foreground/60 text-center py-8 px-4">
                    Your conversations will appear here
                  </p>
                ) : (
                  conversations.map(conv => (
                    <div
                      key={conv.id}
                      className={`group flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-colors text-sm ${
                        conv.id === activeId
                          ? "bg-white/10 text-foreground"
                          : "text-muted-foreground hover:bg-white/6 hover:text-foreground"
                      }`}
                      onClick={() => loadConversation(conv.id)}
                    >
                      <MessageSquare size={14} className="flex-none shrink-0" />
                      <span className="truncate flex-1 text-xs leading-snug">{conv.title}</span>
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteConversation(conv.id); }}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded hover:text-destructive transition-all"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Sidebar footer */}
              <div className="border-t border-white/8 p-3 space-y-1">
                <Link
                  href="/themes"
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/8 transition-colors text-sm text-muted-foreground hover:text-foreground"
                >
                  <Palette size={16} className="flex-none" />
                  My Themes
                </Link>

                <div className="relative">
                  <button
                    onClick={() => setProfileOpen(p => !p)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/8 transition-colors text-sm text-muted-foreground hover:text-foreground"
                  >
                    <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                         style={{ background: `${accentColor}30`, color: accentColor }}>
                      U
                    </div>
                    <span className="flex-1 text-left text-foreground font-medium">Profile</span>
                  </button>

                  <AnimatePresence>
                    {profileOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 4, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.97 }}
                        transition={{ duration: 0.15 }}
                        className="absolute bottom-full left-0 right-0 mb-1 rounded-xl border border-white/10 overflow-hidden"
                        style={{ background: "rgba(18,20,30,0.98)", backdropFilter: "blur(20px)" }}
                      >
                        <div className="p-3 border-b border-white/8 flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg"
                               style={{ background: `${accentColor}20`, color: accentColor }}>U</div>
                          <div>
                            <p className="text-sm font-medium">CostumAI User</p>
                            <p className="text-xs text-muted-foreground">user@costumai.ai</p>
                          </div>
                        </div>
                        <button className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/6 transition-colors text-sm text-muted-foreground">
                          <Settings size={14} /> Settings
                        </button>
                        <button className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/6 transition-colors text-sm text-muted-foreground">
                          <LogOut size={14} /> Sign out
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 relative">

        {/* Top header */}
        <header
          className="flex-none flex items-center justify-between px-4 h-14 border-b border-white/8 relative z-10"
          style={{ background: "rgba(10,12,20,0.6)", backdropFilter: "blur(16px)" }}
        >
          <div className="flex items-center gap-3">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-1.5 rounded-full hover:bg-white/10 transition-colors text-muted-foreground"
              >
                <Menu size={18} />
              </button>
            )}
            <div className="flex items-center gap-2">
              <Sparkles size={16} style={{ color: accentColor }} />
              <span className="text-sm font-medium font-display tracking-wide" style={{ color: accentColor }}>
                CostumAI
              </span>
            </div>
            {currentTheme && (
              <div className="flex items-center gap-2 bg-black/20 rounded-full px-3 py-1 border border-white/10">
                <span className="text-xs font-medium max-w-[120px] truncate" style={{ color: accentColor }}>
                  {currentTheme.name}
                </span>
                <button
                  onClick={resetTheme}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  title="Reset theme"
                >
                  <RotateCcw size={11} />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              title="Share conversation"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-white/10 hover:bg-white/8 transition-colors text-muted-foreground hover:text-foreground"
            >
              <Share2 size={13} />
              Share
            </button>
          </div>
        </header>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto relative">
          <div className="max-w-3xl mx-auto px-4 py-8 space-y-1 min-h-full">
            <AnimatePresence initial={false}>
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className={`flex items-start gap-3 py-3 ${isFlipped ? "flex-row-reverse" : "flex-row"}`}
                >
                  {/* Avatar */}
                  <div
                    className="flex-none w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold mt-0.5 shrink-0"
                    style={
                      msg.role === "user"
                        ? { background: `${accentColor}25`, color: accentColor, border: `1px solid ${accentColor}40` }
                        : { background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.7)", border: "1px solid rgba(255,255,255,0.1)" }
                    }
                  >
                    {msg.role === "user" ? <User size={14} /> : <Bot size={14} />}
                  </div>

                  {/* Message content */}
                  <div className={`flex flex-col gap-1 max-w-[85%] ${isFlipped ? "items-end" : "items-start"}`}>
                    <span className="text-xs text-muted-foreground/70 font-medium px-1">
                      {msg.role === "user" ? "You" : "CostumAI"}
                    </span>
                    <div
                      className={`rounded-2xl px-4 py-3 leading-relaxed text-sm md:text-base ${
                        msg.role === "user"
                          ? "rounded-tl-sm"
                          : "bg-transparent rounded-tl-sm"
                      }`}
                      style={
                        msg.role === "user"
                          ? {
                              background: currentTheme
                                ? `${currentTheme.userMessageColor}`
                                : "rgba(212,160,23,0.12)",
                              border: `1px solid ${accentColor}30`,
                            }
                          : {
                              background: currentTheme
                                ? `${currentTheme.aiBubbleColor}`
                                : "rgba(255,255,255,0.04)",
                              border: "1px solid rgba(255,255,255,0.06)",
                            }
                      }
                    >
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Loading indicator */}
            {isGenerating && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex items-start gap-3 py-3 ${isFlipped ? "flex-row-reverse" : "flex-row"}`}
              >
                <div className="flex-none w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                     style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <Bot size={14} className="text-white/70" />
                </div>
                <div className="flex items-center gap-1.5 px-4 py-3 rounded-2xl mt-5"
                     style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                  {[0, 0.2, 0.4].map((d, j) => (
                    <motion.div
                      key={j}
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ duration: 1.4, repeat: Infinity, delay: d }}
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: accentColor }}
                    />
                  ))}
                </div>
              </motion.div>
            )}

            {(sendMessageMutation.isError) && (
              <div className="flex items-center gap-2 text-destructive text-sm p-3 rounded-xl bg-destructive/10 border border-destructive/20 mx-2">
                <AlertCircle size={15} />
                Connection error. Please try again.
              </div>
            )}

            <div ref={messagesEndRef} className="h-4" />
          </div>

          {/* Side flip button */}
          <button
            onClick={() => setMessageSide(s => s === "left" ? "right" : "left")}
            title="Switch message side"
            className="fixed bottom-28 right-4 z-20 w-9 h-9 rounded-full flex items-center justify-center border border-white/15 hover:bg-white/10 transition-all text-muted-foreground hover:text-foreground shadow-lg"
            style={{ background: "rgba(10,12,20,0.8)", backdropFilter: "blur(12px)" }}
          >
            <ArrowLeftRight size={15} />
          </button>
        </div>

        {/* Input area */}
        <div
          className="flex-none px-4 pb-4 pt-3 relative z-10 border-t border-white/8"
          style={{ background: "rgba(10,12,20,0.6)", backdropFilter: "blur(16px)" }}
        >
          <div className="max-w-3xl mx-auto">
            <div
              className="flex items-end gap-2 rounded-2xl p-2 pl-4 border transition-all duration-300"
              style={{
                background: currentTheme
                  ? "rgba(0,0,0,0.35)"
                  : "rgba(255,255,255,0.04)",
                borderColor: currentTheme
                  ? `${currentTheme.inputBorderColor}60`
                  : "rgba(212,160,23,0.25)",
                boxShadow: input.trim()
                  ? `0 0 20px ${accentColor}20`
                  : "none",
              }}
            >
              <textarea
                ref={textareaRef}
                value={input}
                onChange={handleInput}
                onKeyDown={handleKeyDown}
                placeholder='Ask anything, or try "Change design to One Piece"...'
                className="flex-1 bg-transparent border-0 focus:ring-0 resize-none py-2.5 text-foreground placeholder:text-muted-foreground/50 max-h-[180px] min-h-[40px] overflow-y-auto text-sm md:text-base focus:outline-none leading-relaxed"
                rows={1}
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isGenerating}
                className="flex-none w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 disabled:opacity-40 mb-0.5 shrink-0"
                style={{
                  background: input.trim() && !isGenerating
                    ? accentColor
                    : "rgba(255,255,255,0.08)",
                  color: input.trim() && !isGenerating ? "#000" : "rgba(255,255,255,0.4)",
                }}
              >
                <Send size={16} className={input.trim() ? "translate-x-0.5 -translate-y-0.5" : ""} />
              </button>
            </div>
            <p className="text-center text-xs text-muted-foreground/40 mt-2">
              CostumAI can make mistakes. Ask it to change the design anytime.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
