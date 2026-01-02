# 🚀 MediaTools - Công cụ Xử lý Ảnh & Video AI

## 📋 Giới thiệu Hệ thống

**MediaTools** là một hệ thống xử lý ảnh và video toàn diện sử dụng công nghệ AI tiên tiến. Hệ thống cung cấp nhiều công cụ mạnh mẽ để xử lý media một cách chuyên nghiệp, bao gồm:

### ✨ Tính năng chính

| Tính năng | Mô tả |
|-----------|-------|
| 🖼️ **Xóa nền ảnh** | Sử dụng AI (rembg) tự động tách chủ thể khỏi background |
| 🔍 **Làm nét ảnh** | Tăng độ sắc nét, giảm nhiễu, điều chỉnh độ tương phản và độ sáng |
| 🎨 **25+ Bộ lọc** | Vintage, Cinematic, Beauty, Sketch, HDR, Pop Art... |
| 👤 **Nhận diện người** | AI phát hiện và đánh dấu người trong ảnh (YOLOv8) |
| 🗑️ **Xóa vật thể** | AI inpainting để xóa đối tượng không mong muốn (LaMa) |
| 💧 **Xóa Watermark** | Tự động phát hiện và xóa watermark từ ảnh/video |
| 📥 **Tải Video/Audio** | Hỗ trợ TikTok, YouTube, Instagram, Facebook, Twitter |
| ⚡ **Video FPS Boost** | Tăng FPS video lên 2x, 4x, 8x bằng AI frame interpolation |

### 🏗️ Kiến trúc hệ thống

```
┌─────────────────────────────────────────────────────────────────┐
│                      FRONTEND (React + Vite)                    │
│                        Port: 5173                               │
└───────────────────────────┬─────────────────────────────────────┘
                            │ HTTP Requests
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                   API GATEWAY (Node.js + Express)               │
│                        Port: 3001                               │
│      - Xử lý file upload (multer)                              │
│      - Proxy requests đến Python backend                        │
│      - Error handling & CORS                                    │
└───────────────────────────┬─────────────────────────────────────┘
                            │ HTTP Requests
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                   BACKEND (Python + FastAPI)                    │
│                        Port: 8000                               │
│                                                                 │
│  ┌─────────────────┐  ┌─────────────────┐  ┌────────────────┐  │
│  │ background_     │  │ image_enhancer  │  │ image_filters  │  │
│  │ remover.py      │  │ .py             │  │ .py            │  │
│  │ (AI: rembg)     │  │ (OpenCV)        │  │ (25+ filters)  │  │
│  └─────────────────┘  └─────────────────┘  └────────────────┘  │
│                                                                 │
│  ┌─────────────────┐  ┌─────────────────┐  ┌────────────────┐  │
│  │ human_detector  │  │ object_remover  │  │ watermark_     │  │
│  │ .py             │  │ .py             │  │ remover.py     │  │
│  │ (AI: YOLOv8)    │  │ (AI: LaMa)      │  │ (AI detect)    │  │
│  └─────────────────┘  └─────────────────┘  └────────────────┘  │
│                                                                 │
│  ┌─────────────────┐  ┌─────────────────┐                      │
│  │ media_          │  │ fps_booster.py  │                      │
│  │ downloader.py   │  │ (AI frame       │                      │
│  │ (yt-dlp)        │  │ interpolation)  │                      │
│  └─────────────────┘  └─────────────────┘                      │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🛠️ Hướng dẫn Cài đặt

### 📌 Yêu cầu Hệ thống

- **Python**: 3.9 trở lên
- **Node.js**: 18.x trở lên
- **npm**: 9.x trở lên
- **RAM**: Tối thiểu 8GB (khuyến nghị 16GB cho xử lý video)
- **GPU** (tùy chọn): NVIDIA CUDA hỗ trợ để tăng tốc AI

### Bước 1: Clone hoặc Tải Source Code

```bash
# Nếu sử dụng Git
git clone https://github.com/Lowji1910/MediaTools
cd ChinhAnh
```

### Bước 2: Cài đặt Backend (Python)

```bash
# Di chuyển vào thư mục backend
cd backend

# Tạo virtual environment (khuyến nghị)
python -m venv venv

# Kích hoạt virtual environment
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Cài đặt các dependencies
pip install -r requirements.txt
```

> ⚠️ **Lưu ý**: Cài đặt PyTorch có thể mất thời gian. Nếu có GPU NVIDIA, cài đặt phiên bản CUDA:
> ```bash
> pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
> ```

### Bước 3: Cài đặt API Gateway (Node.js)

```bash
# Mở terminal mới, di chuyển vào thư mục gateway
cd gateway

# Cài đặt dependencies
npm install
```

### Bước 4: Cài đặt Frontend (React)

```bash
# Mở terminal mới, di chuyển vào thư mục frontend
cd frontend

# Cài đặt dependencies
npm install
```

### Bước 5: Cài đặt FFmpeg (Cần thiết cho xử lý video)

**Windows:**
1. Tải FFmpeg từ https://ffmpeg.org/download.html
2. Giải nén và thêm thư mục `bin` vào PATH hệ thống
3. Kiểm tra: `ffmpeg -version`

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install ffmpeg
```

**macOS (Homebrew):**
```bash
brew install ffmpeg
```

---

## 🚀 Hướng dẫn Khởi chạy

### Khởi chạy tất cả Services

Bạn cần mở **3 terminal** riêng biệt:

**Terminal 1 - Backend Python (Port 8000):**
```bash
cd backend
# Kích hoạt venv nếu có
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac

# Khởi chạy server
python main.py
# hoặc
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

**Terminal 2 - API Gateway (Port 3001):**
```bash
cd gateway
npm run dev
# hoặc npm start
```

**Terminal 3 - Frontend (Port 5173):**
```bash
cd frontend
npm run dev
```

### Truy cập Ứng dụng

Sau khi khởi chạy thành công, mở trình duyệt và truy cập:
- **Frontend**: http://localhost:5173
- **API Gateway**: http://localhost:3001
- **Backend API Docs**: http://localhost:8000/docs (Swagger UI)

---

## 📖 Hướng dẫn Sử dụng

### 1. Trang chủ

Khi truy cập ứng dụng, bạn sẽ thấy trang chủ với các công cụ được hiển thị dưới dạng card. Click vào bất kỳ card nào để sử dụng tính năng tương ứng.

### 2. 🖼️ Xử lý Ảnh (`/image-tools`)

#### Cách tải ảnh lên:
- **Kéo thả (Drag & Drop)**: Kéo file ảnh vào vùng upload
- **Click chọn**: Click vào vùng upload để mở file picker
- **Paste (Ctrl+V)**: Copy ảnh và paste trực tiếp
- **Tải từ URL**: Nhập URL ảnh và nhấn Enter

#### Các công cụ xử lý:

| Tab | Chức năng | Cách sử dụng |
|-----|-----------|--------------|
| **Xóa nền** | Tách background | Upload ảnh → Click "Xử lý" → Tải ảnh PNG về |
| **Làm nét** | Sharpen, Denoise, Contrast, Brightness | Chọn operation → Điều chỉnh intensity → Xử lý |
| **Bộ lọc** | 25+ filter effects | Chọn filter → Điều chỉnh intensity → Áp dụng |
| **Nhận diện** | Phát hiện người | Upload ảnh → Xem kết quả đánh dấu |
| **Xóa vật thể** | Inpainting AI | Upload → Vẽ mask lên vùng cần xóa → Xử lý |
| **Xóa Watermark** | Auto detect & remove | Upload ảnh có watermark → Tự động xử lý |

#### Thanh trượt so sánh (Compare Slider):
- Sau khi xử lý, kéo thanh trượt để so sánh ảnh gốc và ảnh đã xử lý
- Click "Tải về" để download kết quả

### 3. 🎬 Video FPS Boost (`/video-tools`)

Tính năng tăng FPS video sử dụng AI frame interpolation:

1. **Upload video**: Kéo thả hoặc click để chọn video (MP4, WebM, MOV, AVI)
2. **Chọn hệ số nhân**:
   - **2x**: Tăng gấp đôi (30→60 FPS hoặc 60→120 FPS)
   - **4x**: Tăng gấp 4 (30→120 FPS)
   - **8x**: Tăng gấp 8 (30→240 FPS)
3. **Click "Bắt đầu xử lý"**: Chờ AI xử lý
4. **Xem preview và tải về**: Sau khi hoàn tất

> ⚠️ **Lưu ý**: Xử lý video tốn nhiều thời gian và tài nguyên. Video càng dài, hệ số nhân càng cao thì thời gian xử lý càng lâu.

### 4. 📥 Tải Media (`/media-download`)

Tải video/audio từ các nền tảng phổ biến:

#### Các nền tảng được hỗ trợ:
- TikTok (không watermark)
- YouTube
- Instagram
- Facebook
- Twitter/X
- SoundCloud
- Spotify (metadata only)

#### Cách sử dụng:

1. **Nhập URL**: Paste link video/audio vào ô input
2. **Lấy thông tin**: Hệ thống tự động fetch thông tin (title, duration, thumbnail)
3. **Chọn định dạng**:
   - **Video**: MP4 với các chất lượng (1080p, 720p, 480p, 360p)
   - **Audio**: MP3
4. **Chọn chất lượng**: Chọn từ dropdown (best, 1080p, 720p...)
5. **Xóa watermark**: Bật/tắt tùy chọn xóa watermark (TikTok)
6. **Click "Tải xuống"**: Chờ download hoàn tất

---

## 🔧 Cấu hình Nâng cao

### Biến môi trường

Tạo file `.env` trong thư mục `gateway`:

```env
PORT=3001
PYTHON_BACKEND=http://localhost:8000
```

### Giới hạn File Upload

- **Kích thước tối đa**: 100MB
- **Định dạng ảnh**: JPEG, PNG, GIF, WebP, BMP
- **Định dạng video**: MP4, WebM, MOV, AVI

### Timeout Settings

- Media download: 10 phút
- Video processing: 10 phút
- Image processing: 2 phút

---

## 🐛 Xử lý Sự cố

### Lỗi thường gặp:

| Lỗi | Nguyên nhân | Giải pháp |
|-----|-------------|-----------|
| `CORS error` | Frontend không kết nối được Gateway | Kiểm tra Gateway đang chạy ở port 3001 |
| `Connection refused` | Backend không chạy | Khởi động backend ở port 8000 |
| `Module not found` | Thiếu dependencies | Chạy lại `pip install -r requirements.txt` |
| `CUDA out of memory` | GPU không đủ bộ nhớ | Giảm kích thước ảnh/video hoặc dùng CPU |
| `FFmpeg not found` | Chưa cài FFmpeg | Cài đặt FFmpeg và thêm vào PATH |

### Kiểm tra Health:

```bash
# Kiểm tra Backend
curl http://localhost:8000/health

# Kiểm tra Gateway
curl http://localhost:3001/health
```

---

## 📁 Cấu trúc Thư mục

```
ChinhAnh/
├── backend/                 # Python FastAPI Backend
│   ├── main.py             # Entry point, API endpoints
│   ├── requirements.txt    # Python dependencies
│   ├── yolov8n.pt         # YOLOv8 model file
│   └── services/           # AI Services
│       ├── background_remover.py
│       ├── image_enhancer.py
│       ├── image_filters.py
│       ├── human_detector.py
│       ├── object_remover.py
│       ├── watermark_remover.py
│       ├── media_downloader.py
│       ├── video_processor.py
│       └── fps_booster.py
│
├── gateway/                # Node.js API Gateway
│   ├── server.js          # Express server, proxy
│   └── package.json       # Node dependencies
│
└── frontend/              # React + Vite Frontend
    ├── src/
    │   ├── App.jsx        # Main app, routing
    │   ├── index.css      # Global styles
    │   ├── pages/         # Page components
    │   │   ├── Home.jsx
    │   │   ├── ImageTools.jsx
    │   │   ├── VideoTools.jsx
    │   │   └── MediaDownload.jsx
    │   └── components/    # Reusable components
    │       ├── DropZone.jsx
    │       ├── FilterPanel.jsx
    │       ├── CompareSlider.jsx
    │       ├── ImageEditor.jsx
    │       └── HumanDetector.jsx
    ├── package.json       # React dependencies
    └── vite.config.js     # Vite config
```

---

## 📝 Thông tin Phiên bản

- **Phiên bản**: 1.0.0
- **Ngày tạo**: Tháng 1/2026
- **Công nghệ chính**:
  - Python 3.9+ với FastAPI
  - Node.js 18+ với Express
  - React 19 với Vite 7
  - AI: rembg, YOLOv8, LaMa, PyTorch

---

## 👥 Liên hệ & Hỗ trợ

Nếu gặp vấn đề hoặc cần hỗ trợ, vui lòng liên hệ qua:
- Email: [email protected]
- GitHub Issues: Tạo issue trong repository

---

**© 2026 MediaTools - AI-Powered Media Processing Platform**
