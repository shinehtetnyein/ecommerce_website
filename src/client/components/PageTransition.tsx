import React, { useMemo, useRef } from 'react';
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useReducedMotion,
} from 'motion/react';
import {
  UNSAFE_LocationContext,
  useLocation,
  useNavigationType,
} from 'react-router-dom';
import { getSlideFadeMotionProps } from './SmoothContent';

interface PageTransitionProps {
  transitionKey: string;
  onExitComplete?: () => void;
  slide?: boolean;
  children: React.ReactNode;
}

function TransitionFrame({
  slide,
  children,
}: {
  slide: boolean;
  children: React.ReactNode;
}) {
  const isPresent = useIsPresent();
  const shouldReduceMotion = useReducedMotion();
  const location = useLocation();
  const navigationType = useNavigationType();
  const frozenRef = useRef({ location, navigationType });

  if (isPresent) {
    frozenRef.current = { location, navigationType };
  }

  const active = isPresent ? { location, navigationType } : frozenRef.current;

  const frozenContext = useMemo(
    () => ({
      location: active.location,
      navigationType: active.navigationType,
    }),
    [active.location, active.navigationType]
  );

  const motionProps = getSlideFadeMotionProps(shouldReduceMotion, {
    slide,
    enterY: 10,
    exitY: -8,
    enterDuration: slide ? 0.28 : 0.24,
    exitDuration: slide ? 0.16 : 0.14,
  });

  return (
    <motion.div
      {...motionProps}
      style={isPresent ? undefined : { pointerEvents: 'none' }}
    >
      <UNSAFE_LocationContext.Provider value={frozenContext}>
        {children}
      </UNSAFE_LocationContext.Provider>
    </motion.div>
  );
}

export function PageTransition({
  transitionKey,
  onExitComplete,
  slide = true,
  children,
}: PageTransitionProps) {
  return (
    <AnimatePresence
      mode="wait"
      initial={false}
      onExitComplete={onExitComplete}
    >
      <TransitionFrame key={transitionKey} slide={slide}>
        {children}
      </TransitionFrame>
    </AnimatePresence>
  );
}
