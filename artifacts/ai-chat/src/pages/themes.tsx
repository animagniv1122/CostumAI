import React from "react";
import { Link, useLocation } from "wouter";
import { Palette, Trash2, ArrowLeft } from "lucide-react";
import { useGetThemes, useDeleteTheme } from "@workspace/api-client-react";
import { useTheme } from "@/contexts/ThemeContext";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

export default function Themes() {
  const { data: themes = [], isLoading } = useGetThemes();
  const deleteThemeMutation = useDeleteTheme();
  const { applyTheme, currentTheme } = useTheme();
  const [, setLocation] = useLocation();

  const sortedThemes = [...themes].sort((a, b) => {
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });

  const handleApply = (theme: any) => {
    applyTheme(theme);
    toast.success(`Applied ${theme.name}`);
    setLocation("/");
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteThemeMutation.mutate({ id }, {
      onSuccess: () => {
        toast.success("Theme deleted");
      }
    });
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col relative overflow-hidden bg-mesh">
      <header className="flex-none p-6 flex items-center justify-between glass-panel border-x-0 border-t-0 sticky top-0 z-20">
        <div className="flex items-center gap-4">
          <Link href="/" className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-2xl font-display font-light flex items-center gap-2">
            <Palette className="w-6 h-6 text-primary" />
            My Themes
          </h1>
        </div>
      </header>

      <main className="flex-1 p-6 md:p-10 max-w-6xl mx-auto w-full z-10">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 rounded-2xl glass-panel animate-pulse" />
            ))}
          </div>
        ) : sortedThemes.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center h-[50vh] text-center space-y-4"
          >
            <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4">
              <Palette className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-display">No themes saved yet</h2>
            <p className="text-muted-foreground max-w-md">
              Ask CostumAI to "change the design" or "make it look like..." to generate your first custom theme!
            </p>
            <Link href="/" className="mt-8 px-6 py-3 rounded-full bg-primary text-primary-foreground font-medium hover:scale-105 transition-transform">
              Start Chatting
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {sortedThemes.map((theme) => {
                const isActive = currentTheme?.id === theme.id;
                return (
                  <motion.div
                    key={theme.id}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    whileHover={{ y: -5 }}
                    className={`rounded-2xl overflow-hidden glass-panel border transition-all duration-300 flex flex-col cursor-pointer ${
                      isActive ? 'border-primary shadow-[0_0_20px_rgba(212,160,23,0.3)]' : 'border-white/10 hover:border-white/30'
                    }`}
                    onClick={() => handleApply(theme)}
                  >
                    <div 
                      className="h-32 w-full relative flex items-center justify-center overflow-hidden"
                      style={{ 
                        background: theme.imageUrl
                          ? `linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.65)), url('${theme.imageUrl}') center/cover`
                          : theme.backgroundCSS, 
                        color: theme.textColor,
                        fontFamily: theme.fontFamily || 'inherit'
                      }}
                    >
                      <div className="absolute inset-0 bg-black/10" />
                      <h3 className="text-xl font-bold relative z-10 text-center px-4 mix-blend-difference">{theme.name}</h3>
                      {theme.decorations && theme.decorations.length > 0 && (
                        <div className="absolute inset-0 pointer-events-none opacity-50 flex items-center justify-around">
                          {theme.decorations.slice(0, 3).map((dec, i) => (
                            <span key={i} className="text-3xl">{dec}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    
                    <div className="p-5 flex-1 flex flex-col">
                      <p className="text-sm text-muted-foreground flex-1 line-clamp-2 mb-4">
                        {theme.description || 'Custom generated theme.'}
                      </p>
                      
                      <div className="flex items-center gap-2 mb-6">
                        <div className="w-6 h-6 rounded-full border border-white/20" style={{ background: theme.primaryColor }} title="Primary" />
                        <div className="w-6 h-6 rounded-full border border-white/20" style={{ background: theme.userMessageColor }} title="User Msg" />
                        <div className="w-6 h-6 rounded-full border border-white/20" style={{ background: theme.aiBubbleColor }} title="AI Msg" />
                      </div>

                      <div className="flex items-center justify-between mt-auto">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleApply(theme);
                          }}
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                            isActive 
                              ? 'bg-primary text-primary-foreground' 
                              : 'bg-white/5 hover:bg-white/10'
                          }`}
                        >
                          {isActive ? 'Active' : 'Apply Theme'}
                        </button>
                        
                        <button
                          onClick={(e) => handleDelete(theme.id, e)}
                          className="p-2 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          title="Delete Theme"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        )}
      </main>
    </div>
  );
}
