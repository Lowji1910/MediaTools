import { useState, useRef, useCallback } from 'react'
import { FiMove } from 'react-icons/fi'

export default function CompareSlider({ before, after }) {
    const [sliderPosition, setSliderPosition] = useState(50)
    const [isDragging, setIsDragging] = useState(false)
    const containerRef = useRef(null)

    const handleMouseDown = useCallback(() => {
        setIsDragging(true)
    }, [])

    const handleMouseUp = useCallback(() => {
        setIsDragging(false)
    }, [])

    const handleMouseMove = useCallback((e) => {
        if (!isDragging || !containerRef.current) return

        const rect = containerRef.current.getBoundingClientRect()
        const x = e.clientX - rect.left
        const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100))
        setSliderPosition(percentage)
    }, [isDragging])

    const handleTouchMove = useCallback((e) => {
        if (!containerRef.current) return

        const touch = e.touches[0]
        const rect = containerRef.current.getBoundingClientRect()
        const x = touch.clientX - rect.left
        const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100))
        setSliderPosition(percentage)
    }, [])

    return (
        <div
            ref={containerRef}
            className="compare-slider"
            style={{
                position: 'relative',
                overflow: 'hidden',
                borderRadius: '1rem',
                cursor: 'ew-resize',
                userSelect: 'none'
            }}
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onMouseMove={handleMouseMove}
            onTouchMove={handleTouchMove}
        >
            {/* After Image (Background) */}
            <img
                src={after}
                alt="After"
                style={{
                    display: 'block',
                    width: '100%',
                    height: 'auto',
                    maxHeight: '500px',
                    objectFit: 'contain'
                }}
            />

            {/* Before Image (Clipped) */}
            <div
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    width: `${sliderPosition}%`,
                    overflow: 'hidden'
                }}
            >
                <img
                    src={before}
                    alt="Before"
                    style={{
                        display: 'block',
                        width: `${100 / (sliderPosition / 100)}%`,
                        height: '100%',
                        objectFit: 'contain',
                        maxWidth: 'none'
                    }}
                />
            </div>

            {/* Slider Handle */}
            <div
                style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${sliderPosition}%`,
                    transform: 'translateX(-50%)',
                    width: '4px',
                    background: 'white',
                    cursor: 'ew-resize',
                    zIndex: 10
                }}
            >
                {/* Handle Circle */}
                <div
                    style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        width: '44px',
                        height: '44px',
                        borderRadius: '50%',
                        background: 'white',
                        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#333'
                    }}
                >
                    <FiMove size={20} />
                </div>
            </div>

            {/* Labels */}
            <div
                className="compare-label before"
                style={{
                    position: 'absolute',
                    left: '1rem',
                    top: '1rem',
                    padding: '0.25rem 0.75rem',
                    background: 'rgba(0, 0, 0, 0.7)',
                    color: 'white',
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    borderRadius: '0.25rem'
                }}
            >
                Trước
            </div>
            <div
                className="compare-label after"
                style={{
                    position: 'absolute',
                    right: '1rem',
                    top: '1rem',
                    padding: '0.25rem 0.75rem',
                    background: 'rgba(0, 0, 0, 0.7)',
                    color: 'white',
                    fontSize: '0.75rem',
                    fontWeight: 500,
                    borderRadius: '0.25rem'
                }}
            >
                Sau
            </div>
        </div>
    )
}
