# Krikbuzz Live – Architecture

## 1. System Overview

Krikbuzz Live is a real-time cricket match centre built using React, Node.js, Express, PostgreSQL, Prisma and WebSockets.

The system provides live scores, ball-by-ball updates, predictions, leaderboard, fan chat and AI-powered features.

## 2. Architecture Diagram

```mermaid
flowchart TD
    A[React + Vite Web Client] 
    B[Express REST API]
    C[WebSocket Hub]
    D[Ball Simulator]
    E[PostgreSQL Database]
    F[Prisma ORM]
    G[Gemini AI]

    A -->|HTTP Requests| B
    A <-->|WebSocket| C
    B --> F
    C --> F
    D --> F
    F --> E
    B --> G
    D -->|Ball Data| C
    D -->|Commentary Generation| G
```

## 3. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Node.js, Express |
| Database | PostgreSQL |
| ORM | Prisma |
| Real-time communication | WebSockets |
| Authentication | JWT, bcryptjs |
| AI | Google Gemini |

## 4. Main Components

### Frontend
- Displays the live scoreboard and recent deliveries.
- Provides prediction and leaderboard pages.
- Supports real-time fan chat.
- Provides an AI assistant for match-related questions.
- Uses responsive layouts for mobile and desktop.

### REST API
Handles authentication, match data, predictions, leaderboard, chat and AI questions.

### WebSocket Hub
- Broadcasts live ball updates to connected clients.
- Supports reconnecting clients using their last received sequence number.
- Sends missed deliveries in sequence before continuing live updates.

### Ball Simulator
- Drives the demo match with ID `demo`.
- Generates deliveries continuously.
- Stores deliveries in PostgreSQL.
- Triggers live updates and AI commentary.

### AI Integration
- Generates ball commentary using ball data.
- Moderates fan chat messages.
- Answers match-related questions using stored match information.

## 5. Data Model

### User
Stores user identity, email, password hash, role and profile image.

### Match
Stores match ID, match name, status and creation time.

### Ball
Stores match ID, sequence number, innings, over, ball number, runs, commentary and creation time.

### Prediction
Stores user ID, match ID, innings, over, selected runs bucket and points.

### ChatMessage
Stores user ID, match ID, message and creation time.

### Relationships

- One user can make multiple predictions.
- One user can send multiple chat messages.
- One match has multiple balls.
- One match has multiple predictions.
- One match has multiple chat messages.
- Each ball belongs to one match.

## 6. API Contract

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/auth/signup` | User registration |
| POST | `/api/auth/login` | User login |
| GET | `/api/matches` | List matches |
| GET | `/api/matches/:id/balls?since=:seq` | Retrieve balls after a sequence |
| POST | `/api/matches/:id/predictions` | Submit prediction |
| GET | `/api/matches/:id/leaderboard` | Retrieve leaderboard |
| POST | `/api/matches/:id/chat` | Send chat message |
| POST | `/api/matches/:id/ask` | Ask match-related questions |
| POST | `/api/matches/:id/simulate` | Admin simulation endpoint |

WebSocket endpoint:

`/ws?matchId=:id&since=:seq`

## 7. Engineering Decisions and Trade-offs

- PostgreSQL provides persistent relational storage for users, matches, balls, predictions and chat.
- Prisma simplifies database queries and schema management.
- JWT provides stateless authentication.
- WebSockets are used for real-time updates instead of repeatedly polling the API.
- The demo simulator avoids dependence on an external cricket data provider.
- Gemini provides AI commentary, moderation and match-related answers.
- Redis pub/sub has not been implemented; the current WebSocket architecture is designed for a single backend instance.

## 8. Current Limitations

- Multi-instance WebSocket scaling with Redis is not implemented.
- Large-scale load testing with 50 or more simultaneous clients has not yet been completed.
- Reconnect replay requires final end-to-end verification.
- The current database Ball model does not contain explicit wicket or legal-delivery fields; these need verification against the scoreboard requirements.

## 9. Future Improvements

- Redis pub/sub for multi-instance WebSocket broadcasting.
- Load testing and performance optimization.
- Explicit wicket and legal-delivery tracking.
- Offline scorecard support and push notifications.
