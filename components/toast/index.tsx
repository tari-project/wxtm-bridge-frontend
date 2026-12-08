'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, m, LazyMotion, domAnimation, type Variants } from 'motion/react'
import { clearToast, useBridgeStore } from '@/store/bridge'

// Mirrors Universe's warning toast (src/components/ToastStack) so the bridge's toasts look native.
export const TOAST_MS = 4_500
const CIRCLE_CIRCUMFERENCE = 75.398

const variants: Variants = {
  initial: { y: '100%', opacity: 0 },
  shown: { y: 0, opacity: 1, scale: 1, transition: { ease: 'anticipate', duration: 0.5 } },
  exit: { opacity: 0, transition: { ease: 'linear', duration: 0.2 } },
}

const ToastItem = ({ id, message }: { id: number; message: string }) => {
  const [hovered, setHovered] = useState(false)
  const circleRef = useRef<SVGCircleElement | null>(null)
  const elapsed = useRef(0)
  const startedAt = useRef(0)
  const hide = useCallback(() => clearToast(id), [id])

  // counts down while not hovered, pausing on hover like Universe's toasts
  useEffect(() => {
    const circle = circleRef.current
    if (hovered) {
      elapsed.current = Math.min(TOAST_MS, elapsed.current + (Date.now() - startedAt.current))
      if (circle) {
        circle.style.transition = 'none'
        circle.style.strokeDashoffset = `${CIRCLE_CIRCUMFERENCE * (1 - elapsed.current / TOAST_MS)}`
      }
      return
    }
    const remaining = Math.max(0, TOAST_MS - elapsed.current)
    startedAt.current = Date.now()
    if (circle) {
      circle.style.transition = 'none'
      circle.style.strokeDashoffset = `${CIRCLE_CIRCUMFERENCE * (1 - elapsed.current / TOAST_MS)}`
      void circle.getBoundingClientRect()
      circle.style.transition = `stroke-dashoffset ${remaining}ms linear`
      circle.style.strokeDashoffset = '0'
    }
    const timer = setTimeout(hide, remaining + 200)
    return () => clearTimeout(timer)
  }, [hovered, hide])

  return (
    <m.div
      role="status"
      variants={variants}
      initial="initial"
      animate="shown"
      exit="exit"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={(e) => e.target === e.currentTarget && hide()}
      className="pointer-events-auto absolute bottom-[33px] rounded-[100px] py-3 pl-[30px] pr-16 font-poppins text-white bg-[linear-gradient(45deg,#f97316_0%,#fb923c_100%)] shadow-[0_2px_4px_rgba(0,0,0,0.07),0_4px_8px_rgba(0,0,0,0.07),0_8px_16px_rgba(0,0,0,0.12),0_16px_32px_rgba(0,0,0,0.15)] will-change-[transform,opacity]"
    >
      <div className="flex flex-col gap-px">
        <div className="text-[14px] font-medium leading-[120%] whitespace-nowrap">{message}</div>
        <button
          type="button"
          aria-label="Close"
          onClick={hide}
          className="group absolute top-1/2 right-3 -translate-y-1/2 w-[30px] h-[30px] flex items-center justify-center rounded-full border-none bg-transparent p-0 cursor-pointer text-[18px] text-white/70 transition-all duration-200 hover:bg-white/20"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            className="absolute top-0 left-0 w-[30px] h-[30px] -rotate-90 -z-10 opacity-100 transition-all duration-200 group-hover:opacity-0"
          >
            <circle
              ref={circleRef}
              cx="14"
              cy="14"
              r="12"
              strokeDasharray={String(CIRCLE_CIRCUMFERENCE)}
              strokeDashoffset={CIRCLE_CIRCUMFERENCE}
              stroke="rgba(255, 255, 255, 0.3)"
              strokeWidth={2}
              fill="rgba(255, 255, 255, 0.15)"
            />
          </svg>
          <span className="transition-transform duration-200 group-hover:scale-125">×</span>
        </button>
      </div>
    </m.div>
  )
}

export const Toast = () => {
  const toast = useBridgeStore((s) => s.toast)
  return (
    <div className="fixed left-0 bottom-0 z-[999] w-full pointer-events-none">
      <div className="relative flex flex-col items-center justify-center w-full">
        <LazyMotion features={domAnimation}>
          <AnimatePresence>
            {toast && <ToastItem key={toast.id} id={toast.id} message={toast.message} />}
          </AnimatePresence>
        </LazyMotion>
      </div>
    </div>
  )
}
