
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

    if (!currentWord || !answer.trim() || submitting) return;

    const submittedAnswer = answer.trim();

    const isCorrect =
      submittedAnswer.normalize("NFKC").toLocaleLowerCase() ===
      currentWord.english.trim().normalize("NFKC").toLocaleLowerCase();

    const wordId = currentWord.id;

    setSubmitting(true);
    setError("");

    // Show feedback immediately, without waiting for Firestore.
    setFeedback({
      correct: isCorrect,
      learned: isCorrect && Number(currentWord.stage ?? 0) >= 4,
      correctAnswer: currentWord.english
    });

    try {
      // Save the review to Firestore.
      const result = await onReview(wordId, isCorrect);

      // Use the database result as the final authority.
      setFeedback({
        correct: isCorrect,
        learned: Boolean(result.learned),
        correctAnswer: currentWord.english
      });

      // Move to the next word only after saving succeeds.
      setReviewedIds((previous) => [...previous, wordId]);
      setAnswer("");
    } catch (reviewError) {
      // Remove optimistic feedback if the save failed.
      setFeedback(null);

      setError(
        reviewError.message || "Unable to save your review. Please try again."
      );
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
                  Your progress has been reset to Day 0.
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
            disabled={submitting}
          />

          <button
            className="primary-button review-submit"
            type="submit"
            disabled={submitting || !answer.trim()}
          >
            {submitting ? "Saving..." : "Check answer"}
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
