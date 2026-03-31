import { MotionStyle } from 'framer-motion';

declare module 'framer-motion' {
  interface MotionStyle {
    // Mobile optimization properties
    touchAction?: string;
    overscrollBehavior?: string;
    overscrollBehaviorX?: string;
    overscrollBehaviorY?: string;
    WebkitOverflowScrolling?: string;
    willChange?: string;
    
    // Common CSS properties that might be missing
    userSelect?: string;
    backfaceVisibility?: string;
    contain?: string;
    contentVisibility?: string;
    scrollBehavior?: string;
    scrollSnapType?: string;
    scrollSnapAlign?: string;
    scrollMargin?: string;
    scrollPadding?: string;
  }
}