
import { useMemo, useState } from "react";
import { BookOpen, CheckCircle2, RotateCcw } from "lucide-react";
import "./ReviewPage.css";

function ReviewPage({ words, onReview, loading }) {
  const [answer, setAnswer] = useState("");
  const [reviewedIds, setReviewedIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState("");

  const dueWords = useMemo(() => {
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    return words
      .filter((word) => {
        if (word.status === "learned") return false;
        if (reviewedIds.includes(word.id)) return false;

        // Older words without a review date are also available.
        if (!word.nextReviewAt) return true;

        return word.nextReviewAt.toDate() <= endOfToday;
      })
      .sort((a, b) => {
        const aDate = a.nextReviewAt?.toDate().getTime() ?? 0;
        const bDate = b.nextReviewAt?.toDate().getTime() ?? 0;
        return aDate - bDate;
      });
  }, [words, reviewedIds]);

  const currentWord = dueWords[0];

  async function handleSubmit(event) {
    event.preventDefault();

    if (!currentWord || !answer.trim()) return;

    setSubmitting(true);
    setError("");
    setFeedback(null);

    const isCorrect =
      answer.trim().normalize("NFKC").toLocaleLowerCase() ===
      currentWord.english.trim().normalize("NFKC").toLocaleLowerCase();

    try {
      const result = await onReview(currentWord.id, isCorrect);

      setReviewedIds((previous) => [...previous, currentWord.id]);
      setAnswer("");

      setFeedback({
        correct: isCorrect,
        learned: result.learned,
        correctAnswer: currentWord.english
      });
    } catch (reviewError) {
      setError(reviewError.message || "Unable to save your review.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="content-card review-empty">
        Loading your reviews...
      </div>
    );
  }

  return (
    <section className="review-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">DAILY PRACTICE</span>
          <h1>Review vocabulary</h1>
          <p>Remember each word by recalling it from its meaning.</p>
        </div>
      </div>

      {feedback && (
        <div
          className={
            feedback.correct
              ? "review-feedback correct"
              : "review-feedback incorrect"
          }
        >
          {feedback.correct ? (
            <>
              <CheckCircle2 size={21} />
              <div>
                <strong>
                  {feedback.learned
                    ? "Excellent! Word learned."
                    : "Correct answer!"}
                </strong>
                <p>
                  {feedback.learned
                    ? "You completed all revision stages."
                    : "Your next revision has been scheduled."}
                </p>
              </div>
            </>
          ) : (
            <>
              <RotateCcw size={21} />
              <div>
                <strong>Not quite. The correct answer is:</strong>
                <p className="correct-answer">
                  {feedback.correctAnswer}
                </p>
                <p>
                  Your revision stage has not changed.
                  Review this word again tomorrow.
                </p>
              </div>
            </>
          )}
        </div>
      )}

      {error && <div className="error-message">{error}</div>}

      {currentWord ? (
        <form className="review-card" onSubmit={handleSubmit}>
          <span className="review-label">TRANSLATION / MEANING</span>

          <h2>{currentWord.translation}</h2>

          {currentWord.example && (
            <p className="review-example">
              {currentWord.example}
            </p>
          )}

          <div className="review-divider" />

          <label htmlFor="review-answer">
            Type the English word
          </label>

          <input
            id="review-answer"
            className="plain-input review-input"
            type="text"
            placeholder="Your answer..."
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            autoComplete="off"
            autoFocus
            required
          />

          <button
            className="primary-button review-submit"
            type="submit"
            disabled={submitting || !answer.trim()}
          >
            {submitting ? "Checking..." : "Check answer"}
          </button>
        </form>
      ) : (
        <div className="content-card review-empty">
          <div className="empty-icon">
            <CheckCircle2 size={28} />
          </div>
          <h3>You're all caught up!</h3>
          <p>
            There are no more words scheduled for revision today.
            Come back tomorrow for your next practice session.
          </p>
        </div>
      )}

      <div className="review-progress-card">
        <div className="review-progress-icon">
          <BookOpen size={23} />
        </div>
        <div>
          <strong>{dueWords.length} words remaining</strong>
          <p>Words scheduled for revision today</p>
        </div>
      </div>
    </section>
  );
}

export default ReviewPage;
