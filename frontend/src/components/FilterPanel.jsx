import { useState, useEffect, useMemo } from 'react'
import { gsap } from 'gsap'

const CATEGORIES = [
    { id: 'all', name: 'Tất cả' },
    { id: 'color', name: '🎨 Màu sắc' },
    { id: 'enhancement', name: '✨ Cải thiện' },
    { id: 'cinematic', name: '🎬 Cinematic' },
    { id: 'beauty', name: '👩 Làm đẹp' },
    { id: 'artistic', name: '🖼️ Nghệ thuật' },
    { id: 'effects', name: '⚡ Hiệu ứng' },
]

// Default filters with CSS filter approximations for preview
const DEFAULT_FILTERS = [
    // Color filters
    { id: 'grayscale', name: 'Grayscale', category: 'color', css: 'grayscale(100%)' },
    { id: 'sepia', name: 'Sepia', category: 'color', css: 'sepia(100%)' },
    { id: 'vintage', name: 'Vintage', category: 'color', css: 'sepia(50%) contrast(90%) brightness(90%)' },
    { id: 'warm', name: 'Warm', category: 'color', css: 'sepia(30%) saturate(120%)' },
    { id: 'cool', name: 'Cool', category: 'color', css: 'saturate(80%) hue-rotate(20deg)' },
    { id: 'vibrant', name: 'Vibrant', category: 'color', css: 'saturate(150%) contrast(110%)' },
    { id: 'desaturate', name: 'Desaturate', category: 'color', css: 'saturate(50%)' },
    { id: 'invert', name: 'Invert', category: 'color', css: 'invert(100%)' },

    // Enhancement filters
    { id: 'hdr', name: 'HDR', category: 'enhancement', css: 'contrast(120%) saturate(130%)' },
    { id: 'clarity', name: 'Clarity', category: 'enhancement', css: 'contrast(115%)' },
    { id: 'sharpen', name: 'Sharpen', category: 'enhancement', css: 'contrast(110%)' },
    { id: 'brighten', name: 'Brighten', category: 'enhancement', css: 'brightness(120%)' },
    { id: 'darken', name: 'Darken', category: 'enhancement', css: 'brightness(80%)' },

    // Cinematic filters
    { id: 'cinematic', name: 'Cinematic', category: 'cinematic', css: 'contrast(110%) saturate(85%) sepia(10%)' },
    { id: 'film_grain', name: 'Film Grain', category: 'cinematic', css: 'contrast(105%) sepia(15%)' },
    { id: 'matte', name: 'Matte', category: 'cinematic', css: 'contrast(90%) brightness(105%)' },
    { id: 'faded', name: 'Faded', category: 'cinematic', css: 'contrast(85%) brightness(110%) saturate(80%)' },
    { id: 'noir', name: 'Noir', category: 'cinematic', css: 'grayscale(100%) contrast(120%)' },

    // Beauty filters
    { id: 'soft_glow', name: 'Soft Glow', category: 'beauty', css: 'brightness(110%) blur(0.5px)' },
    { id: 'portrait', name: 'Portrait', category: 'beauty', css: 'contrast(95%) brightness(105%) saturate(90%)' },
    { id: 'glamour', name: 'Glamour', category: 'beauty', css: 'contrast(105%) brightness(105%) saturate(110%)' },
    { id: 'dreamy', name: 'Dreamy', category: 'beauty', css: 'brightness(110%) saturate(85%) contrast(90%)' },

    // Artistic filters
    { id: 'pop_art', name: 'Pop Art', category: 'artistic', css: 'saturate(200%) contrast(130%)' },
    { id: 'vignette', name: 'Vignette', category: 'artistic', css: 'brightness(95%)' },
    { id: 'cross_process', name: 'Cross Process', category: 'artistic', css: 'contrast(120%) saturate(120%) hue-rotate(10deg)' },
    { id: 'lomo', name: 'Lomo', category: 'artistic', css: 'contrast(130%) saturate(130%)' },

    // Effects filters
    { id: 'blur', name: 'Blur', category: 'effects', css: 'blur(3px)' },
    { id: 'high_contrast', name: 'High Contrast', category: 'effects', css: 'contrast(150%)' },
    { id: 'low_contrast', name: 'Low Contrast', category: 'effects', css: 'contrast(70%)' },
    { id: 'negative', name: 'Negative', category: 'effects', css: 'invert(100%) hue-rotate(180deg)' },
]

export default function FilterPanel({
    activeFilter,
    setActiveFilter,
    intensity,
    setIntensity,
    originalImage
}) {
    const [activeCategory, setActiveCategory] = useState('all')
    const [filters] = useState(DEFAULT_FILTERS)

    const handleFilterClick = (filterId) => {
        if (activeFilter === filterId) {
            setActiveFilter(null)
        } else {
            setActiveFilter(filterId)

            // Animate selection
            gsap.fromTo(`.filter-item[data-filter="${filterId}"]`,
                { scale: 0.9 },
                { scale: 1, duration: 0.3, ease: 'back.out(2)' }
            )
        }
    }

    const filteredFilters = useMemo(() => {
        return activeCategory === 'all'
            ? filters
            : filters.filter(f => f.category === activeCategory)
    }, [activeCategory, filters])

    return (
        <div className="filter-panel">
            {/* Category Tabs */}
            <div className="filter-categories">
                {CATEGORIES.map(cat => (
                    <button
                        key={cat.id}
                        className={`filter-category-btn ${activeCategory === cat.id ? 'active' : ''}`}
                        onClick={() => setActiveCategory(cat.id)}
                    >
                        {cat.name}
                    </button>
                ))}
            </div>

            {/* Intensity Slider */}
            <div className="slider-control">
                <div className="slider-label">
                    <span>Cường độ bộ lọc</span>
                    <span>{intensity.toFixed(1)}</span>
                </div>
                <input
                    type="range"
                    className="slider"
                    min="0"
                    max="2"
                    step="0.1"
                    value={intensity}
                    onChange={(e) => setIntensity(parseFloat(e.target.value))}
                />
            </div>

            {/* Filter Grid with Previews */}
            <div className="filter-grid">
                {filteredFilters.map(filter => (
                    <div
                        key={filter.id}
                        data-filter={filter.id}
                        className={`filter-item ${activeFilter === filter.id ? 'active' : ''}`}
                        onClick={() => handleFilterClick(filter.id)}
                        style={{
                            position: 'relative',
                            overflow: 'hidden'
                        }}
                    >
                        {/* Preview Image with CSS Filter */}
                        {originalImage ? (
                            <img
                                src={originalImage}
                                alt={filter.name}
                                style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    filter: filter.css
                                }}
                            />
                        ) : (
                            <div style={{
                                width: '100%',
                                height: '100%',
                                background: `linear-gradient(135deg, var(--primary-500), var(--accent-cyan))`,
                                filter: filter.css
                            }} />
                        )}
                        <div className="filter-item-label">{filter.name}</div>
                    </div>
                ))}
            </div>

            {/* Selected Filter Info */}
            {activeFilter && (
                <div style={{
                    marginTop: '1rem',
                    padding: '0.75rem 1rem',
                    background: 'rgba(139, 92, 246, 0.1)',
                    borderRadius: '0.75rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                }}>
                    <span>
                        ✨ Đã chọn: <strong>{filters.find(f => f.id === activeFilter)?.name}</strong>
                    </span>
                    <button
                        className="btn btn-secondary"
                        style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}
                        onClick={() => setActiveFilter(null)}
                    >
                        Bỏ chọn
                    </button>
                </div>
            )}
        </div>
    )
}
