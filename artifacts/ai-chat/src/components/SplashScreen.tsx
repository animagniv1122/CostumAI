import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

export function SplashScreen() {
  const [show, setShow] = useState(() => {
    if (typeof window !== "undefined") {
      const seen = sessionStorage.getItem("costumai-splash-seen");
      return !seen;
    }
    return true;
  });

  useEffect(() => {
    if (show) {
      const timer = setTimeout(() => {
        setShow(false);
        sessionStorage.setItem("costumai-splash-seen", "true");
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [show]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="splash"
          initial={{ y: 0, opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }}
          transition={{ duration: 0.8, ease: [0.65, 0, 0.35, 1] }}
          className="fixed inset-0 z-50 bg-background flex flex-col items-center justify-center text-foreground overflow-hidden"
        >
          <div className="absolute inset-0 bg-mesh opacity-50" />
          <motion.div 
            initial={{ scale: 0.9, opacity: 0, filter: "blur(10px)" }}
            animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
            transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
            className="relative z-10 flex flex-col items-center"
          >
            <div className="flex items-center justify-center gap-5">
              <img src={`${BASE_URL}/logo.svg`} alt="CostumAI logo" className="w-14 h-14 md:w-18 md:h-18" />
              <h1 className="text-5xl md:text-7xl font-display font-light tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-primary/80 via-primary to-white">
                CostumAI
              </h1>
            </div>
            <motion.p 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1 }}
              className="mt-6 text-muted-foreground/80 tracking-[0.3em] uppercase text-sm md:text-base"
            >
              Your AI. Your Design.
            </motion.p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
