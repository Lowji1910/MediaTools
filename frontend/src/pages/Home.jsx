import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import {
    FiImage,
    FiDownload,
    FiScissors,
    FiZap,
    FiUser,
    FiTrash2,
    FiDroplet,
    FiSliders
} from 'react-icons/fi'

const tools = [
    {
        icon: FiScissors,
        title: 'Xóa nền ảnh',
        description: 'AI tự động xóa background, giữ lại chủ thể',
        link: '/image-tools?tool=remove-bg',
        color: '#8b5cf6'
    },
    {
        icon: FiZap,
        title: 'Làm nét ảnh',
        description: 'Tăng độ sắc nét, giảm nhiễu, HDR',
        link: '/image-tools?tool=enhance',
        color: '#22d3ee'
    },
    {
        icon: FiSliders,
        title: '25+ Bộ lọc',
        description: 'Vintage, Cinematic, Beauty, Sketch...',
        link: '/image-tools?tool=filter',
        color: '#f472b6'
    },
    {
        icon: FiUser,
        title: 'Nhận diện người',
        description: 'AI phát hiện và đánh dấu người trong ảnh',
        link: '/image-tools?tool=detect',
        color: '#4ade80'
    },
    {
        icon: FiTrash2,
        title: 'Xóa vật thể',
        description: 'Vẽ và xóa vật thể không mong muốn',
        link: '/image-tools?tool=remove-object',
        color: '#fb923c'
    },
    {
        icon: FiDroplet,
        title: 'Xóa Watermark',
        description: 'Tự động phát hiện và xóa watermark',
        link: '/image-tools?tool=remove-watermark',
        color: '#60a5fa'
    },
    {
        icon: FiDownload,
        title: 'Tải Video/Audio',
        description: 'TikTok, YouTube, Instagram không watermark',
        link: '/media-download',
        color: '#a855f7'
    },
    {
        icon: FiImage,
        title: 'Tải ảnh từ URL',
        description: 'Tải và xử lý ảnh từ đường link',
        link: '/image-tools?tool=url',
        color: '#ec4899'
    }
]

export default function Home() {
    const cardsRef = useRef([])
    const titleRef = useRef(null)
    const subtitleRef = useRef(null)

    useEffect(() => {
        // GSAP entrance animations
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })

        tl.fromTo(titleRef.current,
            { y: 50, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.8 }
        )
            .fromTo(subtitleRef.current,
                { y: 30, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.6 },
                '-=0.4'
            )
            .fromTo(cardsRef.current,
                { y: 60, opacity: 0, scale: 0.9 },
                {
                    y: 0,
                    opacity: 1,
                    scale: 1,
                    duration: 0.5,
                    stagger: 0.1
                },
                '-=0.3'
            )

        return () => tl.kill()
    }, [])

    const handleCardHover = (index, isEnter) => {
        gsap.to(cardsRef.current[index], {
            scale: isEnter ? 1.02 : 1,
            duration: 0.3,
            ease: 'power2.out'
        })
    }

    return (
        <div className="home-page">
            <h1 className="page-title" ref={titleRef}>
                🚀 Công cụ xử lý ảnh & Media AI
            </h1>
            <p className="page-subtitle" ref={subtitleRef}>
                Xử lý ảnh chuyên nghiệp với AI • Tải video không watermark • Hỗ trợ kéo thả, paste & URL
            </p>

            <div className="tools-grid">
                {tools.map((tool, index) => (
                    <Link
                        key={tool.title}
                        to={tool.link}
                        className="tool-card"
                        ref={el => cardsRef.current[index] = el}
                        onMouseEnter={() => handleCardHover(index, true)}
                        onMouseLeave={() => handleCardHover(index, false)}
                        style={{ textDecoration: 'none' }}
                    >
                        <div
                            className="tool-icon"
                            style={{
                                background: `linear-gradient(135deg, ${tool.color}33, ${tool.color}11)`,
                                color: tool.color
                            }}
                        >
                            <tool.icon size={24} />
                        </div>
                        <h3>{tool.title}</h3>
                        <p>{tool.description}</p>
                    </Link>
                ))}
            </div>

            <div className="glass-card" style={{ textAlign: 'center', marginTop: '2rem' }}>
                <h3 style={{ marginBottom: '1rem' }}>✨ Tính năng nổi bật</h3>
                <div style={{
                    display: 'flex',
                    justifyContent: 'center',
                    gap: '2rem',
                    flexWrap: 'wrap',
                    color: 'var(--text-secondary)'
                }}>
                    <span>🖱️ Kéo thả file</span>
                    <span>📋 Ctrl+V paste ảnh</span>
                    <span>🔗 Tải từ URL</span>
                    <span>🎨 25+ bộ lọc</span>
                    <span>🤖 AI xử lý thông minh</span>
                </div>
            </div>
        </div>
    )
}
