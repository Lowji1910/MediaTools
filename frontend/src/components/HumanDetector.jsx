import { useState, useCallback, useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { FiUser, FiTrash2, FiCheck, FiX, FiRefreshCw } from 'react-icons/fi'

export default function HumanDetector({
    originalImage,
    onProcessComplete,
    apiUrl = 'http://localhost:3001'
}) {
    const [isDetecting, setIsDetecting] = useState(false)
    const [isRemoving, setIsRemoving] = useState(false)
    const [detections, setDetections] = useState([])
    const [annotatedImage, setAnnotatedImage] = useState(null)
    const [selectedPersons, setSelectedPersons] = useState(new Set())
    const [error, setError] = useState(null)
    const thumbnailsRef = useRef([])

    // Detect humans when component mounts or image changes
    const detectHumans = useCallback(async () => {
        if (!originalImage) return

        setIsDetecting(true)
        setError(null)
        setDetections([])
        setAnnotatedImage(null)
        setSelectedPersons(new Set())

        try {
            // Convert base64 to blob
            const base64Data = originalImage.split(',')[1]
            const byteCharacters = atob(base64Data)
            const byteNumbers = new Array(byteCharacters.length)
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i)
            }
            const blob = new Blob([new Uint8Array(byteNumbers)], { type: 'image/png' })

            const formData = new FormData()
            formData.append('file', blob, 'image.png')

            const response = await fetch(`${apiUrl}/api/detect-human`, {
                method: 'POST',
                body: formData
            })

            const data = await response.json()

            if (data.success) {
                setDetections(data.detections || [])
                setAnnotatedImage(`data:image/png;base64,${data.image}`)

                // Animate thumbnails
                setTimeout(() => {
                    gsap.fromTo(thumbnailsRef.current,
                        { scale: 0, opacity: 0 },
                        { scale: 1, opacity: 1, duration: 0.3, stagger: 0.1, ease: 'back.out(2)' }
                    )
                }, 100)
            } else {
                setError(data.error || 'Không thể nhận diện')
            }
        } catch (err) {
            setError('Lỗi kết nối server')
            console.error('Detection error:', err)
        } finally {
            setIsDetecting(false)
        }
    }, [originalImage, apiUrl])

    // Auto-detect on mount
    useEffect(() => {
        if (originalImage) {
            detectHumans()
        }
    }, [originalImage])

    // Toggle person selection
    const togglePerson = (id) => {
        const newSelected = new Set(selectedPersons)
        if (newSelected.has(id)) {
            newSelected.delete(id)
        } else {
            newSelected.add(id)
        }
        setSelectedPersons(newSelected)
    }

    // Remove selected persons
    const removeSelectedPersons = useCallback(async () => {
        if (selectedPersons.size === 0) return

        setIsRemoving(true)
        setError(null)

        try {
            // Convert base64 to blob
            const base64Data = originalImage.split(',')[1]
            const byteCharacters = atob(base64Data)
            const byteNumbers = new Array(byteCharacters.length)
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i)
            }
            const blob = new Blob([new Uint8Array(byteNumbers)], { type: 'image/png' })

            const formData = new FormData()
            formData.append('file', blob, 'image.png')
            formData.append('person_ids', JSON.stringify([...selectedPersons]))

            const response = await fetch(`${apiUrl}/api/remove-humans`, {
                method: 'POST',
                body: formData
            })

            const data = await response.json()

            if (data.success) {
                const resultImage = `data:image/png;base64,${data.image}`
                if (onProcessComplete) {
                    onProcessComplete(resultImage)
                }
            } else {
                setError(data.error || 'Xóa người thất bại')
            }
        } catch (err) {
            setError('Lỗi kết nối server')
            console.error('Remove error:', err)
        } finally {
            setIsRemoving(false)
        }
    }, [originalImage, selectedPersons, apiUrl, onProcessComplete])

    // Get pose icon
    const getPoseIcon = (pose) => {
        switch (pose) {
            case 'standing': return '🧍'
            case 'sitting': return '🪑'
            case 'crouching': return '🏃'
            case 'lying': return '🛏️'
            default: return '👤'
        }
    }

    // Get pose Vietnamese name
    const getPoseName = (pose) => {
        switch (pose) {
            case 'standing': return 'Đứng'
            case 'sitting': return 'Ngồi'
            case 'crouching': return 'Cúi/Ngồi xổm'
            case 'lying': return 'Nằm'
            default: return 'Không xác định'
        }
    }

    return (
        <div className="human-detector">
            {/* Detection Results */}
            {isDetecting ? (
                <div style={{ textAlign: 'center', padding: '2rem' }}>
                    <div className="spinner" style={{ margin: '0 auto 1rem' }} />
                    <p style={{ color: 'var(--text-secondary)' }}>
                        Đang nhận diện người trong ảnh...
                    </p>
                </div>
            ) : (
                <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                    {/* Annotated Image */}
                    <div style={{ flex: '2 1 400px' }}>
                        {annotatedImage && (
                            <div style={{
                                borderRadius: '1rem',
                                overflow: 'hidden',
                                border: '1px solid var(--glass-border)'
                            }}>
                                <img
                                    src={annotatedImage}
                                    alt="Detected"
                                    style={{ width: '100%', display: 'block' }}
                                />
                            </div>
                        )}

                        {/* Re-detect button */}
                        <button
                            className="btn btn-secondary"
                            onClick={detectHumans}
                            style={{ marginTop: '1rem' }}
                            disabled={isDetecting}
                        >
                            <FiRefreshCw /> Nhận diện lại
                        </button>
                    </div>

                    {/* Person Thumbnails Panel */}
                    <div style={{ flex: '1 1 250px', minWidth: '250px' }}>
                        <div style={{
                            background: 'var(--glass-bg)',
                            border: '1px solid var(--glass-border)',
                            borderRadius: '1rem',
                            padding: '1rem'
                        }}>
                            <h4 style={{
                                marginBottom: '1rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem'
                            }}>
                                <FiUser />
                                Phát hiện {detections.length} người
                            </h4>

                            {detections.length === 0 ? (
                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                                    Không phát hiện người nào trong ảnh
                                </p>
                            ) : (
                                <>
                                    <div style={{
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
                                        gap: '0.75rem',
                                        marginBottom: '1rem'
                                    }}>
                                        {detections.map((person, idx) => (
                                            <div
                                                key={person.id}
                                                ref={el => thumbnailsRef.current[idx] = el}
                                                onClick={() => togglePerson(person.id)}
                                                style={{
                                                    position: 'relative',
                                                    cursor: 'pointer',
                                                    borderRadius: '0.75rem',
                                                    overflow: 'hidden',
                                                    border: selectedPersons.has(person.id)
                                                        ? '3px solid var(--error)'
                                                        : '2px solid var(--glass-border)',
                                                    transition: 'all 0.2s ease'
                                                }}
                                            >
                                                {/* Thumbnail */}
                                                {person.thumbnail ? (
                                                    <img
                                                        src={`data:image/png;base64,${person.thumbnail}`}
                                                        alt={`Person ${person.id + 1}`}
                                                        style={{
                                                            width: '100%',
                                                            height: '100px',
                                                            objectFit: 'cover',
                                                            filter: selectedPersons.has(person.id) ? 'brightness(0.7)' : 'none'
                                                        }}
                                                    />
                                                ) : (
                                                    <div style={{
                                                        width: '100%',
                                                        height: '100px',
                                                        background: 'var(--glass-border)',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        fontSize: '2rem'
                                                    }}>
                                                        👤
                                                    </div>
                                                )}

                                                {/* Selection overlay */}
                                                {selectedPersons.has(person.id) && (
                                                    <div style={{
                                                        position: 'absolute',
                                                        inset: 0,
                                                        background: 'rgba(248, 113, 113, 0.3)',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center'
                                                    }}>
                                                        <FiTrash2 size={24} color="white" />
                                                    </div>
                                                )}

                                                {/* Info label */}
                                                <div style={{
                                                    position: 'absolute',
                                                    bottom: 0,
                                                    left: 0,
                                                    right: 0,
                                                    padding: '0.25rem 0.5rem',
                                                    background: 'linear-gradient(transparent, rgba(0,0,0,0.8))',
                                                    color: 'white',
                                                    fontSize: '0.625rem'
                                                }}>
                                                    <div style={{ fontWeight: 600 }}>#{person.id + 1}</div>
                                                    <div>{getPoseIcon(person.pose_hint)} {getPoseName(person.pose_hint)}</div>
                                                    <div>{Math.round(person.confidence * 100)}%</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Action buttons */}
                                    <div style={{
                                        display: 'flex',
                                        gap: '0.5rem',
                                        flexDirection: 'column'
                                    }}>
                                        <p style={{
                                            fontSize: '0.75rem',
                                            color: 'var(--text-secondary)',
                                            marginBottom: '0.5rem'
                                        }}>
                                            💡 Nhấp vào người để chọn, rồi nhấn "Xóa người đã chọn"
                                        </p>

                                        {selectedPersons.size > 0 && (
                                            <button
                                                className="btn btn-primary"
                                                onClick={removeSelectedPersons}
                                                disabled={isRemoving}
                                                style={{ width: '100%' }}
                                            >
                                                {isRemoving ? (
                                                    <>
                                                        <div className="spinner" style={{ width: 16, height: 16 }} />
                                                        Đang xóa...
                                                    </>
                                                ) : (
                                                    <>
                                                        <FiTrash2 /> Xóa {selectedPersons.size} người đã chọn
                                                    </>
                                                )}
                                            </button>
                                        )}

                                        {selectedPersons.size > 0 && (
                                            <button
                                                className="btn btn-secondary"
                                                onClick={() => setSelectedPersons(new Set())}
                                                style={{ width: '100%', fontSize: '0.875rem' }}
                                            >
                                                <FiX /> Bỏ chọn tất cả
                                            </button>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Legend */}
                        <div style={{
                            marginTop: '1rem',
                            padding: '0.75rem',
                            background: 'var(--glass-bg)',
                            borderRadius: '0.75rem',
                            fontSize: '0.75rem',
                            color: 'var(--text-secondary)'
                        }}>
                            <p style={{ fontWeight: 600, marginBottom: '0.5rem' }}>📖 Chú thích:</p>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                                <span>🧍 Đứng</span>
                                <span>🪑 Ngồi</span>
                                <span>🏃 Cúi</span>
                                <span>🛏️ Nằm</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Error message */}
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
    )
}
