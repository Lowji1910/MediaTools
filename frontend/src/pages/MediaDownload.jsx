import { useState, useCallback, useRef, useEffect } from 'react'
import { gsap } from 'gsap'
import {
    FiDownload,
    FiLink,
    FiMusic,
    FiVideo,
    FiInfo,
    FiClock,
    FiUser,
    FiEye
} from 'react-icons/fi'
import {
    FaTiktok,
    FaYoutube,
    FaInstagram,
    FaFacebook,
    FaTwitter,
    FaSoundcloud,
    FaSpotify
} from 'react-icons/fa'
import axios from 'axios'

const API_URL = 'http://localhost:3001'

const PLATFORMS = [
    { name: 'TikTok', icon: FaTiktok, color: '#000000' },
    { name: 'YouTube', icon: FaYoutube, color: '#FF0000' },
    { name: 'Instagram', icon: FaInstagram, color: '#E4405F' },
    { name: 'Facebook', icon: FaFacebook, color: '#1877F2' },
    { name: 'Twitter/X', icon: FaTwitter, color: '#1DA1F2' },
    { name: 'SoundCloud', icon: FaSoundcloud, color: '#FF5500' },
    { name: 'Spotify', icon: FaSpotify, color: '#1DB954' },
]

const QUALITIES = ['best', '1080p', '720p', '480p', '360p']

export default function MediaDownload() {
    const [url, setUrl] = useState('')
    const [mediaInfo, setMediaInfo] = useState(null)
    const [isLoading, setIsLoading] = useState(false)
    const [isDownloading, setIsDownloading] = useState(false)
    const [formatType, setFormatType] = useState('video')
    const [quality, setQuality] = useState('best')
    const [error, setError] = useState(null)
    const [downloadProgress, setDownloadProgress] = useState(0)

    const pageRef = useRef(null)
    const infoRef = useRef(null)

    useEffect(() => {
        gsap.fromTo(pageRef.current,
            { opacity: 0, y: 20 },
            { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }
        )
    }, [])

    const fetchMediaInfo = useCallback(async () => {
        if (!url.trim()) return

        setIsLoading(true)
        setError(null)
        setMediaInfo(null)

        try {
            const response = await axios.post(`${API_URL}/api/media/info`, { url })
            if (response.data.success) {
                setMediaInfo(response.data.info)

                // Animate info appearance
                setTimeout(() => {
                    gsap.fromTo(infoRef.current,
                        { opacity: 0, y: 30, scale: 0.95 },
                        { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(1.5)' }
                    )
                }, 100)
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Không thể lấy thông tin media')
        } finally {
            setIsLoading(false)
        }
    }, [url])

    const handleDownload = useCallback(async () => {
        if (!url.trim()) return

        setIsDownloading(true)
        setDownloadProgress(0)
        setError(null)

        try {
            // Simulate progress
            const progressInterval = setInterval(() => {
                setDownloadProgress(prev => Math.min(prev + 5, 90))
            }, 1000)

            const response = await axios.post(`${API_URL}/api/media/download`, {
                url,
                format_type: formatType,
                quality,
                remove_watermark: true
            }, {
                responseType: 'blob',
                timeout: 300000 // 5 minutes timeout for large files
            })

            clearInterval(progressInterval)

            // Check if response is JSON error (content-type: application/json)
            const contentType = response.headers['content-type']
            if (contentType && contentType.includes('application/json')) {
                // It's an error response
                const text = await response.data.text()
                const errorData = JSON.parse(text)
                throw new Error(errorData.error || 'Tải xuống thất bại')
            }

            setDownloadProgress(100)

            // Create download link
            const blob = new Blob([response.data], { type: contentType })
            const downloadUrl = window.URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = downloadUrl

            // Get filename from headers or generate one
            const contentDisposition = response.headers['content-disposition']
            const filename = contentDisposition
                ?.match(/filename[^;=\n]*=(['"]?)([^'"\n]*)/)?.[2]
                || `download_${Date.now()}.${formatType === 'audio' ? 'mp3' : 'mp4'}`

            link.download = decodeURIComponent(filename)
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            window.URL.revokeObjectURL(downloadUrl)

            // Success animation
            gsap.to('.download-success', {
                scale: 1.1,
                duration: 0.2,
                yoyo: true,
                repeat: 1
            })
        } catch (err) {
            console.error('Download error:', err)
            // Try to extract error message from blob response
            let errorMessage = 'Tải xuống thất bại'
            if (err.response?.data instanceof Blob) {
                try {
                    const text = await err.response.data.text()
                    const errorData = JSON.parse(text)
                    errorMessage = errorData.error || errorMessage
                } catch (e) {
                    // Ignore parse error
                }
            } else if (err.message) {
                errorMessage = err.message
            } else if (err.response?.data?.error) {
                errorMessage = err.response.data.error
            }
            setError(errorMessage)
        } finally {
            setIsDownloading(false)
            setTimeout(() => setDownloadProgress(0), 2000)
        }
    }, [url, formatType, quality])

    const formatDuration = (seconds) => {
        if (!seconds) return '--:--'
        const mins = Math.floor(seconds / 60)
        const secs = seconds % 60
        return `${mins}:${secs.toString().padStart(2, '0')}`
    }

    const formatNumber = (num) => {
        if (!num) return '0'
        if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
        if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
        return num.toString()
    }

    return (
        <div className="media-download-page" ref={pageRef}>
            <h1 className="page-title">📥 Tải Video & Audio</h1>
            <p className="page-subtitle">
                Tải video không watermark từ TikTok, YouTube, Instagram và nhiều nền tảng khác
            </p>

            {/* Platform Badges */}
            <div className="platform-badges">
                {PLATFORMS.map(platform => (
                    <div key={platform.name} className="platform-badge">
                        <platform.icon style={{ color: platform.color }} />
                        <span>{platform.name}</span>
                    </div>
                ))}
            </div>

            <div className="glass-card media-downloader">
                {/* URL Input */}
                <div style={{ marginBottom: '1.5rem' }}>
                    <h3 style={{ marginBottom: '1rem', textAlign: 'left' }}>
                        <FiLink style={{ marginRight: '0.5rem' }} />
                        Nhập URL video hoặc audio
                    </h3>
                    <div className="url-input-container">
                        <input
                            type="url"
                            className="url-input"
                            placeholder="https://www.tiktok.com/@user/video/... hoặc youtube.com/watch?v=..."
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && fetchMediaInfo()}
                        />
                        <button
                            className="btn btn-secondary"
                            onClick={fetchMediaInfo}
                            disabled={isLoading || !url.trim()}
                        >
                            {isLoading ? (
                                <div className="spinner" style={{ width: 20, height: 20 }} />
                            ) : (
                                <>
                                    <FiInfo /> Lấy thông tin
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Error Display */}
                {error && (
                    <div style={{
                        padding: '1rem',
                        background: 'rgba(248, 113, 113, 0.1)',
                        border: '1px solid rgba(248, 113, 113, 0.3)',
                        borderRadius: '0.75rem',
                        color: 'var(--error)',
                        marginBottom: '1rem'
                    }}>
                        {error}
                    </div>
                )}

                {/* Media Info */}
                {mediaInfo && (
                    <div className="media-info" ref={infoRef}>
                        <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                            {mediaInfo.thumbnail && (
                                <img
                                    src={mediaInfo.thumbnail}
                                    alt="Thumbnail"
                                    className="media-thumbnail"
                                    style={{ borderRadius: '0.75rem', width: '200px', height: 'auto' }}
                                />
                            )}
                            <div style={{ flex: 1, minWidth: '250px' }}>
                                <h3 className="media-title">{mediaInfo.title}</h3>
                                <div className="media-meta">
                                    {mediaInfo.uploader && (
                                        <span><FiUser /> {mediaInfo.uploader}</span>
                                    )}
                                    {mediaInfo.duration && (
                                        <span><FiClock /> {formatDuration(mediaInfo.duration)}</span>
                                    )}
                                    {mediaInfo.view_count && (
                                        <span><FiEye /> {formatNumber(mediaInfo.view_count)} views</span>
                                    )}
                                    {mediaInfo.platform && (
                                        <span style={{ textTransform: 'capitalize' }}>📱 {mediaInfo.platform}</span>
                                    )}
                                </div>

                                {/* Format Selection */}
                                <div style={{ marginBottom: '1rem' }}>
                                    <p style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                                        Định dạng:
                                    </p>
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <button
                                            className={`quality-option ${formatType === 'video' ? 'active' : ''}`}
                                            onClick={() => setFormatType('video')}
                                        >
                                            <FiVideo /> Video (MP4)
                                        </button>
                                        <button
                                            className={`quality-option ${formatType === 'audio' ? 'active' : ''}`}
                                            onClick={() => setFormatType('audio')}
                                        >
                                            <FiMusic /> Audio (MP3)
                                        </button>
                                    </div>
                                </div>

                                {/* Quality Selection (for video) */}
                                {formatType === 'video' && (
                                    <div style={{ marginBottom: '1rem' }}>
                                        <p style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                                            Chất lượng:
                                        </p>
                                        <div className="quality-selector">
                                            {QUALITIES.map(q => (
                                                <button
                                                    key={q}
                                                    className={`quality-option ${quality === q ? 'active' : ''}`}
                                                    onClick={() => setQuality(q)}
                                                >
                                                    {q === 'best' ? '🏆 Best' : q}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Download Progress */}
                                {downloadProgress > 0 && (
                                    <div className="progress-bar">
                                        <div
                                            className="progress-bar-fill"
                                            style={{ width: `${downloadProgress}%` }}
                                        />
                                    </div>
                                )}

                                {/* Download Button */}
                                <button
                                    className="btn btn-primary download-success"
                                    onClick={handleDownload}
                                    disabled={isDownloading}
                                    style={{ width: '100%', marginTop: '0.5rem' }}
                                >
                                    {isDownloading ? (
                                        <>
                                            <div className="spinner" style={{ width: 20, height: 20 }} />
                                            Đang tải... {downloadProgress}%
                                        </>
                                    ) : (
                                        <>
                                            <FiDownload /> Tải xuống {formatType === 'audio' ? 'MP3' : 'MP4'} (Không Watermark)
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Quick Tips */}
                {!mediaInfo && !error && (
                    <div style={{
                        marginTop: '2rem',
                        padding: '1.5rem',
                        background: 'rgba(139, 92, 246, 0.1)',
                        borderRadius: '1rem',
                        textAlign: 'left'
                    }}>
                        <h4 style={{ marginBottom: '1rem' }}>💡 Hướng dẫn sử dụng</h4>
                        <ul style={{ color: 'var(--text-secondary)', lineHeight: 2, paddingLeft: '1.5rem' }}>
                            <li>Copy link video từ TikTok, YouTube, Instagram...</li>
                            <li>Paste vào ô input phía trên và nhấn "Lấy thông tin"</li>
                            <li>Chọn định dạng (Video/Audio) và chất lượng</li>
                            <li>Nhấn "Tải xuống" - Video sẽ không có watermark!</li>
                        </ul>
                    </div>
                )}
            </div>
        </div>
    )
}
