import { useState, useCallback, useRef, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { gsap } from 'gsap'
import DropZone from '../components/DropZone'
import FilterPanel from '../components/FilterPanel'
import ImageEditor from '../components/ImageEditor'
import CompareSlider from '../components/CompareSlider'
import HumanDetector from '../components/HumanDetector'
import {
    FiScissors,
    FiZap,
    FiSliders,
    FiUser,
    FiTrash2,
    FiDroplet,
    FiDownload,
    FiRefreshCw,
    FiX
} from 'react-icons/fi'
import axios from 'axios'

const API_URL = 'http://localhost:3001'

const TOOLS = {
    'remove-bg': { name: 'Xóa nền', icon: FiScissors, endpoint: '/api/remove-bg' },
    'enhance': { name: 'Làm nét', icon: FiZap, endpoint: '/api/enhance' },
    'filter': { name: 'Bộ lọc', icon: FiSliders, endpoint: '/api/filter' },
    'detect': { name: 'Nhận diện', icon: FiUser, endpoint: '/api/detect-human' },
    'remove-object': { name: 'Xóa vật thể', icon: FiTrash2, endpoint: '/api/remove-object' },
    'remove-watermark': { name: 'Xóa watermark', icon: FiDroplet, endpoint: '/api/remove-watermark' },
}

export default function ImageTools() {
    const [searchParams] = useSearchParams()
    const [activeTool, setActiveTool] = useState(searchParams.get('tool') || 'remove-bg')
    const [originalImage, setOriginalImage] = useState(null)
    const [processedImage, setProcessedImage] = useState(null)
    const [isProcessing, setIsProcessing] = useState(false)
    const [error, setError] = useState(null)
    const [activeFilter, setActiveFilter] = useState(null)
    const [filterIntensity, setFilterIntensity] = useState(1.0)
    const [enhanceOperation, setEnhanceOperation] = useState('sharpen')
    const [maskData, setMaskData] = useState(null)

    const pageRef = useRef(null)

    useEffect(() => {
        gsap.fromTo(pageRef.current,
            { opacity: 0, y: 20 },
            { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }
        )
    }, [])

    const handleImageSelect = useCallback((file) => {
        const reader = new FileReader()
        reader.onload = (e) => {
            setOriginalImage(e.target.result)
            setProcessedImage(null)
            setError(null)
            setMaskData(null)
        }
        reader.readAsDataURL(file)
    }, [])

    const handleUrlLoad = useCallback(async (url) => {
        try {
            setIsProcessing(true)
            const response = await axios.post(`${API_URL}/api/fetch-image`, { url })
            if (response.data.success) {
                const dataUrl = `data:${response.data.contentType};base64,${response.data.image}`
                setOriginalImage(dataUrl)
                setProcessedImage(null)
                setError(null)
                setMaskData(null)
            }
        } catch (err) {
            setError('Không thể tải ảnh từ URL')
        } finally {
            setIsProcessing(false)
        }
    }, [])

    const handleMaskCreate = useCallback((mask) => {
        setMaskData(mask)
    }, [])

    const processImage = useCallback(async () => {
        if (!originalImage) return

        setIsProcessing(true)
        setError(null)

        try {
            // Convert base64 to blob
            const base64Data = originalImage.split(',')[1]
            const byteCharacters = atob(base64Data)
            const byteNumbers = new Array(byteCharacters.length)
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i)
            }
            const byteArray = new Uint8Array(byteNumbers)
            const blob = new Blob([byteArray], { type: 'image/png' })

            const formData = new FormData()
            formData.append('file', blob, 'image.png')

            // Add additional parameters based on tool
            if (activeTool === 'enhance') {
                formData.append('operation', enhanceOperation)
                formData.append('intensity', filterIntensity.toString())
            } else if (activeTool === 'filter' && activeFilter) {
                formData.append('filter_name', activeFilter)
                formData.append('intensity', filterIntensity.toString())
            } else if (activeTool === 'remove-object') {
                if (!maskData) {
                    setError('Vui lòng vẽ vùng cần xóa trước')
                    setIsProcessing(false)
                    return
                }
                formData.append('mask', maskData)
            }

            const endpoint = activeTool === 'filter'
                ? '/api/filter'
                : TOOLS[activeTool].endpoint

            const response = await axios.post(`${API_URL}${endpoint}`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            })

            if (response.data.success) {
                setProcessedImage(`data:image/${response.data.format};base64,${response.data.image}`)

                // Animate the result
                gsap.fromTo('.image-preview',
                    { scale: 0.95, opacity: 0 },
                    { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(1.5)' }
                )
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Xử lý ảnh thất bại')
        } finally {
            setIsProcessing(false)
        }
    }, [originalImage, activeTool, activeFilter, filterIntensity, enhanceOperation, maskData])

    const handleDownload = useCallback(() => {
        if (!processedImage) return

        const link = document.createElement('a')
        link.href = processedImage
        link.download = `processed_${Date.now()}.png`
        link.click()
    }, [processedImage])

    const handleReset = useCallback(() => {
        setOriginalImage(null)
        setProcessedImage(null)
        setError(null)
        setActiveFilter(null)
        setMaskData(null)
    }, [])

    const renderToolContent = () => {
        if (activeTool === 'filter') {
            return (
                <FilterPanel
                    activeFilter={activeFilter}
                    setActiveFilter={setActiveFilter}
                    intensity={filterIntensity}
                    setIntensity={setFilterIntensity}
                    originalImage={originalImage}
                />
            )
        }

        if (activeTool === 'enhance') {
            return (
                <div className="enhance-options" style={{ marginTop: '1rem' }}>
                    <div className="filter-categories">
                        {['sharpen', 'denoise', 'contrast', 'brightness', 'hdr', 'clarity', 'auto'].map(op => (
                            <button
                                key={op}
                                className={`filter-category-btn ${enhanceOperation === op ? 'active' : ''}`}
                                onClick={() => setEnhanceOperation(op)}
                            >
                                {op === 'sharpen' && '✨ Làm nét'}
                                {op === 'denoise' && '🔇 Giảm nhiễu'}
                                {op === 'contrast' && '🎚️ Tương phản'}
                                {op === 'brightness' && '☀️ Độ sáng'}
                                {op === 'hdr' && '🌈 HDR'}
                                {op === 'clarity' && '🔍 Clarity'}
                                {op === 'auto' && '🤖 Tự động'}
                            </button>
                        ))}
                    </div>
                    <div className="slider-control">
                        <div className="slider-label">
                            <span>Cường độ</span>
                            <span>{filterIntensity.toFixed(1)}</span>
                        </div>
                        <input
                            type="range"
                            className="slider"
                            min="0"
                            max="2"
                            step="0.1"
                            value={filterIntensity}
                            onChange={(e) => setFilterIntensity(parseFloat(e.target.value))}
                        />
                    </div>
                </div>
            )
        }

        if (activeTool === 'remove-object') {
            return (
                <div style={{ marginTop: '1rem' }}>
                    <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginBottom: '0.5rem' }}>
                        🖌️ Vẽ lên vùng muốn xóa (màu đỏ), sau đó nhấn "Xử lý"
                    </p>
                    {maskData && (
                        <p style={{ color: 'var(--accent-green)', textAlign: 'center', fontSize: '0.875rem' }}>
                            ✓ Đã đánh dấu vùng cần xóa
                        </p>
                    )}
                </div>
            )
        }

        return null
    }

    // Render image based on tool type
    const renderImageDisplay = () => {
        if (processedImage) {
            return (
                <CompareSlider
                    before={originalImage}
                    after={processedImage}
                />
            )
        }

        // For human detection, use HumanDetector component
        if (activeTool === 'detect') {
            return (
                <HumanDetector
                    originalImage={originalImage}
                    onProcessComplete={(result) => setProcessedImage(result)}
                    apiUrl={API_URL}
                />
            )
        }

        // For object removal, use ImageEditor with drawing capability
        if (activeTool === 'remove-object') {
            return (
                <ImageEditor
                    image={originalImage}
                    onMaskCreate={handleMaskCreate}
                    mode="brush"
                />
            )
        }

        // Default: just show the image
        return (
            <div className="image-preview">
                <img
                    src={originalImage}
                    alt="Original"
                    style={{
                        maxHeight: '500px',
                        objectFit: 'contain',
                        width: '100%'
                    }}
                />
            </div>
        )
    }

    return (
        <div className="image-tools-page" ref={pageRef}>
            <h1 className="page-title">🖼️ Xử lý ảnh AI</h1>
            <p className="page-subtitle">
                Chọn công cụ và upload ảnh để bắt đầu xử lý
            </p>

            {/* Tool Selection */}
            <div className="filter-categories" style={{ marginBottom: '1.5rem' }}>
                {Object.entries(TOOLS).map(([key, tool]) => (
                    <button
                        key={key}
                        className={`filter-category-btn ${activeTool === key ? 'active' : ''}`}
                        onClick={() => {
                            setActiveTool(key)
                            setProcessedImage(null)
                            setMaskData(null)
                        }}
                    >
                        <tool.icon style={{ marginRight: '0.5rem' }} />
                        {tool.name}
                    </button>
                ))}
            </div>

            <div className="glass-card">
                {!originalImage ? (
                    <DropZone
                        onFileSelect={handleImageSelect}
                        onUrlLoad={handleUrlLoad}
                    />
                ) : (
                    <div className="editor-container">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                            <h3 style={{ margin: 0 }}>
                                {TOOLS[activeTool]?.name || 'Xử lý ảnh'}
                            </h3>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button className="btn btn-secondary btn-icon" onClick={handleReset} title="Đổi ảnh">
                                    <FiRefreshCw />
                                </button>
                                {processedImage && (
                                    <button className="btn btn-primary" onClick={handleDownload}>
                                        <FiDownload /> Tải xuống
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Tool-specific content */}
                        {renderToolContent()}

                        {/* Image Display */}
                        <div style={{ marginTop: '1.5rem' }}>
                            {renderImageDisplay()}
                        </div>

                        {/* Process Button - hide for detect tool which handles its own processing */}
                        {activeTool !== 'detect' && (
                            <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
                                <button
                                    className="btn btn-primary"
                                    onClick={processImage}
                                    disabled={isProcessing || (activeTool === 'filter' && !activeFilter)}
                                    style={{ minWidth: '200px' }}
                                >
                                    {isProcessing ? (
                                        <>
                                            <div className="spinner" style={{ width: 20, height: 20 }} />
                                            Đang xử lý...
                                        </>
                                    ) : (
                                        <>
                                            <FiZap /> Xử lý ảnh
                                        </>
                                    )}
                                </button>
                            </div>
                        )}

                        {/* Error Display */}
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
        </div>
    )
}
