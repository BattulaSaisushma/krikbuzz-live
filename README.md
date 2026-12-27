# 🏏 Krikbuzz Live

**A Real-Time Cricket Match Centre**

Krikbuzz Live is a full-stack cricket match centre designed to deliver live ball-by-ball updates, match predictions, fan interaction and AI-powered insights in one place.

## ✨ Features

- **Live Match Updates:** Real-time score and ball-by-ball updates using WebSockets.
- **Reconnection Support:** Recover missed deliveries after a network interruption.
- **Match Predictions:** Predict upcoming over scores and earn points.
- **Leaderboard:** Track prediction performance and rankings.
- **Fan Chat:** Real-time chat with message moderation and rate limiting.
- **AI Match Assistant:** Ask questions about match data.
- **AI Commentary:** Ball-based AI-generated commentary.
- **User Profiles:** User authentication and profile management.
- **Demo Simulator:** Simulated cricket matches for testing live functionality.

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Real-time Communication | WebSockets |
| Authentication | JWT, bcryptjs |
| AI Integration | Google Gemini API |

## 📁 Project Structure

```text
krikbuzz-live/
├── client/
│   ├── public/
│   └── src/
├── server/
│   ├── config/
│   ├── middleware/
│   ├── prisma/
│   ├── routes/
│   ├── services/
│   ├── server.js
│   └── websocket.js
└── README.md
```

## ⚙️ Setup and Installation

### Prerequisites

- Node.js
- PostgreSQL
- Git
- Google Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/BattulaSaisushma/krikbuzz-live.git
cd krikbuzz-live
```

### 2. Configure the backend

```bash
cd server
npm install
```

Create a `.env` file inside the server folder:

```env
DATABASE_URL="your_postgresql_connection_string"
JWT_SECRET="your_jwt_secret"
GEMINI_API_KEY="your_gemini_api_key"
```

Configure your PostgreSQL database before starting the backend.

### 3. Start the backend

```bash
node server.js
```

### 4. Start the frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Open the local URL displayed by Vite in your browser.

## 🔐 Security

- Environment variables are excluded from version control.
- Passwords are hashed before storage.
- JWT-based authentication protects secured endpoints.
- Chat messages are moderated and rate-limited.

## 🚀 Project Goal

To build a responsive, real-time cricket experience that combines live match updates, interactive predictions, fan engagement and AI-powered features.

---

**Built as an individual full-stack development project.**
## 📸 Project Screenshots

### 1. Home – Live Cricket Score
![Home Page](home-page.png)

### 2.Recent deliveries
![Recent deliveries](recent-deliveries.png)
### 3. Predictions
![Predictions](predictions.png)

### 4. Leaderboard
![Leaderboard](leaderboard.png)

### 5. Fan Chat
![Fan Chat](fan-chat.png)

### 6. AI Assistant
![AI Assistant](Ask-ai.png)

