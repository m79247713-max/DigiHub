import { useCallback, useEffect, useMemo, useState } from "react";

type BankQuestion = { id: string; subject: string; grade: string; chapter: string; stem: string; options: string[]; correctIndex: number; explanation: string };
type ActiveExam = { ids: string[]; answers: Record<string, number>; startedAt: number; endsAt: number; durationSeconds: number };
type ExamResult = { id: string; completedAt: string; correct: number; total: number; percent: number; review: Array<{ id: string; stem: string; options: string[]; selected?: number; correctIndex: number; explanation: string }> };
const BANK_KEY = "digihub.personal-question-bank.v1";
const ACTIVE_KEY = "digihub.practice-exam.active.v1";
const HISTORY_KEY = "digihub.practice-exam.history.v1";

function readBank(): BankQuestion[] {
  try { return JSON.parse(localStorage.getItem(BANK_KEY) || "[]") as BankQuestion[]; }
  catch { return []; }
}
function readActive(): ActiveExam | null {
  try { return JSON.parse(localStorage.getItem(ACTIVE_KEY) || "null") as ActiveExam | null; }
  catch { return null; }
}

export default function PracticeExam() {
  const [bank, setBank] = useState<BankQuestion[]>(readBank);
  const [active, setActive] = useState<ActiveExam | null>(readActive);
  const [remaining, setRemaining] = useState(() => active ? Math.max(0, Math.ceil((active.endsAt - Date.now()) / 1000)) : 0);
  const [count, setCount] = useState("5");
  const [duration, setDuration] = useState("20");
  const [result, setResult] = useState<ExamResult | null>(null);
  const [history, setHistory] = useState<ExamResult[]>(() => {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]") as ExamResult[]; } catch { return []; }
  });

  const examQuestions = useMemo(() => active ? active.ids.map((id) => bank.find((q) => q.id === id)).filter((q): q is BankQuestion => Boolean(q)) : [], [active, bank]);

  const finishExam = useCallback(() => {
    if (!active) return;
    const review = active.ids.map((id) => bank.find((q) => q.id === id)).filter((q): q is BankQuestion => Boolean(q)).map((q) => ({
      id: q.id, stem: q.stem, options: q.options, selected: active.answers[q.id], correctIndex: q.correctIndex, explanation: q.explanation,
    }));
    const correct = review.filter((q) => q.selected === q.correctIndex).length;
    const next: ExamResult = {
      id: crypto.randomUUID(), completedAt: new Date().toISOString(), correct, total: review.length,
      percent: review.length ? Math.round(correct / review.length * 100) : 0, review,
    };
    setResult(next);
    setHistory((items) => {
      const updated = [next, ...items].slice(0, 30);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
      return updated;
    });
    setActive(null); setRemaining(0); localStorage.removeItem(ACTIVE_KEY);
  }, [active, bank]);

  useEffect(() => {
    if (!active) return;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((active.endsAt - Date.now()) / 1000));
      setRemaining(seconds);
      if (seconds === 0) finishExam();
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [active, finishExam]);

  function startExam() {
    const currentBank = readBank();
    setBank(currentBank);
    if (currentBank.length === 0) return;
    const shuffled = [...currentBank].sort(() => Math.random() - 0.5);
    const selected = count === "all" ? shuffled : shuffled.slice(0, Math.min(Number(count), shuffled.length));
    const seconds = Number(duration) * 60;
    const next: ActiveExam = { ids: selected.map((q) => q.id), answers: {}, startedAt: Date.now(), endsAt: Date.now() + seconds * 1000, durationSeconds: seconds };
    setActive(next); setResult(null); setRemaining(seconds); localStorage.setItem(ACTIVE_KEY, JSON.stringify(next));
  }

  function chooseAnswer(questionId: string, optionIndex: number) {
    setActive((current) => {
      if (!current) return current;
      const updated = { ...current, answers: { ...current.answers, [questionId]: optionIndex } };
      localStorage.setItem(ACTIVE_KEY, JSON.stringify(updated));
      return updated;
    });
  }

  const clock = [Math.floor(remaining / 60), remaining % 60].map((v) => String(v).padStart(2, "0")).join(":");

  return <section id="practice-exam" className="practice-exam-card">
    <div className="planner-heading"><div><h2>آزمون تمرینی</h2><p>از بانک سؤال شخصی خودت آزمون زمان‌دار بساز؛ پاسخ‌ها خودکار ذخیره می‌شوند.</p></div><span className="progress">{bank.length} سؤال آماده</span></div>
    {!active ? <>
      <div className="exam-setup">
        <label>تعداد سؤال<select value={count} onChange={(e) => setCount(e.target.value)}><option value="5">۵ سؤال</option><option value="10">۱۰ سؤال</option><option value="all">همه سؤال‌ها</option></select></label>
        <label>زمان آزمون<select value={duration} onChange={(e) => setDuration(e.target.value)}><option value="10">۱۰ دقیقه</option><option value="20">۲۰ دقیقه</option><option value="30">۳۰ دقیقه</option><option value="45">۴۵ دقیقه</option></select></label>
        <button type="button" onClick={startExam} disabled={bank.length === 0}>شروع آزمون</button>
      </div>
      {bank.length === 0 && <p className="empty">برای ساخت آزمون، ابتدا چند سؤال در بانک سؤال شخصی ثبت کن.</p>}
      {result && <div className="exam-result">
        <h3>نتیجه آخرین آزمون</h3><strong>{result.correct} از {result.total} · {result.percent}٪</strong>
        {result.review.map((q, index) => <article className="exam-review-item" key={q.id}>
          <b>{index + 1}. {q.stem}</b><p>پاسخ شما: {q.selected === undefined ? "بدون پاسخ" : q.options[q.selected]}</p><p>پاسخ صحیح: {q.options[q.correctIndex]}</p>{q.explanation && <small>{q.explanation}</small>}
        </article>)}
      </div>}
      {history.length > 0 && <div className="exam-history"><h3>سوابق آزمون</h3>{history.slice(0, 5).map((item) => <p key={item.id}>{new Date(item.completedAt).toLocaleDateString("fa-IR")} · {item.correct}/{item.total} · {item.percent}٪</p>)}</div>}
    </> : <>
      <div className="exam-running-head"><strong>زمان باقی‌مانده: {clock}</strong><span>{Object.keys(active.answers).length} از {examQuestions.length} پاسخ داده‌شده</span></div>
      <div className="exam-question-list">{examQuestions.map((question, index) => <article className="exam-question" key={question.id}>
        <h3>{index + 1}. {question.stem}</h3>
        {question.options.map((option, optionIndex) => <label key={optionIndex} className={active.answers[question.id] === optionIndex ? "exam-option selected" : "exam-option"}>
          <input type="radio" name={"exam-" + question.id} checked={active.answers[question.id] === optionIndex} onChange={() => chooseAnswer(question.id, optionIndex)} />
          <span>{option}</span>
        </label>)}
      </article>)}</div>
      <button type="button" className="exam-submit" onClick={finishExam}>پایان و ثبت آزمون</button>
    </>}
    <p className="study-tools-footnote">این بخش فعلاً آزمون تمرینی شخصی است؛ آزمون رسمی و تصحیح نهایی باید از سرویس امن سمت سرور انجام شود.</p>
  </section>;
}
