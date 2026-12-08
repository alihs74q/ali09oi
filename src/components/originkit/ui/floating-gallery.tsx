"use client"

import * as React from "react"
import { useRef, useEffect, useState, useCallback } from "react"

export interface GalleryImage {
    src?: string
}

export interface FloatingGalleryProps {
    images?: GalleryImage[]
    background?: string
    cardWidth?: number
    cardHeight?: number
    rounded?: number
    speed?: number
    reach?: number
    zoomScale?: number
    style?: React.CSSProperties
}

interface CardState {
    id: number
    col: number
    baseX: number
    baseY: number
    y: number
    w: number
    h: number
    speedMult: number
    baseTiltZ: number
    baseTiltX: number
    baseTiltY: number
    depthZ: number
    // Physics & positioning
    dx: number
    dy: number
    rotX: number
    rotY: number
    rotZ: number
    // Center-travel interpolation (0 = drift lane, 1 = centered & enlarged)
    zProgress: number
    targetZProgress: number
}

export default function FloatingGallery({
    images = [],
    background = "transparent",
    cardWidth = 240,
    cardHeight = 320,
    rounded = 20,
    speed = 32,
    reach = 220,
    zoomScale = 1.45,
    style,
}: FloatingGalleryProps) {
    const rootRef = useRef<HTMLDivElement>(null)
    const cardsRef = useRef<CardState[]>([])
    const nodesRef = useRef<Array<HTMLDivElement | null>>([])
    const sizeRef = useRef({ w: 0, h: 0 })
    const pointerRef = useRef({ x: 0, y: 0, active: false })
    
    const [activeZoomedIdx, setActiveZoomedIdx] = useState<number | null>(null)
    const zoomedRef = useRef<number | null>(null)
    zoomedRef.current = activeZoomedIdx

    // Responsive card dimensions matching real container width
    const [cardDims, setCardDims] = useState({ w: cardWidth, h: cardHeight })

    const cfgRef = useRef({ speed, reach, zoomScale })
    cfgRef.current = { speed, reach, zoomScale }

    const items = images.length > 0 ? images : []

    // Seed non-overlapping cards cleanly across columns
    const seed = useCallback(() => {
        const { w: W, h: H } = sizeRef.current
        if (!W || !H || items.length === 0) return

        const isMobile = W < 640
        const effectiveCardWidth = isMobile ? Math.floor(Math.min(cardWidth, W * 0.42)) : cardWidth
        const effectiveCardHeight = isMobile ? Math.floor(effectiveCardWidth * 1.35) : cardHeight
        setCardDims({ w: effectiveCardWidth, h: effectiveCardHeight })

        const numCols = W < 640 ? 2 : W < 1024 ? 3 : Math.min(5, Math.max(3, Math.floor(W / (effectiveCardWidth + 30))))
        const colWidth = W / numCols
        const colCounters = new Array(numCols).fill(0)

        cardsRef.current = items.map((_item, i) => {
            const col = i % numCols
            const rowInCol = colCounters[col]++

            // Stagger initial Y per column so columns aren't aligned in a boring grid
            const staggerOffset = (col * 0.38) * (effectiveCardHeight + 50)
            const initialY = rowInCol * (effectiveCardHeight + 65) + staggerOffset

            // Center card within its column lane
            const x = col * colWidth + (colWidth - effectiveCardWidth) / 2
            
            // Subtle 3D tilt variance per card
            const tiltVariance = (i % 3 === 0 ? 1 : i % 3 === 1 ? -1 : 0.5) * 3
            const depthZ = (i % 3) * 10

            const prev = cardsRef.current[i]

            return {
                id: i,
                col,
                baseX: x,
                baseY: initialY,
                y: prev ? prev.y : initialY,
                w: effectiveCardWidth,
                h: effectiveCardHeight,
                speedMult: 0.92 + (i % 4) * 0.06,
                baseTiltZ: tiltVariance,
                baseTiltX: (i % 2 === 0 ? 1.5 : -1.5),
                baseTiltY: (i % 2 === 0 ? -1.5 : 1.5),
                depthZ,
                dx: prev ? prev.dx : 0,
                dy: prev ? prev.dy : 0,
                rotX: 0,
                rotY: 0,
                rotZ: tiltVariance,
                zProgress: prev ? prev.zProgress : 0,
                targetZProgress: prev ? prev.targetZProgress : 0,
            }
        })
    }, [items, cardWidth, cardHeight])

    useEffect(() => {
        const root = rootRef.current
        if (!root) return
        const measure = () => {
            sizeRef.current = { w: root.offsetWidth, h: root.offsetHeight }
            seed()
        }
        measure()
        const ro = new ResizeObserver(measure)
        ro.observe(root)
        return () => ro.disconnect()
    }, [seed])

    // Physics Animation Frame Loop with Viewport Visibility Observer (Saves Battery on Mobile)
    useEffect(() => {
        let rafId = 0
        let lastTime = performance.now()
        let isVisible = false
        let isRunning = false

        const tick = (now: number) => {
            if (!isVisible || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) {
                isRunning = false
                lastTime = now
                return
            }

            rafId = requestAnimationFrame(tick)

            const dt = Math.min(0.04, (now - lastTime) / 1000)
            lastTime = now

            const { w: W, h: H } = sizeRef.current
            if (!W || !H || cardsRef.current.length === 0) return

            const cfg = cfgRef.current
            const baseDrift = (cfg.speed / 50) * 32
            const p = pointerRef.current
            const repulsionR = Math.max(80, cfg.reach)
            const currentZoomed = zoomedRef.current

            const numCols = W < 640 ? 2 : W < 1024 ? 3 : 5
            const itemsPerCol = Math.ceil(items.length / numCols)
            const totalLaneHeight = Math.max(H + 150, itemsPerCol * (cardHeight + 60) + 80)

            const lerpFactor = 1 - Math.exp(-6 * dt)
            const rotLerpFactor = 1 - Math.exp(-8 * dt)
            const zoomLerpFactor = 1 - Math.exp(-7 * dt)

            for (let i = 0; i < cardsRef.current.length; i++) {
                const card = cardsRef.current[i]
                const node = nodesRef.current[i]
                if (!node) continue

                const isThisZoomed = currentZoomed === i
                card.targetZProgress = isThisZoomed ? 1 : 0
                card.zProgress += (card.targetZProgress - card.zProgress) * zoomLerpFactor

                // 1. Continuous drift when not centered
                if (!isThisZoomed) {
                    card.y += baseDrift * card.speedMult * dt
                }

                // Seamless vertical loop
                if (card.y > H + 40) {
                    card.y -= totalLaneHeight
                } else if (card.y < -totalLaneHeight + H) {
                    card.y += totalLaneHeight
                }

                // 2. Cursor repulsion & 3D tilt tracking (only if not zoomed)
                let targetDx = 0
                let targetDy = 0
                let targetRotX = card.baseTiltX
                let targetRotY = card.baseTiltY

                const cardCenterX = card.baseX + card.w / 2 + card.dx
                const cardCenterY = card.y + card.h / 2 + card.dy

                if (p.active && card.zProgress < 0.1) {
                    const vx = cardCenterX - p.x
                    const vy = cardCenterY - p.y
                    const dist = Math.hypot(vx, vy)

                    if (dist < repulsionR) {
                        const force = Math.pow(1 - dist / repulsionR, 2)
                        const angle = Math.atan2(vy, vx)
                        const pushDistance = 35 * force
                        
                        targetDx = Math.cos(angle) * pushDistance
                        targetDy = Math.sin(angle) * pushDistance

                        targetRotX = card.baseTiltX - (vy / repulsionR) * 10
                        targetRotY = card.baseTiltY + (vx / repulsionR) * 10
                    }
                }

                // Settle physics
                card.dx += (targetDx - card.dx) * lerpFactor
                card.dy += (targetDy - card.dy) * lerpFactor
                card.rotX += (targetRotX - card.rotX) * rotLerpFactor
                card.rotY += (targetRotY - card.rotY) * rotLerpFactor

                // 3. Smooth travel to the center and gentle scale-up
                const normalX = card.baseX + card.dx
                const normalY = card.y + card.dy
                const normalScale = 1

                const centerX = (W - card.w) / 2
                const centerY = (H - card.h) / 2
                
                // Safe scale calculation that guarantees the zoomed card never overflows on phone screens
                const maxFitWidth = W < 640 ? W * 0.82 : Math.min(W * 0.85, 480)
                const maxFitHeight = H < 640 ? H * 0.74 : Math.min(H * 0.80, 560)
                const maxScaleX = maxFitWidth / card.w
                const maxScaleY = maxFitHeight / card.h
                const maxFitScale = Math.min(cfg.zoomScale, maxScaleX, maxScaleY)

                const z = card.zProgress
                const currentX = normalX + (centerX - normalX) * z
                const currentY = normalY + (centerY - normalY) * z
                const currentScale = normalScale + (maxFitScale - normalScale) * z
                
                // Ease rotation to 0 when centered
                const currentRotX = card.rotX * (1 - z)
                const currentRotY = card.rotY * (1 - z)
                const currentRotZ = card.rotZ * (1 - z)
                const currentDepthZ = card.depthZ + z * 80

                // Direct GPU 3D transform
                node.style.transform = `translate3d(${currentX}px, ${currentY}px, ${currentDepthZ}px) scale(${currentScale}) rotateX(${currentRotX}deg) rotateY(${currentRotY}deg) rotateZ(${currentRotZ}deg)`
                node.style.zIndex = z > 0.01 ? "50" : "1"
            }
        }

        const startLoop = () => {
            if (isRunning || !isVisible || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) return
            isRunning = true
            lastTime = performance.now()
            rafId = requestAnimationFrame(tick)
        }

        const root = rootRef.current
        const observer = new IntersectionObserver(
            ([entry]) => {
                isVisible = entry.isIntersecting
                if (isVisible) {
                    startLoop()
                }
            },
            { threshold: 0.05, rootMargin: '100px 0px' }
        )
        if (root) observer.observe(root)

        const handleVisibility = () => {
            if (document.visibilityState === 'visible' && isVisible) {
                startLoop()
            }
        }
        document.addEventListener('visibilitychange', handleVisibility)

        return () => {
            cancelAnimationFrame(rafId)
            observer.disconnect()
            document.removeEventListener('visibilitychange', handleVisibility)
        }
    }, [items.length, cardHeight])

    const handlePointerMove = (e: React.PointerEvent) => {
        // Ignore touch on mobile so native vertical page scrolling is 100% fluid with zero lag
        if (e.pointerType === 'touch') return
        const root = rootRef.current
        if (!root) return
        const rect = root.getBoundingClientRect()
        pointerRef.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            active: true,
        }
    }

    const handlePointerLeave = () => {
        pointerRef.current.active = false
    }

    const handleCardClick = (i: number, e: React.MouseEvent) => {
        e.stopPropagation()
        setActiveZoomedIdx((prev) => (prev === i ? null : i))
    }

    const handleContainerClick = () => {
        if (activeZoomedIdx !== null) {
            setActiveZoomedIdx(null)
        }
    }

    return (
        <div
            ref={rootRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            onPointerUp={handlePointerLeave}
            onPointerCancel={handlePointerLeave}
            onClick={handleContainerClick}
            className="w-full h-full relative overflow-hidden select-none cursor-default touch-pan-y"
            style={{
                background,
                perspective: 1200,
                perspectiveOrigin: "50% 50%",
                transformStyle: "preserve-3d",
                touchAction: "pan-y",
                ...style,
            }}
        >
            {/* Top & Bottom Soft Fade Gradients */}
            <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-[#0A1007] to-transparent z-20 pointer-events-none" />
            <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[#0A1007] to-transparent z-20 pointer-events-none" />

            {/* Floating 3D Cards */}
            {items.map((item, i) => {
                const isZoomed = activeZoomedIdx === i

                return (
                    <div
                        key={i}
                        ref={(n) => {
                            nodesRef.current[i] = n
                        }}
                        onClick={(e) => handleCardClick(i, e)}
                        role="button"
                        aria-label={`Venue Photo ${i + 1}`}
                        className="absolute top-0 left-0 cursor-pointer will-change-transform outline-none focus:outline-none select-none touch-manipulation"
                        style={{
                            width: cardDims.w,
                            height: cardDims.h,
                            borderRadius: rounded,
                            transformStyle: "preserve-3d",
                        }}
                    >
                        {/* Pure Clean Glass Card Frame */}
                        <div 
                            className={`w-full h-full relative overflow-hidden transition-shadow duration-300 ${
                                isZoomed
                                    ? 'shadow-[0_30px_70px_rgba(0,0,0,0.95),0_0_35px_rgba(212,175,55,0.5)] border-2 border-[#D4AF37]' 
                                    : 'shadow-[0_16px_36px_rgba(0,0,0,0.65)] hover:shadow-[0_20px_45px_rgba(0,0,0,0.8)] border border-white/20 hover:border-white/40'
                            }`}
                            style={{
                                borderRadius: rounded,
                                background: '#121A0F',
                            }}
                        >
                            {/* Lightweight loading placeholder to eliminate layout shifts */}
                            <div className="absolute inset-0 bg-[#162213] pointer-events-none" />

                            {/* Crisp Venue Photograph with Below-the-Fold Lazy Loading */}
                            {item.src && (
                                <img
                                    src={item.src}
                                    alt="Oliva Venue"
                                    draggable={false}
                                    loading={i === 0 ? "eager" : "lazy"}
                                    decoding="async"
                                    width={cardDims.w}
                                    height={cardDims.h}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover object-center pointer-events-none select-none relative z-10"
                                />
                            )}

                            {/* Clean Close Button when Zoomed */}
                            {isZoomed && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        setActiveZoomedIdx(null)
                                    }}
                                    aria-label="Close zoomed view"
                                    className="absolute top-2.5 right-2.5 z-30 w-7 h-7 rounded-full bg-black/75 hover:bg-black text-white flex items-center justify-center backdrop-blur-sm border border-white/30 transition-transform active:scale-90 cursor-pointer"
                                >
                                    <span className="text-xs font-bold leading-none">✕</span>
                                </button>
                            )}
                        </div>
                    </div>
                )
            })}

            {/* Tap to close pill indicator */}
            {activeZoomedIdx !== null && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-40 bg-black/80 backdrop-blur-md text-[#D4AF37] text-[11px] font-geo font-bold uppercase tracking-wider px-4 py-1.5 rounded-full border border-[#D4AF37]/40 shadow-lg pointer-events-none select-none animate-fade-in">
                    Tap to Close
                </div>
            )}
        </div>
    )
}

FloatingGallery.displayName = "FloatingGallery"

