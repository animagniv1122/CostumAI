import { useState, useEffect, useRef } from "react";

interface TypewriterTextProps {
  text: string;
  active?: boolean;
  speed?: number;
  onComplete?: () => void;
}

export function TypewriterText({ text, active = false, speed = 28, onComplete }: TypewriterTextProps) {
  const [displayed, setDisplayed] = useState(() => (active ? "" : text));
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countRef = useRef(0);
  const completedRef = useRef(!active);

  useEffect(() => {
    if (!active) {
      setDisplayed(text);
      completedRef.current = true;
      return;
    }

    setDisplayed("");
    countRef.current = 0;
    completedRef.current = false;

    // Use a slightly variable speed for a natural feel
    const tick = () => {
      countRef.current += 1;
      setDisplayed(text.slice(0, countRef.current));
      if (countRef.current >= text.length) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        completedRef.current = true;
        onComplete?.();
      }
    };

    intervalRef.current = setInterval(tick, Math.round(1000 / speed));

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, active]);

  return <>{displayed}</>;
}
