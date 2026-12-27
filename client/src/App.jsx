import { useEffect, useRef, useState } from "react";
import "./App.css";
//a comment to confirm deployment
const API =  "https://krikbuzz-live-api-efo0.onrender.com";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [predictionBucket, setPredictionBucket] = useState("0-5");
  const [predictionMessage, setPredictionMessage] = useState("");
  const [predictionData, setPredictionData] = useState(null);

  const [leaderboard, setLeaderboard] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState([]);
  const [chatFeedback, setChatFeedback] = useState("");
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activePage, setActivePage] = useState("home");

  // Profile states
  const [profile, setProfile] = useState(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const lastSeqRef = useRef(0);
  // UPDATE PROFILE
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileMessage("");

    try {
      const response = await fetch(`${API}/api/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editName,
          email: editEmail,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Profile update failed");
      }

      setProfile(data.user);
      setEditName("");
      setEditEmail("");
      setProfileMessage("Profile edited successfully!");
    } catch (error) {
      setProfileMessage(error.message);
    }
  };

  // CHANGE PASSWORD
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMessage("");

    try {
      const response = await fetch(`${API}/api/auth/change-password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Password change failed");
      }

      setPasswordMessage("Password changed successfully!");
      setCurrentPassword("");
      setNewPassword("");
    } catch (error) {
      setPasswordMessage(error.message);
    }
  };

  // Fetch available matches
  useEffect(() => {
    if (!token) return;

    fetch(`${API}/api/matches`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (res) => {
        if (res.status === 401) {
          localStorage.removeItem("token");
          setToken("");
          throw new Error("Session expired. Please log in again.");
        }

        if (!res.ok) {
          throw new Error("Unable to fetch matches");
        }

        return res.json();
      })
      .then((data) => {
        setMatches(data);

        if (data.length > 0) {
          setSelectedMatch(data[0]);
        }
      })
      .catch((err) => setError(err.message));
  }, [token]);

  // Fetch logged-in user's profile
  useEffect(() => {
    if (!token) {
      setProfile(null);
      setEditName("");
      setEditEmail("");
      return;
    }

    fetch(`${API}/api/auth/profile`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Failed to load profile");
        }

        return res.json();
      })
      .then((data) => {
        setProfile(data.user);
        setEditName(data.user.name || "");
        setEditEmail(data.user.email || "");
      })
      .catch((err) => {
        console.error("Profile error:", err);
      });
  }, [token]);

  // Fetch live balls
  useEffect(() => {
    if (!selectedMatch) return;

    fetch(`${API}/api/matches/${selectedMatch.id}/balls?since=0`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error("Failed to load balls");
        }

        return res.json();
      })
      .then((data) => {
  setBalls(data);

  const latestSeq = data.reduce(
    (max, ball) => Math.max(max, ball.seq),
    0
  );

  lastSeqRef.current = Math.max(lastSeqRef.current, latestSeq);
})
.catch((err) => setError(err.message));
  }, [selectedMatch]);

  // WebSocket connection with automatic reconnection
useEffect(() => {
  if (!selectedMatch) return;

  let ws;
  let reconnectTimer;
  let reconnectDelay = 1000;
  let shouldReconnect = true;

  const connectWebSocket = () => {
    if (!shouldReconnect) return;

    const since = lastSeqRef.current;

    ws = new WebSocket(
  `wss://krikbuzz-live-api-efo0.onrender.com/ws?matchId=${selectedMatch.id}&since=${since}`
);
    ws.onopen = () => {
      setConnectionStatus("Live");
      reconnectDelay = 1000;
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === "ball") {
        setBalls((previousBalls) => {
          if (previousBalls.some((ball) => ball.seq === data.seq)) {
            return previousBalls;
          }

          lastSeqRef.current = Math.max(
            lastSeqRef.current,
            data.seq
          );

          return [...previousBalls, data];
        });
      }

      if (data.type === "commentary") {
        setBalls((previousBalls) =>
          previousBalls.map((ball) =>
            ball.seq === data.seq
              ? { ...ball, commentary: data.commentary }
              : ball
          )
        );
      }

      if (data.type === "chat") {
        setChatMessages((previous) => {
          const exists = previous.some(
            (message) => message.id === data.chatMessage.id
          );

          if (exists) return previous;

          return [...previous, data.chatMessage];
        });
      }
    };

    ws.onerror = () => {
      setConnectionStatus("Connection error");
    };

    ws.onclose = () => {
      if (!shouldReconnect) return;

      setConnectionStatus("Reconnecting...");

      reconnectTimer = setTimeout(() => {
        reconnectDelay = Math.min(reconnectDelay * 2, 10000);
        connectWebSocket();
      }, reconnectDelay);
    };
  };

  connectWebSocket();

  return () => {
    shouldReconnect = false;
    clearTimeout(reconnectTimer);

    if (ws) {
      ws.close();
    }
  };
}, [selectedMatch]);

  // Fetch leaderboard
  useEffect(() => {
    if (!selectedMatch) return;

    const fetchLeaderboard = () => {
      fetch(`${API}/api/matches/${selectedMatch.id}/leaderboard`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      })
        .then((res) => {
          if (!res.ok) {
            throw new Error("Failed to load leaderboard");
          }

          return res.json();
        })
        .then(setLeaderboard)
        .catch((err) => setError(err.message));
    };

    fetchLeaderboard();

    const interval = setInterval(fetchLeaderboard, 3000);

    return () => clearInterval(interval);
  }, [selectedMatch]);
  // Fetch chat history whenever the selected match changes
useEffect(() => {
  if (!selectedMatch || !token) return;

  fetch(`${API}/api/matches/${selectedMatch.id}/chat`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
    .then(async (res) => {
      if (!res.ok) {
        throw new Error("Failed to load chat history");
      }

      return res.json();
    })
    .then(setChatMessages)
    .catch((err) => {
      console.error("Chat history error:", err);
    });
}, [selectedMatch, token]);
  // Fetch prediction data from backend
  async function fetchPredictionData() {
    if (!selectedMatch || !token) return;

    try {
      const response = await fetch(
        `${API}/api/matches/${selectedMatch.id}/predictions`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch predictions");
      }

      setPredictionData(data);
    } catch (error) {
      console.error("Prediction data error:", error);
    }
  }

  // Fetch prediction information whenever match changes
  useEffect(() => {
    setPredictionData(null);
    setPredictionMessage("");

    if (selectedMatch && token) {
      fetchPredictionData();
    }
  }, [selectedMatch, token]);

  useEffect(() => {
    if (!selectedMatch || !token) return;

    const interval = setInterval(() => {
      fetchPredictionData();
    }, 3000);

    return () => clearInterval(interval);
  }, [selectedMatch, token]);

  // Authentication
  async function handleAuth(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const endpoint = isSignup ? "signup" : "login";

      const response = await fetch(`${API}/api/auth/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          isSignup ? { name, email, password } : { email, password }
        ),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed");
      }

      localStorage.setItem("token", data.token);
      setToken(data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Check if user already predicted for upcoming over
  const upcoming = predictionData?.upcoming;

  const alreadyPredicted = upcoming
    ? predictionData.history?.some(
        (prediction) =>
          prediction.innings === upcoming.innings &&
          prediction.over === upcoming.displayOver
      )
    : false;

  // Submit prediction
  async function submitPrediction() {
    if (!selectedMatch || !upcoming) return;

    if (alreadyPredicted) {
      setPredictionMessage("You have already predicted for this over.");
      return;
    }

    try {
      const response = await fetch(
        `${API}/api/matches/${selectedMatch.id}/predictions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            innings: upcoming.innings,
            over: upcoming.over,
            bucket: predictionBucket,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Prediction submission failed");
      }

      setPredictionMessage("Prediction submitted successfully!");

      await fetchPredictionData();
    } catch (error) {
      setPredictionMessage(error.message);
      await fetchPredictionData();
    }
  }

  // Send chat message
  async function sendChatMessage() {
    if (!chatInput.trim() || !selectedMatch) return;

    setChatFeedback("");

    try {
      const response = await fetch(
        `${API}/api/matches/${selectedMatch.id}/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            message: chatInput,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 422) {
          setChatInput("");
          setChatFeedback(
            "rejected: This type of message is not accepted. Please keep the chat respectful."
          );
          return;
        }

        throw new Error(data.message || "Failed to send message");
      }

      setChatMessages((previous) => {
  const exists = previous.some(
    (message) => message.id === data.chatMessage.id
  );

  return exists ? previous : [...previous, data.chatMessage];
});
      setChatInput("");
      setChatFeedback("success: Message sent successfully!");
    } catch (error) {
      setChatFeedback(error.message);
    }
  }

  // Ask AI
  async function askMatchQuestion() {
    if (!aiQuestion.trim() || !selectedMatch) return;

    setAiLoading(true);
    setAiAnswer("");

    const question = aiQuestion.trim();
    setAiQuestion("");

    try {
      const response = await fetch(
        `${API}/api/matches/${selectedMatch.id}/ask`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            question,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to get an answer");
      }

      setAiAnswer(data.answer);
    } catch (error) {
      setAiAnswer(error.message);
    } finally {
      setAiLoading(false);
    }
  }

  // Logout
  function logout() {
    localStorage.removeItem("token");
    setToken("");
    setMatches([]);
    setSelectedMatch(null);
    setBalls([]);
    setPredictionData(null);
    setProfile(null);
    setLeaderboard([]);
    setChatMessages([]);
    setError("");
    setProfileMessage("");
    setPasswordMessage("");
  }

  // Login and signup screen
  if (!token) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h1>
            KRIK<span>BUZZ</span>
          </h1>

          <p className="auth-subtitle">Every ball. Every moment.</p>

          <h2>{isSignup ? "Create Account" : "Welcome Back"}</h2>

          <p className="muted">
            {isSignup ? "Join the cricket community" : "Login to continue"}
          </p>

          <form onSubmit={handleAuth}>
            {isSignup && (
              <input
                type="text"
                placeholder="Full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            )}

            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? "Please wait..." : isSignup ? "Sign Up" : "Login"}
            </button>
          </form>

          {error && <p className="error">{error}</p>}

          <p className="switch-auth">
            {isSignup ? "Already have an account?" : "New to Krikbuzz?"}

            <button
              onClick={() => {
                setIsSignup(!isSignup);
                setError("");
              }}
            >
              {isSignup ? "Login" : "Sign Up"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`app ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>
      <aside className={`sidebar ${sidebarOpen ? "expanded" : "collapsed"}`}>
        <button
          className="menu-toggle"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label="Toggle sidebar"
        >
          ☰
        </button>

        <h1 className="brand">
          {sidebarOpen ? (
            <>
              KRIK<span>BUZZ</span>
            </>
          ) : (
            "🏏"
          )}
        </h1>

        <p className="sidebar-label">MAIN MENU</p>

        <button onClick={() => setActivePage("home")} title="Home">
          <span className="nav-icon">⌂</span>
          <span className="nav-text">Home</span>
        </button>

        <button
          onClick={() => setActivePage("predictions")}
          title="Predictions"
        >
          <span className="nav-icon">🎯</span>
          <span className="nav-text">Predictions</span>
        </button>

        <button
          onClick={() => setActivePage("leaderboard")}
          title="Leaderboard"
        >
          <span className="nav-icon">🏆</span>
          <span className="nav-text">Leaderboard</span>
        </button>

        <button onClick={() => setActivePage("chat")} title="Chat">
          <span className="nav-icon">💬</span>
          <span className="nav-text">Chat</span>
        </button>

        <button onClick={() => setActivePage("ask-ai")} title="Ask AI">
          <span className="nav-icon">🤖</span>
          <span className="nav-text">Ask AI</span>
        </button>

        <button onClick={() => setActivePage("profile")} title="My Profile">
          <span className="nav-icon">👤</span>
          <span className="nav-text">My Profile</span>
        </button>

        <div className="sidebar-bottom">
          <p>Cricket. Connected.</p>

          <button title="Logout" onClick={logout}>
            <span className="nav-icon">↪</span>
            <span className="nav-text">Logout</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">YOUR CRICKET CENTRE</p>

            <h2>
              {selectedMatch
                ? selectedMatch.name
                : "Welcome to Krikbuzz Live"}
            </h2>
          </div>

          <span className="live-label">● LIVE</span>
        </header>

        {/* PREDICTIONS PAGE */}
        {activePage === "predictions" && (
          <section className="page-content predictions-page">
            <h2>🎯 Match Predictions</h2>
            <p>Predict the runs scored in the upcoming over.</p>

            <div className="prediction-main-grid">
              <div className="content-panel upcoming-panel">
                <div className="upcoming-heading">
                  <div>
                    <h3>Upcoming Over</h3>

                    {upcoming ? (
                      <h1>
                        {upcoming.displayOver}
                        {upcoming.displayOver === 1
                          ? "st"
                          : upcoming.displayOver === 2
                            ? "nd"
                            : upcoming.displayOver === 3
                              ? "rd"
                              : "th"}{" "}
                        Over
                      </h1>
                    ) : (
                      <p>Loading upcoming over...</p>
                    )}
                  </div>

                  {upcoming && (
                    <span className="over-status">
                      {alreadyPredicted ? "SUBMITTED" : "OPEN"}
                    </span>
                  )}
                </div>

                {upcoming && (
                  <>
                    <p className="innings-label">
                      Innings {upcoming.innings} batting
                    </p>

                    <p className="prediction-note">
                      Prediction closes when the over begins.
                    </p>
                  </>
                )}

                <h3>Expected Runs</h3>

                <div className="prediction-options">
                  {["0-5", "6-10", "11+"].map((option) => (
                    <button
                      key={option}
                      className={
                        predictionBucket === option ? "selected" : ""
                      }
                      onClick={() => setPredictionBucket(option)}
                      disabled={alreadyPredicted}
                    >
                      <strong>{option}</strong>
                      <span>Runs</span>
                    </button>
                  ))}
                </div>

                <p className="prediction-instruction">
                  You can submit only one prediction per over.
                </p>

                <button
                  className="submit-prediction-btn"
                  onClick={submitPrediction}
                  disabled={!selectedMatch || !upcoming || alreadyPredicted}
                >
                  {alreadyPredicted
                    ? "Prediction Submitted"
                    : "Submit Prediction"}
                </button>

                {predictionMessage && (
                  <p className="prediction-message">{predictionMessage}</p>
                )}
              </div>

              <div className="content-panel history-panel">
                <h3>Prediction History</h3>

                {!predictionData ? (
                  <p>Loading prediction history...</p>
                ) : predictionData.history.length === 0 ? (
                  <p className="empty-history">
                    Your previous predictions will appear here.
                  </p>
                ) : (
                  <div className="prediction-table-wrapper">
                    <table className="prediction-history-table">
                      <thead>
                        <tr>
                          <th>Over</th>
                          <th>Prediction</th>
                          <th>Actual</th>
                          <th>Points</th>
                        </tr>
                      </thead>

                      <tbody>
                        {predictionData.history.map((item) => (
                          <tr key={item.id}>
                            <td>{item.over}</td>
                            <td>{item.bucket}</td>
                            <td>
                              {item.actualRuns === null
                                ? "Pending"
                                : item.actualRuns}
                            </td>
                            <td>
                              {item.points === null
                                ? "Pending"
                                : item.points}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="content-panel performance-panel">
              <h3>Your Performance</h3>

              <div className="prediction-stat-grid">
                <div className="prediction-stat-card">
                  <h1>{predictionData?.performance?.correct ?? 0}</h1>
                  <p>Correct Predictions</p>
                </div>

                <div className="prediction-stat-card">
                  <h1>{predictionData?.performance?.incorrect ?? 0}</h1>
                  <p>Incorrect Predictions</p>
                </div>

                <div className="prediction-stat-card">
                  <h1>{predictionData?.performance?.pointsEarned ?? 0}</h1>
                  <p>Points Earned</p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* LEADERBOARD PAGE */}
        {activePage === "leaderboard" && (
          <section className="page-content leaderboard-page">
            <h2>🏆 Leaderboard</h2>
            <p>Compete with other cricket fans and earn points!</p>

            <div className="top-players">
              {leaderboard.slice(0, 3).map((player) => (
                <div className="content-panel top-player" key={player.userId}>
                  <h3>
                    {player.rank === 1
                      ? "🥇"
                      : player.rank === 2
                        ? "🥈"
                        : "🥉"}
                  </h3>

                  <h2>{player.name}</h2>
                  <p>{player.points} Points</p>
                </div>
              ))}
            </div>

            <div className="content-panel">
              <h3>Complete Rankings</h3>

              {leaderboard.length === 0 ? (
                <p>No rankings available yet.</p>
              ) : (
                <table className="ranking-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Username</th>
                      <th>Points</th>
                    </tr>
                  </thead>

                  <tbody>
                    {leaderboard.map((player) => (
                      <tr key={player.userId}>
                        <td>#{player.rank}</td>
                        <td>{player.name}</td>
                        <td>{player.points}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}

        {/* CHAT PAGE */}
        {activePage === "chat" && (
          <section className="page-content chat-page">
            <h2>💬 Fan Chat</h2>
            <p>Connect with other cricket fans during the match.</p>

            <div className="content-panel">
              <h3>Live Match Discussion</h3>

              <div className="chat-messages">
                {chatMessages.length === 0 ? (
                  <p>No messages yet. Start the conversation!</p>
                ) : (
                  chatMessages.map((message) => (
                    <div className="chat-message" key={message.id}>
                      <strong>{message.user?.name || "Fan"}</strong>
                      <p>{message.message}</p>

                      <small>
                        {message.createdAt
                          ? new Date(message.createdAt).toLocaleTimeString()
                          : ""}
                      </small>
                    </div>
                  ))
                )}
              </div>

              <div className="chat-input-area">
                <input
  type="text"
  placeholder="Write a message..."
  value={chatInput}
  onChange={(e) => setChatInput(e.target.value)}
  onKeyDown={(e) => {
    if (e.key === "Enter" && chatInput.trim()) {
      e.preventDefault();
      sendChatMessage();
    }
  }}
/>

                <button
                  onClick={sendChatMessage}
                  disabled={!chatInput.trim() || !selectedMatch}
                >
                  Send
                </button>
              </div>

              {chatFeedback && (
                <p
                  className={`chat-feedback ${
                    chatFeedback.startsWith("rejected:")
                      ? "rejected"
                      : chatFeedback.startsWith("success:")
                        ? "success"
                        : "rejected"
                  }`}
                >
                  {chatFeedback
                    .replace("rejected: ", "")
                    .replace("success: ", "")}
                </p>
              )}
            </div>
          </section>
        )}

        {/* ASK AI PAGE */}
        {activePage === "ask-ai" && (
          <section className="page-content ask-ai-page">
            <h2>🤖 Ask the Match AI</h2>
            <p>Get answers based on the current live match.</p>

            <div className="content-panel">
              <h3>Ask your question</h3>

              <div className="suggested-questions">
                <button
                  onClick={() =>
                    setAiQuestion("How many runs have been scored?")
                  }
                >
                  Total runs scored?
                </button>

                <button
                  onClick={() => setAiQuestion("Who is leading the match?")}
                >
                  Match situation?
                </button>

                <button
                  onClick={() =>
                    setAiQuestion("Summarize the recent deliveries.")
                  }
                >
                  Recent deliveries?
                </button>
              </div>

              <div className="ai-input-area">
                <input
                  type="text"
                  placeholder="Ask anything about this match..."
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                />

                <button
                  onClick={askMatchQuestion}
                  disabled={
                    aiLoading || !aiQuestion.trim() || !selectedMatch
                  }
                >
                  {aiLoading ? "Thinking..." : "Ask AI"}
                </button>
              </div>

              {aiAnswer && (
                <div className="ai-answer">
                  <h4>AI Answer</h4>
                  <p>{aiAnswer}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* PROFILE PAGE */}
        {activePage === "profile" && (
          <section className="page-content profile-page">
            <h2>👤 My Profile</h2>
            <p>Manage your Krikbuzz account.</p>

            {/* Profile Information */}
            <div className="content-panel profile-card">
              <div className="profile-avatar">👤</div>

              <h2>{profile?.name || "Loading..."}</h2>
              <p>{profile?.email || "Loading..."}</p>

              <span className="profile-role">
                {profile?.role || "Fan"}
              </span>
            </div>

            {/* My Performance */}
            <div className="content-panel">
              <h3>My Performance</h3>

              <div className="prediction-stat-grid">
                <div className="prediction-stat-card">
                  <h1>
                    {predictionData?.performance?.pointsEarned ?? 0}
                  </h1>
                  <p>Points Earned</p>
                </div>

                <div className="prediction-stat-card">
                  <h1>
                    {predictionData?.performance?.correct ?? 0}
                  </h1>
                  <p>Correct Predictions</p>
                </div>

                <div className="prediction-stat-card">
                  <h1>
                    {leaderboard.find(
                      (player) => player.userId === profile?.id
                    )?.rank ?? "—"}
                  </h1>
                  <p>Current Rank</p>
                </div>
              </div>
            </div>

            {/* Recent Prediction Activity */}
            <div className="content-panel">
              <h3>Recent Prediction Activity</h3>

              {!predictionData ? (
                <p>Loading prediction activity...</p>
              ) : predictionData.history.length === 0 ? (
                <p>
                  No predictions made yet. Start predicting to see your
                  activity!
                </p>
              ) : (
                <div className="prediction-table-wrapper">
                  <table className="prediction-history-table">
                    <thead>
                      <tr>
                        <th>Over</th>
                        <th>Prediction</th>
                        <th>Actual Runs</th>
                        <th>Points</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {predictionData.history.slice(0, 5).map((item) => (
                        <tr key={item.id}>
                          <td>{item.over}</td>
                          <td>{item.bucket}</td>
                          <td>
                            {item.actualRuns === null
                              ? "Pending"
                              : item.actualRuns}
                          </td>
                          <td>
                            {item.points === null
                              ? "Pending"
                              : item.points}
                          </td>
                          <td>
                            {item.status === "completed"
                              ? "Completed"
                              : "Pending"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* ACCOUNT SETTINGS */}
            <div className="content-panel">
              <h3>Account Settings</h3>

              {/* EDIT PROFILE */}
              <h4>Edit Profile</h4>

              <form onSubmit={handleUpdateProfile}>
                <input
                  type="text"
                  placeholder="Enter your name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />

                <input
                  type="email"
                  placeholder="Enter your email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  required
                />

                <button type="submit">Save Profile</button>
              </form>

              {profileMessage && (
                <p className="success-message">{profileMessage}</p>
              )}

              <hr />

              {/* CHANGE PASSWORD */}
              <h4>Change Password</h4>

              <form onSubmit={handleChangePassword}>
                <input
                  type="password"
                  placeholder="Current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />

                <input
                  type="password"
                  placeholder="New password (minimum 8 characters)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={8}
                  required
                />

                <button type="submit">Change Password</button>
              </form>

              {passwordMessage && (
                <p className="success-message">{passwordMessage}</p>
              )}

              <hr />

              <button onClick={logout}>Logout</button>
            </div>
          </section>
        )}

        {/* HOME PAGE */}
{activePage === "home" && (
  <>
    {!selectedMatch ? (
      <section className="matches-section">
        <h2>Live Matches</h2>
        <p className="section-subtitle">
          Choose a match to enter the live match centre.
        </p>

        {error && <p className="error">{error}</p>}

        {matches.length === 0 && <p>No matches available.</p>}

        <div className="match-list">
          {matches.map((match) => (
            <article className="match-card" key={match.id}>
              <span className="live-label">● {match.status}</span>
              <h3>{match.name}</h3>

              <button
                onClick={() => {
                  setSelectedMatch(match);
                  setBalls([]);
                  setChatMessages([]);
                  setPredictionMessage("");
                  setPredictionData(null);
                  setError("");
                }}
              >
                View Match →
              </button>
            </article>
          ))}
        </div>
      </section>
    ) : (
      <>
      {/* CRICKET STADIUM HERO */}
<section className="cricket-hero">
  <div className="cricket-hero-content">
    <p>WELCOME TO KRIKBUZZ LIVE</p>
    <h1>Feel Every Ball.<br />Live Every Moment.</h1>
    <span>Your Match. Your Passion. Your Cricket Centre.</span>
  </div>
</section>

{/* LIVE SCORECARD */}
<section className="content-panel home-scorecard">
  <div className="home-section-heading">
    <div>
      <p className="eyebrow">LIVE MATCH CENTRE</p>
      <h2>{selectedMatch.name}</h2>
    </div>

    <span className="live-label">
      ● {selectedMatch.status?.toUpperCase() || "LIVE"}
    </span>
  </div>

  <div className="scorecard-main">
    <h1>
      {balls.reduce(
        (total, ball) => total + ball.runs,
        0
      )}
      <span> Runs</span>
    </h1>

    <p>
      {balls.length > 0
        ? `${balls[balls.length - 1].over + 1}.${balls[balls.length - 1].ball}`
        : "0.0"}{" "}
      Overs
    </p>
  </div>

  <div className="score-stats">
    <div className="stat-box">
      <strong>
        {balls.length
          ? (
              balls.reduce(
                (total, ball) => total + ball.runs,
                0
              ) /
              (balls.length / 6)
            ).toFixed(2)
          : "0.00"}
      </strong>
      <span>Run Rate</span>
    </div>

    <div className="stat-box">
      <strong>{balls.length}</strong>
      <span>Deliveries</span>
    </div>

    <div className="stat-box">
      <strong>{balls.length ? "1st" : "—"}</strong>
      <span>Innings</span>
    </div>
  </div>

  <div className="connection-status">
    <span>● {connectionStatus}</span>
  </div>
</section>

        {/* RECENT DELIVERIES */}
        <section className="content-panel home-deliveries">
          <div className="home-section-heading">
            <div>
              <p className="eyebrow">BALL BY BALL</p>
              <h2>Recent Deliveries</h2>
            </div>

            <span className="delivery-count">
              {balls.length} balls
            </span>
          </div>

          {balls.length === 0 ? (
            <p>Waiting for deliveries...</p>
          ) : (
            <div className="delivery-list">
              {balls.slice(-12).reverse().map((ball) => (
                <article className="ball-item" key={ball.id}>
                  <div>
                    <strong>
                      {ball.over + 1}.{ball.ball}
                    </strong>
                    <span className="delivery-runs">
                      {ball.runs} {ball.runs === 1 ? "run" : "runs"}
                    </span>
                  </div>

                  <p>
                    {ball.commentary || "Commentary pending..."}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* LATEST COMMENTARY */}
        <section className="content-panel home-commentary">
          <p className="eyebrow">MATCH UPDATES</p>
          <h2>🎙️ Latest Commentary</h2>

          {balls.length === 0 ? (
            <p>Commentary will appear when the match begins.</p>
          ) : (
            <p>
              {[...balls]
                .reverse()
                .find((ball) => ball.commentary)?.commentary ||
                "Waiting for commentary..."}
            </p>
          )}
        </section>
      </>
    )}
  </>
)}
      </main>
    </div>
  );
}

export default App;
