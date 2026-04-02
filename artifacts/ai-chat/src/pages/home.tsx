import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, Bot, User, AlertCircle, Sparkles, Palette,
  RotateCcw, Plus, MessageSquare, Trash2, Share2,
  Menu, ArrowLeftRight, Settings, LogOut, Search,
  Image as ImageIcon, Wand2, MessageCircle, Shuffle
} from "lucide-react";
import { useSendMessage, useGenerateTheme, useSaveTheme } from "@workspace/api-client-react";
import type { ChatMessage } from "@workspace/api-client-react";
import { useTheme } from "@/contexts/ThemeContext";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useConversations } from "@/hooks/useConversations";
import { TypewriterText } from "@/components/TypewriterText";
import { toast as sonnerToast } from "sonner";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

const THEME_KEYWORDS = [
  "שנה עיצוב", "change design", "change theme", "design", "עיצוב",
  "theme", "style", "look like", "make it look", "transform to", "convert to",
];

const IMAGE_KEYWORDS = [
  "create image", "generate image", "make image", "draw me", "create a picture",
  "show me an image", "צור תמונה", "תצור תמונה", "תצייר", "צייר לי",
  "create a photo", "make a photo", "render",
];

const IMG_MARKER = "__IMG__";

function parseImageContent(content: string): { imageUrl: string; caption: string } | null {
  if (!content.startsWith(IMG_MARKER)) return null;
  const rest = content.slice(IMG_MARKER.length);
  const endMarker = rest.indexOf(IMG_MARKER);
  if (endMarker === -1) return null;
  const imageUrl = rest.slice(0, endMarker);
  const caption = rest.slice(endMarker + IMG_MARKER.length);
  return { imageUrl, caption };
}

function buildImageContent(imageUrl: string, caption: string) {
  return `${IMG_MARKER}${imageUrl}${IMG_MARKER}${caption}`;
}

async function generateImageUrl(prompt: string, baseUrl: string): Promise<string> {
  const res = await fetch(`${baseUrl}/api/image/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });
  if (!res.ok) throw new Error("Image generation failed");
  const data = await res.json();
  return data.imageUrl;
}

const QUICK_ACTIONS = [
  { icon: ImageIcon, label: "Create image", prefix: "Create an image of " },
  { icon: Wand2, label: "Change design", prefix: "Change the design to " },
  { icon: MessageCircle, label: "Ask anything", prefix: "" },
  { icon: Shuffle, label: "Surprise me!", prefix: "surprise_me" },
];

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [messageSide, setMessageSide] = useState<"left" | "right">("left");
  const [profileOpen, setProfileOpen] = useState(false);
  const [isWelcomeMode, setIsWelcomeMode] = useState(true);
  const [animatingIndex, setAnimatingIndex] = useState<number | null>(null);
  const [loadingImage, setLoadingImage] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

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
    setMessages([]);
    setActiveId(null);
    setInput("");
    setIsWelcomeMode(true);
    setAnimatingIndex(null);
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  }, [setActiveId]);

  const loadConversation = useCallback((id: string) => {
    const conv = conversations.find(c => c.id === id);
    if (conv) {
      setMessages(conv.messages);
      setActiveId(id);
      setIsWelcomeMode(conv.messages.length === 0);
      setAnimatingIndex(null);
    }
  }, [conversations, setActiveId]);

  const handleSend = useCallback(async (overrideInput?: string) => {
    const text = (overrideInput ?? input).trim();
    if (!text || sendMessageMutation.isPending) return;

    // Handle "surprise me" special case
    if (text === "surprise_me") {
      const surprises = [
        "Change the design to Star Wars galaxy far far away",
        "Make it look like underwater ocean world",
        "Transform to cyberpunk neon city night",
        "Change to ancient Egyptian pharaoh theme",
        "Make it look like the Matrix green code rain",
      ];
      const pick = surprises[Math.floor(Math.random() * surprises.length)];
      setInput(pick);
      if (textareaRef.current) textareaRef.current.focus();
      return;
    }

    const userMessage: ChatMessage = { role: "user", content: text };
    const newHistory = [...messages, userMessage];
    const textLower = text.toLowerCase();
    const isThemeRequest = THEME_KEYWORDS.some(kw => textLower.includes(kw));
    const isImageRequest = IMAGE_KEYWORDS.some(kw => textLower.includes(kw));

    setMessages(newHistory);
    setInput("");
    setIsWelcomeMode(false);
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    let currentConvId = activeId;
    if (!currentConvId) {
      const conv = createConversation(userMessage);
      currentConvId = conv.id;
    } else {
      updateConversation(currentConvId, newHistory);
    }

    // Image generation branch
    if (isImageRequest) {
      setLoadingImage(true);
      const loadingMsg: ChatMessage = { role: "assistant", content: "..." };
      const withLoading = [...newHistory, loadingMsg];
      setMessages(withLoading);

      try {
        const imageUrl = await generateImageUrl(text, BASE_URL);
        const imageMsg: ChatMessage = {
          role: "assistant",
          content: buildImageContent(imageUrl, `Here's your image: "${text.replace(/create image of|generate image of|draw me|create a picture of/gi, "").trim()}"`),
        };
        const finalMsgs = [...newHistory, imageMsg];
        setMessages(finalMsgs);
        setAnimatingIndex(null);
        if (currentConvId) updateConversation(currentConvId, finalMsgs);
      } catch {
        const errMsg: ChatMessage = {
          role: "assistant",
          content: "Sorry, I couldn't generate the image. Please try again.",
        };
        const finalMsgs = [...newHistory, errMsg];
        setMessages(finalMsgs);
        if (currentConvId) updateConversation(currentConvId, finalMsgs);
      } finally {
        setLoadingImage(false);
      }
      return;
    }

    // Regular chat
    sendMessageMutation.mutate(
      { data: { messages: newHistory, model: "llama-3.3-70b-versatile" } },
      {
        onSuccess: (response) => {
          const finalMessages = [...newHistory, response.message];
          setMessages(finalMessages);
          setAnimatingIndex(finalMessages.length - 1);
          if (currentConvId) updateConversation(currentConvId, finalMessages);
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to get a response." });
        }
      }
    );

    // Theme generation (parallel)
    if (isThemeRequest) {
      sonnerToast.loading("Generating your new design...", { id: "theme-gen" });
      generateThemeMutation.mutate(
        { data: { description: text } },
        {
          onSuccess: (theme) => {
            applyTheme(theme);
            saveThemeMutation.mutate({ data: theme });
            sonnerToast.success(`Theme applied: ${theme.name}`, { id: "theme-gen" });
          },
          onError: () => {
            sonnerToast.error("Theme generation failed.", { id: "theme-gen" });
          }
        }
      );
    }
  }, [
    input, messages, sendMessageMutation, generateThemeMutation, saveThemeMutation,
    activeId, createConversation, updateConversation, applyTheme, toast
  ]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  };

  const handleShare = () => {
    const text = messages
      .map(m => `${m.role === "user" ? "You" : "CostumAI"}: ${m.content}`)
      .join("\n\n");
    navigator.clipboard.writeText(text).then(() => sonnerToast.success("Copied to clipboard!"));
  };

  const handleQuickAction = (action: typeof QUICK_ACTIONS[0]) => {
    if (action.prefix === "surprise_me") {
      handleSend("surprise_me");
      return;
    }
    setInput(action.prefix);
    setTimeout(() => {
      textareaRef.current?.focus();
      if (textareaRef.current) {
        textareaRef.current.selectionStart = textareaRef.current.value.length;
        textareaRef.current.selectionEnd = textareaRef.current.value.length;
      }
    }, 50);
  };

  const isGenerating = sendMessageMutation.isPending || generateThemeMutation.isPending || loadingImage;
  const isFlipped = messageSide === "right";
  const accentColor = currentTheme?.primaryColor || "hsl(43, 80%, 46%)";

  function renderMessageContent(msg: ChatMessage, idx: number) {
    const parsed = parseImageContent(msg.content);

    if (parsed) {
      return (
        <div className="space-y-2 max-w-sm">
          <div className="relative rounded-xl overflow-hidden border border-white/10"
               style={{ background: "rgba(0,0,0,0.3)" }}>
            <img
              src={parsed.imageUrl}
              alt={parsed.caption}
              className="w-full object-cover rounded-xl"
              style={{ maxHeight: 300 }}
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          </div>
          {parsed.caption && (
            <p className="text-xs text-muted-foreground/70 px-1">{parsed.caption}</p>
          )}
        </div>
      );
    }

    // Typing dots (loading placeholder)
    if (msg.content === "...") {
      return (
        <div className="flex items-center gap-1.5 py-1">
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
      );
    }

    const isAnimating = idx === animatingIndex && msg.role === "assistant";

    return (
      <p className="whitespace-pre-wrap leading-relaxed">
        <TypewriterText
          text={msg.content}
          active={isAnimating}
          speed={32}
          onComplete={() => setAnimatingIndex(null)}
        />
        {isAnimating && (
          <motion.span
            animate={{ opacity: [1, 0] }}
            transition={{ duration: 0.5, repeat: Infinity }}
            className="inline-block w-0.5 h-4 ml-0.5 align-middle rounded"
            style={{ backgroundColor: accentColor }}
          />
        )}
      </p>
    );
  }

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden text-foreground relative transition-colors duration-700">

      {/* ── Sidebar ─────────────────────────────── */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.aside
            key="sidebar"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 260, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
            className="flex-none h-full flex flex-col overflow-hidden border-r border-white/8 relative z-10"
            style={{ background: "rgba(10,12,20,0.88)", backdropFilter: "blur(20px)" }}
          >
            <div className="flex flex-col h-full min-w-[260px]">

              {/* Sidebar header */}
              <div className="p-4 flex items-center gap-3 border-b border-white/8">
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="p-1.5 rounded-full hover:bg-white/10 transition-colors text-muted-foreground"
                >
                  <Menu size={17} />
                </button>
                <img src={`${BASE_URL}/logo.svg`} alt="CostumAI" className="w-6 h-6" />
                <span className="text-sm font-display font-semibold tracking-wide" style={{ color: accentColor }}>CostumAI</span>
                <Search size={15} className="ml-auto text-muted-foreground" />
              </div>

              {/* New Chat */}
              <div className="p-3">
                <button
                  onClick={startNewChat}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl transition-colors text-sm font-medium border border-white/8 hover:bg-white/8"
                  style={{ color: isWelcomeMode && !activeId ? accentColor : "inherit" }}
                >
                  <Plus size={16} className="flex-none" />
                  New chat
                </button>
              </div>

              {/* Conversations */}
              <div className="flex-1 overflow-y-auto px-2 py-1 space-y-0.5">
                {conversations.length === 0 ? (
                  <p className="text-xs text-muted-foreground/50 text-center py-10 px-4">
                    Conversations will appear here
                  </p>
                ) : (
                  conversations.map(conv => (
                    <div
                      key={conv.id}
                      className={`group flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-colors text-sm ${
                        conv.id === activeId
                          ? "bg-white/10 text-foreground"
                          : "text-muted-foreground hover:bg-white/6 hover:text-foreground"
                      }`}
                      onClick={() => loadConversation(conv.id)}
                    >
                      <MessageSquare size={13} className="flex-none shrink-0" />
                      <span className="truncate flex-1 text-xs">{conv.title}</span>
                      <button
                        onClick={e => { e.stopPropagation(); deleteConversation(conv.id); }}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded hover:text-destructive transition-all shrink-0"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Sidebar footer */}
              <div className="border-t border-white/8 p-3 space-y-0.5">
                <Link
                  href="/themes"
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/8 transition-colors text-sm text-muted-foreground hover:text-foreground"
                >
                  <Palette size={15} className="flex-none" />
                  My Themes
                </Link>

                {/* Profile */}
                <div className="relative">
                  <button
                    onClick={() => setProfileOpen(p => !p)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/8 transition-colors"
                  >
                    <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                         style={{ background: `${accentColor}20`, color: accentColor }}>
                      U
                    </div>
                    <span className="flex-1 text-left text-sm font-medium">Profile</span>
                  </button>

                  <AnimatePresence>
                    {profileOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 4, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.97 }}
                        transition={{ duration: 0.15 }}
                        className="absolute bottom-full left-0 right-0 mb-1 rounded-xl border border-white/10 overflow-hidden z-50"
                        style={{ background: "rgba(14,16,26,0.98)", backdropFilter: "blur(20px)" }}
                      >
                        <div className="p-3 border-b border-white/8 flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold shrink-0"
                               style={{ background: `${accentColor}20`, color: accentColor }}>U</div>
                          <div>
                            <p className="text-sm font-medium">CostumAI User</p>
                            <p className="text-xs text-muted-foreground">user@costumai.ai</p>
                          </div>
                        </div>
                        <button className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/6 transition-colors text-sm text-muted-foreground">
                          <Settings size={13} /> Settings
                        </button>
                        <button className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/6 transition-colors text-sm text-muted-foreground">
                          <LogOut size={13} /> Sign out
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

      {/* ── Main Area ───────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 relative">

        {/* Top header */}
        <header
          className="flex-none flex items-center justify-between px-4 h-13 border-b border-white/8 relative z-10"
          style={{ background: "rgba(10,12,20,0.6)", backdropFilter: "blur(16px)" }}
        >
          <div className="flex items-center gap-3">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-1.5 rounded-full hover:bg-white/10 transition-colors text-muted-foreground"
              >
                <Menu size={17} />
              </button>
            )}
            {!sidebarOpen && (
              <img src={`${BASE_URL}/logo.svg`} alt="" className="w-6 h-6" />
            )}
            <span className="text-sm font-medium font-display tracking-wide" style={{ color: accentColor }}>
              CostumAI
            </span>
            {currentTheme && (
              <div className="flex items-center gap-2 rounded-full px-3 py-1 border border-white/10 bg-black/20">
                <span className="text-xs font-medium max-w-[110px] truncate" style={{ color: accentColor }}>
                  {currentTheme.name}
                </span>
                <button onClick={resetTheme} className="text-muted-foreground hover:text-foreground transition-colors" title="Reset">
                  <RotateCcw size={11} />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {messages.length > 0 && (
              <button
                onClick={handleShare}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-white/10 hover:bg-white/8 transition-colors text-muted-foreground hover:text-foreground"
              >
                <Share2 size={12} />
                Share
              </button>
            )}
          </div>
        </header>

        {/* Content: welcome or chat */}
        <div className="flex-1 overflow-hidden flex flex-col relative">

          {/* WELCOME SCREEN */}
          <AnimatePresence>
            {isWelcomeMode && (
              <motion.div
                key="welcome"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="absolute inset-0 flex flex-col items-center justify-center px-6 z-10"
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.1 }}
                  className="flex flex-col items-center text-center max-w-lg w-full"
                >
                  <img src={`${BASE_URL}/logo.svg`} alt="CostumAI" className="w-16 h-16 mb-6" />
                  <h1 className="text-3xl md:text-4xl font-display font-light mb-2">
                    Hi! Welcome to <span style={{ color: accentColor }}>CostumAI</span>
                  </h1>
                  <p className="text-muted-foreground text-sm md:text-base mb-10">
                    Where should we start today?
                  </p>

                  {/* Input */}
                  <div className="w-full mb-5">
                    <div
                      className="flex items-end gap-2 rounded-2xl p-2 pl-4 border transition-all duration-300"
                      style={{
                        background: "rgba(255,255,255,0.04)",
                        borderColor: input.trim() ? `${accentColor}60` : "rgba(255,255,255,0.12)",
                        boxShadow: input.trim() ? `0 0 24px ${accentColor}18` : "none",
                      }}
                    >
                      <textarea
                        ref={textareaRef}
                        value={input}
                        onChange={handleInputChange}
                        onKeyDown={handleKeyDown}
                        placeholder='Ask anything, or try "Change design to One Piece"...'
                        className="flex-1 bg-transparent border-0 focus:ring-0 resize-none py-2.5 text-foreground placeholder:text-muted-foreground/50 max-h-[180px] min-h-[40px] overflow-y-auto text-sm focus:outline-none leading-relaxed"
                        rows={1}
                      />
                      <button
                        onClick={() => handleSend()}
                        disabled={!input.trim() || isGenerating}
                        className="flex-none w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 disabled:opacity-40 mb-0.5 shrink-0"
                        style={{
                          background: input.trim() ? accentColor : "rgba(255,255,255,0.08)",
                          color: input.trim() ? "#000" : "rgba(255,255,255,0.4)",
                        }}
                      >
                        <Send size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Quick actions */}
                  <div className="flex flex-wrap gap-2 justify-center">
                    {QUICK_ACTIONS.map(action => (
                      <button
                        key={action.label}
                        onClick={() => handleQuickAction(action)}
                        className="flex items-center gap-2 px-4 py-2 rounded-full text-sm border border-white/12 hover:bg-white/8 hover:border-white/20 transition-all text-muted-foreground hover:text-foreground"
                      >
                        <action.icon size={14} />
                        {action.label}
                      </button>
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* CHAT VIEW */}
          <div
            className={`flex-1 overflow-y-auto transition-opacity duration-300 ${isWelcomeMode ? "opacity-0 pointer-events-none" : "opacity-100"}`}
          >
            <div className="max-w-3xl mx-auto px-4 py-8 space-y-1 min-h-full">
              <AnimatePresence initial={false}>
                {messages.map((msg, i) => {
                  const parsed = parseImageContent(msg.content);
                  const isImgMsg = !!parsed;

                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, ease: "easeOut" }}
                      className={`flex items-start gap-3 py-2.5 ${isFlipped ? "flex-row-reverse" : "flex-row"}`}
                    >
                      {/* Avatar */}
                      <div
                        className="flex-none w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                        style={
                          msg.role === "user"
                            ? { background: `${accentColor}20`, color: accentColor, border: `1px solid ${accentColor}35` }
                            : { background: "rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.65)", border: "1px solid rgba(255,255,255,0.1)" }
                        }
                      >
                        {msg.role === "user"
                          ? <User size={14} />
                          : <img src={`${BASE_URL}/logo.svg`} alt="" className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
                        }
                      </div>

                      {/* Content */}
                      <div className={`flex flex-col gap-1 max-w-[85%] ${isFlipped ? "items-end" : "items-start"}`}>
                        <span className="text-xs text-muted-foreground/60 px-1 font-medium">
                          {msg.role === "user" ? "You" : "CostumAI"}
                        </span>
                        <div
                          className={`rounded-2xl px-4 py-3 text-sm md:text-[15px] ${isImgMsg ? "p-0 bg-transparent border-0" : ""}`}
                          style={isImgMsg ? {} : msg.role === "user"
                            ? {
                                background: currentTheme ? currentTheme.userMessageColor : "rgba(212,160,23,0.1)",
                                border: `1px solid ${accentColor}28`,
                              }
                            : {
                                background: currentTheme ? currentTheme.aiBubbleColor : "rgba(255,255,255,0.04)",
                                border: "1px solid rgba(255,255,255,0.06)",
                              }
                          }
                        >
                          {renderMessageContent(msg, i)}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {isGenerating && !loadingImage && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex items-start gap-3 py-2.5 ${isFlipped ? "flex-row-reverse" : "flex-row"}`}
                >
                  <div className="flex-none w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                       style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)" }}>
                    <img src={`${BASE_URL}/logo.svg`} alt="" style={{ width: 18, height: 18 }} />
                  </div>
                  <div className="flex items-center gap-1.5 px-4 py-3 rounded-2xl mt-5"
                       style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                    {[0, 0.18, 0.36].map((d, j) => (
                      <motion.div
                        key={j}
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1.3, repeat: Infinity, delay: d }}
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: accentColor }}
                      />
                    ))}
                  </div>
                </motion.div>
              )}

              {sendMessageMutation.isError && (
                <div className="flex items-center gap-2 text-destructive text-sm p-3 rounded-xl bg-destructive/10 border border-destructive/20">
                  <AlertCircle size={14} />
                  Connection error. Please try again.
                </div>
              )}

              <div ref={messagesEndRef} className="h-4" />
            </div>

            {/* Flip side button */}
            <button
              onClick={() => setMessageSide(s => s === "left" ? "right" : "left")}
              title="Switch message alignment"
              className="fixed bottom-28 right-4 z-20 w-9 h-9 rounded-full flex items-center justify-center border border-white/12 hover:bg-white/10 transition-all text-muted-foreground hover:text-foreground shadow-lg"
              style={{ background: "rgba(10,12,20,0.8)", backdropFilter: "blur(12px)" }}
            >
              <ArrowLeftRight size={14} />
            </button>
          </div>
        </div>

        {/* Input area (shown when NOT in welcome mode) */}
        <AnimatePresence>
          {!isWelcomeMode && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="flex-none px-4 pb-4 pt-3 relative z-10 border-t border-white/8"
              style={{ background: "rgba(10,12,20,0.65)", backdropFilter: "blur(16px)" }}
            >
              <div className="max-w-3xl mx-auto">
                <div
                  className="flex items-end gap-2 rounded-2xl p-2 pl-4 border transition-all duration-300"
                  style={{
                    background: currentTheme ? "rgba(0,0,0,0.35)" : "rgba(255,255,255,0.04)",
                    borderColor: input.trim()
                      ? `${accentColor}55`
                      : currentTheme ? `${currentTheme.inputBorderColor}40` : "rgba(212,160,23,0.2)",
                    boxShadow: input.trim() ? `0 0 20px ${accentColor}18` : "none",
                  }}
                >
                  <textarea
                    ref={textareaRef}
                    value={input}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    placeholder='Ask anything, or "Create image of..." or "Change design to..."'
                    className="flex-1 bg-transparent border-0 focus:ring-0 resize-none py-2.5 text-foreground placeholder:text-muted-foreground/45 max-h-[180px] min-h-[40px] overflow-y-auto text-sm md:text-base focus:outline-none leading-relaxed"
                    rows={1}
                  />
                  <button
                    onClick={() => handleSend()}
                    disabled={!input.trim() || isGenerating}
                    className="flex-none w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 disabled:opacity-40 mb-0.5 shrink-0"
                    style={{
                      background: input.trim() && !isGenerating ? accentColor : "rgba(255,255,255,0.08)",
                      color: input.trim() && !isGenerating ? "#000" : "rgba(255,255,255,0.35)",
                    }}
                  >
                    <Send size={16} className={input.trim() ? "translate-x-px" : ""} />
                  </button>
                </div>
                <p className="text-center text-xs text-muted-foreground/35 mt-2">
                  CostumAI can create images, change designs, and answer anything.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
