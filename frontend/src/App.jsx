import { useState } from 'react'
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { FiImage, FiDownload, FiZap, FiHome, FiFilm } from 'react-icons/fi'
import Home from './pages/Home'
import ImageTools from './pages/ImageTools'
import MediaDownload from './pages/MediaDownload'
import VideoTools from './pages/VideoTools'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <header className="header">
          <div className="header-content">
            <div className="logo">
              <FiZap className="logo-icon" />
              <span>MediaTools</span>
            </div>
            <nav className="nav">
              <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <FiHome />
                <span>Trang chủ</span>
              </NavLink>
              <NavLink to="/image-tools" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <FiImage />
                <span>Xử lý ảnh</span>
              </NavLink>
              <NavLink to="/video-tools" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <FiFilm />
                <span>Video FPS</span>
              </NavLink>
              <NavLink to="/media-download" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <FiDownload />
                <span>Tải Media</span>
              </NavLink>
            </nav>
          </div>
        </header>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/image-tools" element={<ImageTools />} />
            <Route path="/video-tools" element={<VideoTools />} />
            <Route path="/media-download" element={<MediaDownload />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
