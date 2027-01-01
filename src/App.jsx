import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  ArrowRight,
  LogOut,
  GraduationCap,
  LayoutDashboard,
  Library,
  Plus,
  Search,
  Trash2,
  X,
  BookMarked,
  TrendingUp,
  CheckCircle2,
  Clock3,
  Languages,
  CalendarDays,
  Moon,
  Sun,
  Settings
} from "lucide-react";

import {
  registerWithEmail,
  loginWithEmail,
  loginWithGoogle,
  logout,
  observeAuthState
} from "./services/auth";

import {
  addVocabularyWord,
  subscribeToVocabulary,
  deleteVocabularyWord,
  recordVocabularyReview
} from "./services/firestore";

import { getBannerUrl } from "./services/userProfile";
import { auth } from "./services/firebase";
import ReviewPage from "./ReviewPage";
import ProfilePage from "./ProfilePage";
import "./App.css";

function App() {
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("lexilearn-theme") === "dark"
  );

  const [bannerURL, setBannerURL] = useState("");
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [words, setWords] = useState([]);
  const [wordsLoading, setWordsLoading] = useState(true);
  const [wordsError, setWordsError] = useState("");

  const [activePage, setActivePage] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  const [english, setEnglish] = useState("");
  const [translation, setTranslation] = useState("");
  const [example, setExample] = useState("");
  const [savingWord, setSavingWord] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Save the selected theme
  useEffect(() => {
    localStorage.setItem(
      "lexilearn-theme",
      darkMode ? "dark" : "light"
    );
  }, [darkMode]);

  // Check authentication
  useEffect(() => {
    const unsubscribe = observeAuthState((currentUser) => {
      setUser(currentUser);
      setCheckingAuth(false);
    });

    return unsubscribe;
  }, []);

  // Load vocabulary
  useEffect(() => {
    if (!user) {
      setWords([]);
      setWordsLoading(false);
      return;
    }

    let active = true;
    let unsubscribe = null;

    setWordsLoading(true);
    setWordsError("");

    subscribeToVocabulary(
      (updatedWords) => {
        if (active) {
          setWords(updatedWords);
          setWordsLoading(false);
        }
      },
      (subscriptionError) => {
        if (active) {
          setWordsError(subscriptionError.message);
          setWordsLoading(false);
        }
      }
    )
      .then((stopListening) => {
        if (active) {
          unsubscribe = stopListening;
        } else {
          stopListening();
        }
      })
      .catch((subscriptionError) => {
        if (active) {
          setWordsError(subscriptionError.message);
          setWordsLoading(false);
        }
      });

    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, [user]);

  // Load profile banner early + preload into browser cache
  useEffect(() => {
    if (!user) {
      setBannerURL("");
      return;
    }

    let active = true;

    getBannerUrl()
      .then((url) => {
        if (!active || !url) return;
        setBannerURL(url);

        // Preload image so it doesn't flicker when Profile opens
        const img = new Image();
        img.src = url;
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [user]);

  // Calculate statistics
  const statistics = useMemo(() => {
    const now = new Date();

    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const startOfTomorrow = new Date(startOfToday);
    startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);

    const startOfDayAfterTomorrow = new Date(startOfTomorrow);
    startOfDayAfterTomorrow.setDate(
      startOfDayAfterTomorrow.getDate() + 1
    );

    const learningWords = words.filter(
      (word) => word.status !== "learned"
    );

    const dueToday = learningWords.filter((word) => {
      if (!word.nextReviewAt) return true;

      return word.nextReviewAt.toDate() < startOfTomorrow;
    }).length;

    const dueTomorrow = learningWords.filter((word) => {
      if (!word.nextReviewAt) return false;

      const reviewDate = word.nextReviewAt.toDate();

      return (
        reviewDate >= startOfTomorrow &&
        reviewDate < startOfDayAfterTomorrow
      );
    }).length;

    const learned = words.filter(
      (word) => word.status === "learned"
    ).length;

    return {
      total: words.length,
      learning: learningWords.length,
      learned,
      dueToday,
      dueTomorrow
    };
  }, [words]);

  // Search vocabulary
  const filteredWords = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return words;

    return words.filter((word) =>
      [word.english, word.translation, word.example]
        .some((value) =>
          (value || "").toLowerCase().includes(term)
        )
    );
  }, [words, search]);

  // Error messages
  function getErrorMessage(error) {
    const messages = {
      "auth/email-already-in-use": "This email is already registered.",
      "auth/invalid-email": "Please enter a valid email address.",
      "auth/weak-password": "Password must contain at least 6 characters.",
      "auth/user-not-found": "No account found with this email.",
      "auth/wrong-password": "Incorrect email or password.",
      "auth/invalid-credential": "Incorrect email or password.",
      "auth/popup-closed-by-user": "Google sign-in was cancelled.",
      "auth/popup-blocked": "Your browser blocked the Google sign-in window.",
      "auth/unauthorized-domain": "This domain is not authorized in Firebase."
    };

    return messages[error.code] ||
      error.message ||
      "Something went wrong. Please try again.";
  }

  // Email registration and login
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isRegister) {
        if (!name.trim()) {
          throw new Error("Please enter your name.");
        }

        await registerWithEmail(name, email, password);
      } else {
        await loginWithEmail(email, password);
      }
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  // Google login
  async function handleGoogleLogin() {
    setError("");
    setLoading(true);

    try {
      await loginWithGoogle();
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  // Logout
  async function handleLogout() {
    try {
      await logout();
    } catch (error) {
      setError(getErrorMessage(error));
    }
  }

  // Add vocabulary word
  async function handleAddWord(event) {
    event.preventDefault();
    setFormError("");
    setSuccessMessage("");

    if (!english.trim() || !translation.trim()) {
      setFormError(
        "Please enter both the English word and its translation."
      );
      return;
    }

    const newWord = {
      english,
      translation,
      example
    };

    setSavingWord(true);

    setShowAddForm(false);
    setSuccessMessage("Your word is being saved...");

    setEnglish("");
    setTranslation("");
    setExample("");

    try {
      await addVocabularyWord(newWord);

      setSuccessMessage("Your word has been added successfully.");
    } catch (error) {
      setEnglish(newWord.english);
      setTranslation(newWord.translation);
      setExample(newWord.example);

      setShowAddForm(true);
      setFormError(error.message || "Unable to save this word.");
      setSuccessMessage("");
    } finally {
      setSavingWord(false);
    }
  }

  // Delete vocabulary word
  async function handleDeleteWord(wordId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this word?"
    );

    if (!confirmed) return;

    try {
      await deleteVocabularyWord(wordId);
      setSuccessMessage("Word deleted successfully.");
    } catch (error) {
      setWordsError(error.message || "Unable to delete this word.");
    }
  }

  // Review vocabulary word
  async function handleReview(wordId, isCorrect) {
    return recordVocabularyReview(wordId, isCorrect);
  }

  // Open add-word form
  function openAddForm() {
    if (savingWord) return;

    setFormError("");
    setSuccessMessage("");
    setShowAddForm(true);
  }

  // Format dates
  function formatDate(timestamp) {
    if (!timestamp?.toDate) return "Just added";

    return timestamp.toDate().toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  // Authentication loading screen
  if (checkingAuth) {
    return (
      <div className="loading-screen">
        <div className="loading-logo">
          <BookOpen size={30} />
        </div>
        <p>Loading LexiLearn...</p>
      </div>
    );
  }

  // Main application
  if (user) {
    const firstName = (
      user.displayName || user.email || "Student"
    ).split(" ")[0];

    return (
      <div className={`app-shell ${darkMode ? "dark-mode" : ""}`}>
        <aside className="sidebar">
          <div className="sidebar-brand">
            <div className="brand-icon">
              <BookOpen size={23} />
            </div>
            <span>LexiLearn</span>
          </div>

          <div className="sidebar-section-label">MENU</div>

          <nav className="sidebar-nav">
            <button
              className={
                activePage === "dashboard"
                  ? "nav-item active"
                  : "nav-item"
              }
              onClick={() => setActivePage("dashboard")}
            >
              <LayoutDashboard size={19} />
              Dashboard
            </button>

            <button
              className={
                activePage === "vocabulary"
                  ? "nav-item active"
                  : "nav-item"
              }
              onClick={() => setActivePage("vocabulary")}
            >
              <Library size={19} />
              My vocabulary
              <span className="nav-count">
                {statistics.total}
              </span>
            </button>

            <button
              className={
                activePage === "review"
                  ? "nav-item active"
                  : "nav-item"
              }
              onClick={() => setActivePage("review")}
            >
              <Languages size={19} />
              Review
              <span className="nav-count">
                {statistics.dueToday}
              </span>
            </button>

            <button
              className={
                activePage === "profile"
                  ? "nav-item active"
                  : "nav-item"
              }
              onClick={() => setActivePage("profile")}
            >
              <Settings size={19} />
              Profile
            </button>
          </nav>

          <div className="sidebar-bottom">
            <div className="sidebar-user">
              <div className="user-avatar">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt="avatar"
                    className="user-avatar-img"
                  />
                ) : (
                  (user.displayName || user.email || "U")[0].toUpperCase()
                )}
              </div>

              <div className="sidebar-user-info">
                <strong>{user.displayName || "Student"}</strong>
                <span>{user.email}</span>
              </div>
            </div>

            <button
              className="sidebar-logout"
              onClick={handleLogout}
            >
              <LogOut size={18} />
              Log out
            </button>
          </div>
        </aside>

        <main className="main-area">
          <header className="topbar">
            <div className="topbar-brand">
              <div className="brand-icon">
                <BookOpen size={21} />
              </div>
              <span>LexiLearn</span>
            </div>

            <div className="topbar-right">
              <span className="topbar-greeting">
                Welcome, {firstName}
              </span>

              <button
                className="theme-toggle"
                onClick={() => setDarkMode((previous) => !previous)}
                aria-label={
                  darkMode ? "Switch to light mode" : "Switch to dark mode"
                }
                title={darkMode ? "Light mode" : "Dark mode"}
              >
                {darkMode ? <Sun size={19} /> : <Moon size={19} />}
              </button>

              <div className="user-avatar small">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt="avatar"
                    className="user-avatar-img"
                  />
                ) : (
                  (user.displayName || user.email || "U")[0].toUpperCase()
                )}
              </div>

              <button
                className="mobile-logout"
                onClick={handleLogout}
                aria-label="Log out"
              >
                <LogOut size={19} />
              </button>
            </div>
          </header>

          <div className="page-content">
            {activePage === "dashboard" ? (
              <>
                <section className="page-heading">
                  <div>
                    <span className="eyebrow">
                      YOUR LEARNING SPACE
                    </span>
                    <h1>Welcome back, {firstName}!</h1>
                    <p>
                      Build your vocabulary one word at a time.
                    </p>
                  </div>

                  <button
                    className="primary-button add-main-button"
                    onClick={openAddForm}
                  >
                    <Plus size={19} />
                    Add new word
                  </button>
                </section>

                <section className="stats-grid">
                  <div className="stat-card">
                    <div className="stat-icon purple">
                      <BookMarked size={22} />
                    </div>
                    <span className="stat-label">
                      Total vocabulary
                    </span>
                    <strong>{statistics.total}</strong>
                    <span className="stat-note">
                      Words in your collection
                    </span>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon orange">
                      <Clock3 size={22} />
                    </div>
                    <span className="stat-label">
                      Due today
                    </span>
                    <strong>{statistics.dueToday}</strong>
                    <span className="stat-note">
                      Words ready for revision
                    </span>
                    <button
                      className="text-button"
                      onClick={() => setActivePage("review")}
                    >
                      Start reviewing <ArrowRight size={16} />
                    </button>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon purple">
                      <CalendarDays size={22} />
                    </div>
                    <span className="stat-label">
                      Due tomorrow
                    </span>
                    <strong>{statistics.dueTomorrow}</strong>
                    <span className="stat-note">
                      Words scheduled for tomorrow
                    </span>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon orange">
                      <Clock3 size={22} />
                    </div>
                    <span className="stat-label">
                      Learning
                    </span>
                    <strong>{statistics.learning}</strong>
                    <span className="stat-note">
                      Words in progress
                    </span>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon green">
                      <CheckCircle2 size={22} />
                    </div>
                    <span className="stat-label">
                      Learned
                    </span>
                    <strong>{statistics.learned}</strong>
                    <span className="stat-note">
                      Words mastered
                    </span>
                  </div>
                </section>

                <section className="content-card">
                  <div className="section-heading">
                    <div>
                      <h2>Recently added words</h2>
                      <p>Your latest vocabulary entries</p>
                    </div>

                    <button
                      className="text-button"
                      onClick={() => setActivePage("vocabulary")}
                    >
                      View all <ArrowRight size={16} />
                    </button>
                  </div>

                  {wordsLoading ? (
                    <div className="empty-state">
                      Loading your vocabulary...
                    </div>
                  ) : wordsError ? (
                    <div className="error-message">
                      {wordsError}
                    </div>
                  ) : words.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-icon">
                        <BookOpen size={28} />
                      </div>
                      <h3>
                        Your vocabulary collection is empty
                      </h3>
                      <p>
                        Add your first English word and its
                        translation to get started.
                      </p>
                      <button
                        className="primary-button"
                        onClick={openAddForm}
                      >
                        <Plus size={18} />
                        Add your first word
                      </button>
                    </div>
                  ) : (
                    <div className="word-list">
                      {words.slice(0, 5).map((word) => (
                        <WordRow
                          key={word.id}
                          word={word}
                          formatDate={formatDate}
                          onDelete={handleDeleteWord}
                        />
                      ))}
                    </div>
                  )}
                </section>

                <section className="learning-tip">
                  <div className="tip-icon">
                    <TrendingUp size={22} />
                  </div>
                  <div>
                    <strong>
                      Small steps, lasting progress
                    </strong>
                    <p>
                      Consistent practice is the key to remembering
                      new vocabulary.
                    </p>
                  </div>
                </section>
              </>
            ) : activePage === "review" ? (
              <ReviewPage
                words={words}
                onReview={handleReview}
                loading={wordsLoading}
              />
            ) : activePage === "profile" ? (
              <ProfilePage
                user={user}
                onLogout={handleLogout}
                onProfileUpdate={() => setUser({ ...auth.currentUser })}
                bannerURL={bannerURL}
                onBannerChange={setBannerURL}
              />
            ) : (
              <>
                <section className="page-heading">
                  <div>
                    <span className="eyebrow">
                      YOUR PERSONAL COLLECTION
                    </span>
                    <h1>My vocabulary</h1>
                    <p>
                      Manage all the words you've added.
                    </p>
                  </div>

                  <button
                    className="primary-button add-main-button"
                    onClick={openAddForm}
                  >
                    <Plus size={19} />
                    Add new word
                  </button>
                </section>

                <section className="content-card vocabulary-card">
                  <div className="vocabulary-toolbar">
                    <div>
                      <h2>
                        All words{" "}
                        <span className="word-total">
                          {statistics.total}
                        </span>
                      </h2>
                      <p>
                        Search and manage your vocabulary
                      </p>
                    </div>

                    <div className="search-box">
                      <Search size={18} />

                      <input
                        type="search"
                        placeholder="Search words or translations..."
                        value={search}
                        onChange={(event) =>
                          setSearch(event.target.value)
                        }
                      />

                      {search && (
                        <button
                          onClick={() => setSearch("")}
                          aria-label="Clear search"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                  </div>

                  {wordsLoading ? (
                    <div className="empty-state">
                      Loading your vocabulary...
                    </div>
                  ) : wordsError ? (
                    <div className="error-message">
                      {wordsError}
                    </div>
                  ) : filteredWords.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-icon">
                        <Search size={27} />
                      </div>

                      <h3>
                        {search
                          ? "No matching words found"
                          : "No words yet"}
                      </h3>

                      <p>
                        {search
                          ? "Try another search term."
                          : "Add your first word to start building your collection."}
                      </p>

                      {!search && (
                        <button
                          className="primary-button"
                          onClick={openAddForm}
                        >
                          <Plus size={18} />
                          Add new word
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="word-list">
                      {filteredWords.map((word) => (
                        <WordRow
                          key={word.id}
                          word={word}
                          formatDate={formatDate}
                          onDelete={handleDeleteWord}
                        />
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}

            {successMessage && (
              <div className="success-message">
                <CheckCircle2 size={17} />
                {successMessage}

                <button
                  onClick={() => setSuccessMessage("")}
                  aria-label="Dismiss"
                >
                  <X size={16} />
                </button>
              </div>
            )}
          </div>
        </main>

        {showAddForm && (
          <div
            className="modal-backdrop"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setShowAddForm(false);
              }
            }}
          >
            <section className="add-modal">
              <div className="modal-heading">
                <div>
                  <span className="eyebrow">
                    GROW YOUR VOCABULARY
                  </span>
                  <h2>Add a new word</h2>
                  <p>Enter a word and its meaning.</p>
                </div>

                <button
                  className="modal-close"
                  onClick={() => setShowAddForm(false)}
                  aria-label="Close"
                >
                  <X size={21} />
                </button>
              </div>

              <form onSubmit={handleAddWord}>
                <div className="form-field">
                  <label htmlFor="english-word">
                    English word
                  </label>
                  <input
                    id="english-word"
                    className="plain-input"
                    type="text"
                    placeholder="e.g. resilient"
                    value={english}
                    onChange={(event) =>
                      setEnglish(event.target.value)
                    }
                    autoFocus
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="word-translation">
                    Translation / meaning
                  </label>
                  <input
                    id="word-translation"
                    className="plain-input"
                    type="text"
                    placeholder="Enter your translation"
                    value={translation}
                    onChange={(event) =>
                      setTranslation(event.target.value)
                    }
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="word-example">
                    Example sentence{" "}
                    <span className="optional-label">
                      OPTIONAL
                    </span>
                  </label>
                  <textarea
                    id="word-example"
                    className="plain-input example-input"
                    placeholder="Write a sentence using this word..."
                    value={example}
                    onChange={(event) =>
                      setExample(event.target.value)
                    }
                    rows={3}
                  />
                </div>

                {formError && (
                  <div className="error-message">
                    {formError}
                  </div>
                )}

                <div className="modal-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setShowAddForm(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="primary-button"
                    disabled={savingWord}
                  >
                    {savingWord
                      ? "Saving..."
                      : (
                        <>
                          <Plus size={18} />
                          Save word
                        </>
                      )}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    );
  }

  // Login and registration page
  return (
    <div className="auth-page">
      <div className="auth-decoration decoration-one"></div>
      <div className="auth-decoration decoration-two"></div>

      <main className="auth-container">
        <section className="auth-brand">
          <div className="brand-icon large">
            <BookOpen size={30} />
          </div>

          <h1>LexiLearn</h1>

          <p className="brand-tagline">
            Learn words. Remember forever.
          </p>

          <div className="brand-message">
            <div className="message-icon">
              <GraduationCap size={25} />
            </div>

            <h2>
              Build your vocabulary, one day at a time.
            </h2>

            <p>
              Make learning new words a daily habit with a smarter
              revision system.
            </p>
          </div>

          <div className="brand-footer">
            SMART LEARNING. LASTING KNOWLEDGE.
          </div>
        </section>

        <section className="auth-panel">
          <div className="auth-form-wrapper">
            <div className="mobile-brand">
              <div className="brand-icon">
                <BookOpen size={23} />
              </div>
              <span>LexiLearn</span>
            </div>

            <div className="form-heading">
              <span className="form-eyebrow">
                {isRegister ? "GET STARTED" : "WELCOME BACK"}
              </span>

              <h2>
                {isRegister
                  ? "Create your account"
                  : "Sign in to LexiLearn"}
              </h2>

              <p>
                {isRegister
                  ? "Start building a stronger vocabulary today."
                  : "Continue your vocabulary learning journey."}
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              {isRegister && (
                <div className="form-field">
                  <label htmlFor="name">Full name</label>

                  <div className="input-wrapper">
                    <User size={19} />
                    <input
                      id="name"
                      type="text"
                      placeholder="Enter your name"
                      value={name}
                      onChange={(event) =>
                        setName(event.target.value)
                      }
                      autoComplete="name"
                      required
                    />
                  </div>
                </div>
              )}

              <div className="form-field">
                <label htmlFor="email">Email address</label>

                <div className="input-wrapper">
                  <Mail size={19} />
                  <input
                    id="email"
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(event) =>
                      setEmail(event.target.value)
                    }
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="password">Password</label>

                <div className="input-wrapper">
                  <Lock size={19} />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    autoComplete={
                      isRegister
                        ? "new-password"
                        : "current-password"
                    }
                    minLength={6}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showPassword
                      ? <EyeOff size={19} />
                      : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="error-message">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="primary-button"
                disabled={loading}
              >
                {loading
                  ? "Please wait..."
                  : isRegister
                    ? "Create account"
                    : "Sign in"}

                {!loading && <ArrowRight size={19} />}
              </button>
            </form>

            <div className="separator">
              <span></span>
              <p>OR CONTINUE WITH</p>
              <span></span>
            </div>

            <button
              type="button"
              className="google-button"
              onClick={handleGoogleLogin}
              disabled={loading}
            >
              <svg viewBox="0 0 48 48" width="20" height="20">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
                  transform="translate(0 4)"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.73 7.18l7.27 5.64c4.25-3.92 7.5-9.72 7.5-17.29Z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.54 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.12.75-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.88.93 7.56 2.56 10.78l7.98-6.19Z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.91-5.79l-7.27-5.64c-2.02 1.35-4.6 2.16-8.64 2.16-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 43.62 14.62 48 24 48Z"
                />
              </svg>

              Continue with Google
            </button>

            <div className="switch-auth">
              {isRegister
                ? "Already have an account?"
                : "Don't have an account?"}

              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister);
                  setError("");
                  setPassword("");
                }}
              >
                {isRegister ? "Sign in" : "Create account"}
              </button>
            </div>

            <p className="terms">
              By continuing, you agree to use LexiLearn responsibly
              and keep your account secure.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

function WordRow({ word, formatDate, onDelete }) {
  const stage = Number(word.stage ?? 0);

  const progress =
    word.status === "learned"
      ? 5
      : Math.min(4, Math.max(0, Number.isFinite(stage) ? stage : 0));

  const correctAnswers = Number(word.correctReviews ?? 0);

  return (
    <article className="word-row">
      <div className="word-main">
        <div className="word-letter">
          {(word.english || "?")[0].toUpperCase()}
        </div>

        <div className="word-details">
          <strong>{word.english}</strong>
          <span>{word.translation}</span>

          {word.example && <p>{word.example}</p>}

          <small>
            Added {formatDate(word.createdAt)}
          </small>

          <div className="word-progress">
            <div
              className="word-progress-bars"
              role="img"
              aria-label={`Revision progress: ${progress} out of 5`}
            >
              {Array.from({ length: 5 }, (_, index) => (
                <span
                  key={index}
                  className={
                    index < progress
                      ? "word-progress-segment filled"
                      : "word-progress-segment"
                  }
                />
              ))}
            </div>

            <div className="word-progress-meta">
              <span>Progress: {progress}/5</span>
              <span>{correctAnswers} correct answers</span>
            </div>
          </div>
        </div>
      </div>

      <div className="word-actions">
        <span
          className={
            word.status === "learned"
              ? "status learned"
              : "status learning"
          }
        >
          {word.status === "learned" ? "Learned" : "Learning"}
        </span>

        <button
          className="delete-button"
          onClick={() => onDelete(word.id)}
          aria-label={`Delete ${word.english}`}
          title="Delete word"
        >
          <Trash2 size={17} />
        </button>
      </div>
    </article>
  );
}

export default App;