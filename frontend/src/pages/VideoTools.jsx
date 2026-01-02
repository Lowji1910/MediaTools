import { useState, useCallback, useRef, useEffect } from 'react'
import { gsap } from 'gsap'
import {
    FiVideo,
    FiZap,
    FiUploadCloud,
    FiDownload,
    FiInfo,
    FiClock,
    FiFilm
} from 'react-icons/fi'
import axios from 'axios'

const API_URL = 'http://localhost:3001'

const FPS_OPTIONS = [
    { value: 2, label: '2x', description: '60→120 FPS', color: '#4ade80' },
    { value: 4, label: '4x', description: '60→240 FPS', color: '#fbbf24' },
    { value: 8, label: '8x', description: '60→480 FPS', color: '#f472b6' }
]

export default function VideoTools() {
    const [videoFile, setVideoFile] = useState(null)
    const [videoPreview, setVideoPreview] = useState(null)
    const [selectedMultiplier, setSelectedMultiplier] = useState(2)
    const [isProcessing, setIsProcessing] = useState(false)
    const [progress, setProgress] = useState(0)
    const [error, setError] = useState(null)
    const [success, setSuccess] = useState(null)

    const pageRef = useRef(null)
    const fileInputRef = useRef(null)

    useEffect(() => {
        gsap.fromTo(pageRef.current,
            { opacity: 0, y: 20 },
            { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }
        )
    }, [])

    const handleFileSelect = useCallback((e) => {
        const file = e.target.files?.[0]
        if (file) {
            // Validate file type
            if (!file.type.startsWith('video/')) {
                setError('Vui lòng chọn file video')
                return
            }

            // Check file size (max 50MB for FPS boost)
            if (file.size > 50 * 1024 * 1024) {
                setError('Video quá lớn (tối đa 50MB)')
                return
            }

            setVideoFile(file)
            setVideoPreview(URL.createObjectURL(file))
            setError(null)
            setSuccess(null)
        }
    }, [])

    const handleDrop = useCallback((e) => {
        e.preventDefault()
        const file = e.dataTransfer.files?.[0]
        if (file && file.type.startsWith('video/')) {
            if (file.size > 50 * 1024 * 1024) {
                setError('Video quá lớn (tối đa 50MB)')
                return
            }
            setVideoFile(file)
            setVideoPreview(URL.createObjectURL(file))
            setError(null)
            setSuccess(null)
        }
    }, [])

    const handleDragOver = useCallback((e) => {
        e.preventDefault()
    }, [])

    const processVideo = useCallback(async () => {
        if (!videoFile) return

        setIsProcessing(true)
        setProgress(0)
        setError(null)
        setSuccess(null)

        // Simulate progress based on multiplier (higher = slower)
        const progressSpeed = selectedMultiplier >= 8 ? 0.5 : selectedMultiplier >= 4 ? 1 : 2
        const progressInterval = setInterval(() => {
            setProgress(prev => Math.min(prev + progressSpeed, 95))
        }, 1000)

        try {
            const formData = new FormData()
            formData.append('file', videoFile)
            formData.append('multiplier', selectedMultiplier.toString())

            // Calculate timeout based on multiplier (30 mins for 8x, 20 mins for 4x, 15 mins for 2x)
            const timeoutMinutes = selectedMultiplier >= 8 ? 30 : selectedMultiplier >= 4 ? 20 : 15
            const timeout = timeoutMinutes * 60 * 1000

            const response = await axios.post(`${API_URL}/api/video/boost-fps`, formData, {
                responseType: 'blob',
                timeout: timeout,
                onUploadProgress: (event) => {
                    const uploadProgress = Math.round((event.loaded * 20) / event.total)
                    setProgress(uploadProgress)
                }
            })

            clearInterval(progressInterval)
            setProgress(100)

            // Create download link
            const blob = new Blob([response.data], { type: 'video/mp4' })
            const url = window.URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.download = `fps_boost_${selectedMultiplier}x_${Date.now()}.mp4`
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            window.URL.revokeObjectURL(url)

            setSuccess(`✅ Đã tăng FPS thành công lên ${selectedMultiplier}x!`)

            // Success animation
            gsap.fromTo('.success-message',
                { scale: 0.8, opacity: 0 },
                { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.5)' }
            )

        } catch (err) {
            clearInterval(progressInterval)
            console.error('FPS Boost error:', err)

            // Check if it's a timeout error
            if (err.code === 'ECONNABORTED') {
                setError(`⏱️ Yêu cầu quá lâu. Video 8x có thể mất 20-30 phút. Vui lòng kiểm tra backend console để xem tiến độ.`)
            } else if (err.response?.data instanceof Blob) {
                // Try to parse error from blob
                try {
                    const text = await err.response.data.text()
                    const errorData = JSON.parse(text)
                    setError(errorData.detail || errorData.error || 'Xử lý thất bại')
                } catch {
                    setError('Xử lý video thất bại')
                }
            } else {
                setError(err.response?.data?.detail || 'Xử lý video thất bại')
            }
        } finally {
            setIsProcessing(false)
        }
    }, [videoFile, selectedMultiplier])

    const handleReset = useCallback(() => {
        if (videoPreview) {
            URL.revokeObjectURL(videoPreview)
        }
        setVideoFile(null)
        setVideoPreview(null)
        setError(null)
        setSuccess(null)
        setProgress(0)
    }, [videoPreview])

    return (
        <div className="video-tools-page" ref={pageRef}>
            <h1 className="page-title">🎬 Tăng FPS Video (AI)</h1>
            <p className="page-subtitle">
                Sử dụng AI frame interpolation để tăng độ mượt video lên 2x, 4x, 8x
            </p>

            <div className="glass-card">
                {!videoFile ? (
                    // Upload zone
                    <div
                        className="dropzone"
                        onDrop={handleDrop}
                        onDragOver={handleDragOver}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="video/*"
                            onChange={handleFileSelect}
                            style={{ display: 'none' }}
                        />
                        <div className="dropzone-icon">
                            <FiUploadCloud />
                        </div>
                        <h3>Kéo thả video vào đây</h3>
                        <p>hoặc nhấn để chọn file</p>
                        <div className="dropzone-hint">
                            <span><FiVideo /> MP4, MOV, AVI</span>
                            <span><FiInfo /> Tối đa 50MB</span>
                        </div>
                    </div>
                ) : (
                    // Video editor
                    <div>
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '1.5rem'
                        }}>
                            <h3 style={{ margin: 0 }}>
                                <FiFilm style={{ marginRight: '0.5rem' }} />
                                {videoFile.name}
                            </h3>
                            <button
                                className="btn btn-secondary"
                                onClick={handleReset}
                            >
                                Đổi video
                            </button>
                        </div>

                        {/* Video Preview */}
                        <div style={{
                            borderRadius: '1rem',
                            overflow: 'hidden',
                            marginBottom: '1.5rem',
                            background: '#000'
                        }}>
                            <video
                                src={videoPreview}
                                controls
                                style={{
                                    width: '100%',
                                    maxHeight: '400px',
                                    display: 'block'
                                }}
                            />
                        </div>

                        {/* FPS Multiplier Selection */}
                        <div style={{ marginBottom: '1.5rem' }}>
                            <p style={{
                                marginBottom: '0.75rem',
                                color: 'var(--text-secondary)',
                                fontSize: '0.875rem'
                            }}>
                                <FiZap style={{ marginRight: '0.25rem' }} />
                                Chọn mức tăng FPS:
                            </p>
                            <div style={{
                                display: 'flex',
                                gap: '1rem',
                                flexWrap: 'wrap'
                            }}>
                                {FPS_OPTIONS.map(option => (
                                    <button
                                        key={option.value}
                                        onClick={() => setSelectedMultiplier(option.value)}
                                        disabled={isProcessing}
                                        style={{
                                            flex: '1 1 150px',
                                            padding: '1rem',
                                            borderRadius: '1rem',
                                            border: selectedMultiplier === option.value
                                                ? `2px solid ${option.color}`
                                                : '2px solid var(--glass-border)',
                                            background: selectedMultiplier === option.value
                                                ? `${option.color}22`
                                                : 'var(--glass-bg)',
                                            cursor: isProcessing ? 'not-allowed' : 'pointer',
                                            transition: 'all 0.2s ease',
                                            textAlign: 'center'
                                        }}
                                    >
                                        <div style={{
                                            fontSize: '1.5rem',
                                            fontWeight: 700,
                                            color: option.color,
                                            marginBottom: '0.25rem'
                                        }}>
                                            {option.label}
                                        </div>
                                        <div style={{
                                            fontSize: '0.75rem',
                                            color: 'var(--text-secondary)'
                                        }}>
                                            {option.description}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Warning for high multipliers */}
                        {selectedMultiplier >= 4 && (
                            <div style={{
                                padding: '0.75rem 1rem',
                                background: 'rgba(251, 191, 36, 0.1)',
                                border: '1px solid rgba(251, 191, 36, 0.3)',
                                borderRadius: '0.75rem',
                                marginBottom: '1rem',
                                fontSize: '0.875rem',
                                color: 'var(--warning)'
                            }}>
                                ⚠️ Mức {selectedMultiplier}x sẽ tốn nhiều thời gian xử lý hơn
                            </div>
                        )}

                        {/* Progress Bar */}
                        {isProcessing && (
                            <div style={{ marginBottom: '1rem' }}>
                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    marginBottom: '0.5rem',
                                    fontSize: '0.875rem'
                                }}>
                                    <span>Đang xử lý...</span>
                                    <span>{progress}%</span>
                                </div>
                                <div className="progress-bar">
                                    <div
                                        className="progress-bar-fill"
                                        style={{ width: `${progress}%` }}
                                    />
                                </div>
                                <p style={{
                                    marginTop: '0.5rem',
                                    fontSize: '0.75rem',
                                    color: 'var(--text-muted)',
                                    textAlign: 'center'
                                }}>
                                    <FiClock style={{ marginRight: '0.25rem' }} />
                                    Quá trình này có thể mất vài phút...
                                </p>
                            </div>
                        )}

                        {/* Process Button */}
                        <button
                            className="btn btn-primary"
                            onClick={processVideo}
                            disabled={isProcessing}
                            style={{ width: '100%', padding: '1rem' }}
                        >
                            {isProcessing ? (
                                <>
                                    <div className="spinner" style={{ width: 20, height: 20 }} />
                                    Đang xử lý... {progress}%
                                </>
                            ) : (
                                <>
                                    <FiZap /> Tăng FPS lên {selectedMultiplier}x
                                </>
                            )}
                        </button>

                        {/* Success Message */}
                        {success && (
                            <div
                                className="success-message"
                                style={{
                                    marginTop: '1rem',
                                    padding: '1rem',
                                    background: 'rgba(74, 222, 128, 0.1)',
                                    border: '1px solid rgba(74, 222, 128, 0.3)',
                                    borderRadius: '0.75rem',
                                    color: 'var(--success)',
                                    textAlign: 'center'
                                }}
                            >
                                {success}
                            </div>
                        )}

                        {/* Error Message */}
                        {error && (
                            <div style={{
                                marginTop: '1rem',
                                padding: '1rem',
                                background: 'rgba(248, 113, 113, 0.1)',
                                border: '1px solid rgba(248, 113, 113, 0.3)',
                                borderRadius: '0.75rem',
                                color: 'var(--error)',
                                textAlign: 'center'
                            }}>
                                {error}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* How it works */}
            <div className="glass-card" style={{ marginTop: '1.5rem' }}>
                <h3 style={{ marginBottom: '1rem' }}>💡 Cách hoạt động</h3>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '1rem'
                }}>
                    <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🎥</div>
                        <h4 style={{ marginBottom: '0.25rem' }}>1. Upload Video</h4>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            Tải lên video MP4, MOV, AVI
                        </p>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🤖</div>
                        <h4 style={{ marginBottom: '0.25rem' }}>2. AI Interpolation</h4>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            AI tạo thêm frame trung gian
                        </p>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>✨</div>
                        <h4 style={{ marginBottom: '0.25rem' }}>3. Video Mượt Hơn</h4>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            60fps → 120/240/480fps
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
