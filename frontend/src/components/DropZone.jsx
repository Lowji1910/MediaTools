import { useState, useCallback, useRef, useEffect } from 'react'
import { gsap } from 'gsap'
import {
    FiUploadCloud,
    FiImage,
    FiLink,
    FiClipboard,
    FiFile
} from 'react-icons/fi'

export default function DropZone({ onFileSelect, onUrlLoad }) {
    const [isDragOver, setIsDragOver] = useState(false)
    const [url, setUrl] = useState('')
    const dropRef = useRef(null)
    const fileInputRef = useRef(null)

    useEffect(() => {
        // Handle paste from clipboard
        const handlePaste = (e) => {
            const items = e.clipboardData?.items
            if (!items) return

            for (const item of items) {
                if (item.type.startsWith('image/')) {
                    const file = item.getAsFile()
                    if (file) {
                        onFileSelect(file)

                        // Animate success
                        gsap.fromTo(dropRef.current,
                            { scale: 0.98, borderColor: 'var(--accent-green)' },
                            { scale: 1, borderColor: 'var(--glass-border)', duration: 0.3 }
                        )
                    }
                    break
                }
            }
        }

        document.addEventListener('paste', handlePaste)
        return () => document.removeEventListener('paste', handlePaste)
    }, [onFileSelect])

    const handleDragOver = useCallback((e) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragOver(true)
    }, [])

    const handleDragLeave = useCallback((e) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragOver(false)
    }, [])

    const handleDrop = useCallback((e) => {
        e.preventDefault()
        e.stopPropagation()
        setIsDragOver(false)

        const files = e.dataTransfer.files
        if (files.length > 0) {
            const file = files[0]
            if (file.type.startsWith('image/')) {
                onFileSelect(file)

                // Animate success
                gsap.fromTo(dropRef.current,
                    { scale: 0.95 },
                    { scale: 1, duration: 0.3, ease: 'back.out(1.5)' }
                )
            }
        }
    }, [onFileSelect])

    const handleFileInput = useCallback((e) => {
        const file = e.target.files?.[0]
        if (file) {
            onFileSelect(file)
        }
    }, [onFileSelect])

    const handleUrlSubmit = useCallback(() => {
        if (url.trim()) {
            onUrlLoad(url.trim())
            setUrl('')
        }
    }, [url, onUrlLoad])

    const handleClick = () => {
        fileInputRef.current?.click()
    }

    return (
        <div className="dropzone-wrapper">
            <div
                ref={dropRef}
                className={`dropzone ${isDragOver ? 'drag-over' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={handleClick}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileInput}
                    style={{ display: 'none' }}
                />

                <div className="dropzone-icon">
                    <FiUploadCloud />
                </div>

                <h3>Kéo thả ảnh vào đây</h3>
                <p>hoặc nhấn để chọn file</p>

                <div className="dropzone-hint">
                    <span>
                        <FiFile /> Kéo thả
                    </span>
                    <span>
                        <FiClipboard /> Ctrl+V
                    </span>
                    <span>
                        <FiImage /> PNG, JPG, WEBP
                    </span>
                </div>
            </div>

            {/* URL Input */}
            <div className="url-input-container">
                <div style={{ position: 'relative', flex: 1 }}>
                    <FiLink style={{
                        position: 'absolute',
                        left: '1rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--text-muted)'
                    }} />
                    <input
                        type="url"
                        className="url-input"
                        style={{ paddingLeft: '2.5rem' }}
                        placeholder="Hoặc dán URL ảnh vào đây..."
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleUrlSubmit()}
                    />
                </div>
                <button
                    className="btn btn-primary"
                    onClick={handleUrlSubmit}
                    disabled={!url.trim()}
                >
                    Tải ảnh
                </button>
            </div>
        </div>
    )
}
