import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

const EASE_ENTER: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EASE_EXIT: [number, number, number, number] = [0.4, 0, 1, 1];

export function getSlideFadeMotionProps(
  shouldReduceMotion: boolean | null,
  options: {
    slide?: boolean;
    enterY?: number;
    exitY?: number;
    enterDuration?: number;
    exitDuration?: number;
  } = {}
) {
  const {
    slide = true,
    enterY = 8,
    exitY = -6,
    enterDuration = 0.26,
    exitDuration = 0.14,
  } = options;

  const useSlide = slide && !shouldReduceMotion;

  return {
    initial: useSlide ? { opacity: 0, y: enterY } : { opacity: 0 },
    animate: useSlide
      ? {
          opacity: 1,
          y: 0,
          transition: { duration: enterDuration, ease: EASE_ENTER },
        }
      : {
          opacity: 1,
          transition: {
            duration: shouldReduceMotion ? 0.12 : enterDuration,
            ease: EASE_ENTER,
          },
        },
    exit: useSlide
      ? {
          opacity: 0,
          y: exitY,
          transition: { duration: exitDuration, ease: EASE_EXIT },
        }
      : {
          opacity: 0,
          transition: {
            duration: shouldReduceMotion ? 0.08 : exitDuration,
            ease: EASE_EXIT,
          },
        },
  };
}

interface SmoothContentProps {
  transitionKey: string;
  busy?: boolean;
  children: React.ReactNode;
}

export function SmoothContent({
  transitionKey,
  busy = false,
  children,
}: SmoothContentProps) {
  const shouldReduceMotion = useReducedMotion();
  const motionProps = getSlideFadeMotionProps(shouldReduceMotion);

  return (
    <div
      aria-busy={busy || undefined}
      className={`transition-opacity duration-150 ${busy ? 'opacity-60' : 'opacity-100'}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={transitionKey} {...motionProps}>
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
