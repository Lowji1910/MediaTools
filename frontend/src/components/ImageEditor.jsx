import { useState, useRef, useCallback, useEffect } from 'react'
import { FiEdit3, FiRotateCcw } from 'react-icons/fi'

export default function ImageEditor({
    image,
    onMaskCreate,
    mode = 'brush' // 'brush' or 'view'
}) {
    const canvasRef = useRef(null)
    const overlayRef = useRef(null)
    const [isDrawing, setIsDrawing] = useState(false)
    const [brushSize, setBrushSize] = useState(30)
    const [imageLoaded, setImageLoaded] = useState(false)
    const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 })

    // Load image and setup canvases
    useEffect(() => {
        if (!canvasRef.current || !overlayRef.current || !image) return

        const canvas = canvasRef.current
        const overlay = overlayRef.current
        const ctx = canvas.getContext('2d')
        const overlayCtx = overlay.getContext('2d')

        const img = new Image()
        img.crossOrigin = 'anonymous'

        img.onload = () => {
            // Calculate display size (max 800px width)
            const maxWidth = 800
            const scale = img.width > maxWidth ? maxWidth / img.width : 1
            const displayWidth = img.width * scale
            const displayHeight = img.height * scale

            // Set canvas sizes
            canvas.width = displayWidth
            canvas.height = displayHeight
            overlay.width = displayWidth
            overlay.height = displayHeight

            setCanvasSize({ width: displayWidth, height: displayHeight })

            // Draw image on main canvas
            ctx.drawImage(img, 0, 0, displayWidth, displayHeight)

            // Clear overlay
            overlayCtx.clearRect(0, 0, displayWidth, displayHeight)

            setImageLoaded(true)
        }

        img.onerror = () => {
            console.error('Failed to load image')
        }

        img.src = image
    }, [image])

    const getMousePos = useCallback((e) => {
        const canvas = overlayRef.current
        if (!canvas) return { x: 0, y: 0 }

        const rect = canvas.getBoundingClientRect()
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        }
    }, [])

    const getTouchPos = useCallback((e) => {
        const canvas = overlayRef.current
        if (!canvas) return { x: 0, y: 0 }

        const rect = canvas.getBoundingClientRect()
        const touch = e.touches[0]
        return {
            x: touch.clientX - rect.left,
            y: touch.clientY - rect.top
        }
    }, [])

    const startDrawing = useCallback((e) => {
        if (mode !== 'brush' || !imageLoaded) return
        e.preventDefault()
        setIsDrawing(true)

        const pos = e.type.includes('touch') ? getTouchPos(e) : getMousePos(e)
        const overlay = overlayRef.current
        const ctx = overlay.getContext('2d')

        ctx.beginPath()
        ctx.arc(pos.x, pos.y, brushSize / 2, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(255, 0, 0, 0.5)'
        ctx.fill()
    }, [mode, imageLoaded, brushSize, getMousePos, getTouchPos])

    const draw = useCallback((e) => {
        if (!isDrawing || mode !== 'brush' || !imageLoaded) return
        e.preventDefault()

        const pos = e.type.includes('touch') ? getTouchPos(e) : getMousePos(e)
        const overlay = overlayRef.current
        const ctx = overlay.getContext('2d')

        // Draw filled circle
        ctx.beginPath()
        ctx.arc(pos.x, pos.y, brushSize / 2, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(255, 0, 0, 0.5)'
        ctx.fill()
    }, [isDrawing, mode, imageLoaded, brushSize, getMousePos, getTouchPos])

    const stopDrawing = useCallback(() => {
        if (isDrawing) {
            setIsDrawing(false)
            // Generate mask when drawing stops
            generateMask()
        }
    }, [isDrawing])

    const generateMask = useCallback(() => {
        const overlay = overlayRef.current
        if (!overlay || !canvasSize.width) return

        // Create a new canvas for the mask
        const maskCanvas = document.createElement('canvas')
        maskCanvas.width = canvasSize.width
        maskCanvas.height = canvasSize.height
        const maskCtx = maskCanvas.getContext('2d')

        // Fill with black (areas to keep)
        maskCtx.fillStyle = 'black'
        maskCtx.fillRect(0, 0, maskCanvas.width, maskCanvas.height)

        // Get overlay data and convert red areas to white
        const overlayCtx = overlay.getContext('2d')
        const overlayData = overlayCtx.getImageData(0, 0, overlay.width, overlay.height)
        const maskData = maskCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height)

        for (let i = 0; i < overlayData.data.length; i += 4) {
            const r = overlayData.data[i]
            const a = overlayData.data[i + 3]

            // If pixel has red color and alpha, mark as white in mask
            if (r > 100 && a > 50) {
                maskData.data[i] = 255     // R
                maskData.data[i + 1] = 255 // G
                maskData.data[i + 2] = 255 // B
                maskData.data[i + 3] = 255 // A
            }
        }

        maskCtx.putImageData(maskData, 0, 0)

        // Convert to base64 and send to parent
        const base64 = maskCanvas.toDataURL('image/png').split(',')[1]
        if (onMaskCreate) {
            onMaskCreate(base64)
        }
    }, [canvasSize, onMaskCreate])

    const clearCanvas = useCallback(() => {
        const overlay = overlayRef.current
        if (!overlay) return

        const ctx = overlay.getContext('2d')
        ctx.clearRect(0, 0, overlay.width, overlay.height)

        if (onMaskCreate) {
            onMaskCreate(null)
        }
    }, [onMaskCreate])

    return (
        <div className="image-editor">
            {/* Toolbar */}
            {mode === 'brush' && (
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    marginBottom: '1rem',
                    padding: '0.75rem 1rem',
                    background: 'var(--glass-bg)',
                    borderRadius: '0.75rem',
                    flexWrap: 'wrap'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <FiEdit3 />
                        <span style={{ fontSize: '0.875rem' }}>Cọ vẽ:</span>
                        <input
                            type="range"
                            min="10"
                            max="100"
                            value={brushSize}
                            onChange={(e) => setBrushSize(parseInt(e.target.value))}
                            style={{ width: '100px' }}
                            className="slider"
                        />
                        <span style={{ fontSize: '0.875rem', width: '40px' }}>{brushSize}px</span>
                    </div>

                    <button
                        className="btn btn-secondary"
                        onClick={clearCanvas}
                        style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                    >
                        <FiRotateCcw style={{ marginRight: '0.25rem' }} /> Xóa vẽ
                    </button>
                </div>
            )}

            {/* Canvas Container */}
            <div style={{
                position: 'relative',
                borderRadius: '1rem',
                overflow: 'hidden',
                cursor: mode === 'brush' ? 'crosshair' : 'default',
                display: 'inline-block',
                maxWidth: '100%'
            }}>
                {/* Base image canvas */}
                <canvas
                    ref={canvasRef}
                    style={{
                        display: 'block',
                        maxWidth: '100%',
                        height: 'auto'
                    }}
                />

                {/* Drawing overlay canvas */}
                <canvas
                    ref={overlayRef}
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        maxWidth: '100%',
                        height: 'auto',
                        cursor: mode === 'brush' ? 'crosshair' : 'default'
                    }}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                />
            </div>

            {!imageLoaded && (
                <div style={{
                    textAlign: 'center',
                    padding: '2rem',
                    color: 'var(--text-secondary)'
                }}>
                    Đang tải ảnh...
                </div>
            )}
        </div>
    )
}
