import { useEffect, useMemo, useState, type FormEvent } from "react";

type Note = { id: string; title: string; body: string; subject: string; updatedAt: string };
type Mistake = { id: string; question: string; answer: string; subject: string; nextReview: string; mastered: boolean };
const NOTES_KEY = "digihub.notes.v1";
const MISTAKES_KEY = "digihub.mistakes.v1";

function readLocal<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; }
  catch { return fallback; }
}

export default function StudyTools() {
  const [tab, setTab] = useState<"notes" | "mistakes">("notes");
  const [notes, setNotes] = useState<Note[]>(() => readLocal(NOTES_KEY, []));
  const [mistakes, setMistakes] = useState<Mistake[]>(() => readLocal(MISTAKES_KEY, []));
  const [search, setSearch] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [subject, setSubject] = useState("");
  const [question, setQuestion] = useState("");
  const [correctAnswer, setCorrectAnswer] = useState("");

  useEffect(() => { localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); }, [notes]);
  useEffect(() => { localStorage.setItem(MISTAKES_KEY, JSON.stringify(mistakes)); }, [mistakes]);

  const visibleNotes = useMemo(() => notes.filter((note) =>
    (note.title + " " + note.body + " " + note.subject).toLocaleLowerCase().includes(search.toLocaleLowerCase())
  ), [notes, search]);
  const visibleMistakes = useMemo(() => mistakes.filter((item) =>
    (item.question + " " + item.answer + " " + item.subject).toLocaleLowerCase().includes(search.toLocaleLowerCase())
  ), [mistakes, search]);

  function addNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setNotes((items) => [{ id: crypto.randomUUID(), title: title.trim(), body: body.trim(), subject: subject.trim(), updatedAt: new Date().toISOString() }, ...items]);
    setTitle(""); setBody(""); setSubject("");
  }
  function addMistake(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question.trim() || !correctAnswer.trim()) return;
    setMistakes((items) => [{ id: crypto.randomUUID(), question: question.trim(), answer: correctAnswer.trim(), subject: subject.trim(), nextReview: new Date().toISOString(), mastered: false }, ...items]);
    setQuestion(""); setCorrectAnswer(""); setSubject("");
  }
  function scheduleReview(item: Mistake, days: number) {
    const next = new Date();
    next.setDate(next.getDate() + days);
    setMistakes((items) => items.map((current) => current.id === item.id ? { ...current, nextReview: next.toISOString() } : current));
  }

  return <section id="notes" className="study-tools-card">
    <div className="planner-heading">
      <div><h2>یادداشت‌ها و دفتر مرور</h2><p>نکته‌های درسی و اشتباهات پرتکرار را یک‌جا نگه دار.</p></div>
      <span className="progress">{notes.length} یادداشت · {mistakes.length} مورد مرور</span>
    </div>
    <div className="study-tools-tabs" role="tablist" aria-label="ابزارهای مطالعه">
      <button type="button" role="tab" aria-selected={tab === "notes"} className={tab === "notes" ? "active" : ""} onClick={() => { setTab("notes"); setSearch(""); }}>یادداشت‌ها</button>
      <button type="button" role="tab" aria-selected={tab === "mistakes"} className={tab === "mistakes" ? "active" : ""} onClick={() => { setTab("mistakes"); setSearch(""); }}>دفتر اشتباهات</button>
    </div>
    <input className="study-tools-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="جست‌وجو در عنوان، درس و محتوا" aria-label="جست‌وجو" />
    {tab === "notes" ? <>
      <form className="study-tools-form" onSubmit={addNote}>
        <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="عنوان یادداشت" aria-label="عنوان یادداشت" />
        <input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="درس (اختیاری)" aria-label="درس یادداشت" />
        <textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="متن یادداشت..." aria-label="متن یادداشت" rows={3} />
        <button type="submit" disabled={!title.trim() || !body.trim()}>ذخیره یادداشت</button>
      </form>
      <div className="study-tools-list">{visibleNotes.length === 0 ? <p className="empty">یادداشتی پیدا نشد.</p> : visibleNotes.map((note) =>
        <article className="study-tool-item" key={note.id}>
          <div className="study-tool-meta"><strong>{note.title}</strong><span>{note.subject || "بدون دسته‌بندی"} · {new Date(note.updatedAt).toLocaleDateString("fa-IR")}</span></div>
          <p>{note.body}</p>
          <button type="button" className="delete" onClick={() => setNotes((items) => items.filter((item) => item.id !== note.id))}>حذف</button>
        </article>
      )}</div>
    </> : <>
      <form className="study-tools-form" onSubmit={addMistake}>
        <input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="درس یا مبحث" aria-label="درس یا مبحث" />
        <textarea value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="سؤال یا نکته‌ای که اشتباه شد..." aria-label="شرح اشتباه" rows={2} />
        <textarea value={correctAnswer} onChange={(event) => setCorrectAnswer(event.target.value)} placeholder="پاسخ درست یا نکته اصلاحی..." aria-label="پاسخ درست" rows={2} />
        <button type="submit" disabled={!question.trim() || !correctAnswer.trim()}>ثبت برای مرور</button>
      </form>
      <div className="study-tools-list">{visibleMistakes.length === 0 ? <p className="empty">موردی برای مرور ثبت نشده است.</p> : visibleMistakes.map((item) =>
        <article className="study-tool-item" key={item.id}>
          <div className="study-tool-meta"><strong>{item.subject || "بدون دسته‌بندی"}</strong><span>مرور بعدی: {new Date(item.nextReview).toLocaleDateString("fa-IR")}</span></div>
          <p><b>اشتباه:</b> {item.question}</p><p><b>اصلاح:</b> {item.answer}</p>
          <div className="review-actions">
            <button type="button" onClick={() => scheduleReview(item, 1)}>مرور فردا</button>
            <button type="button" onClick={() => scheduleReview(item, 3)}>۳ روز بعد</button>
            <button type="button" onClick={() => scheduleReview(item, 7)}>یک هفته بعد</button>
            <button type="button" className="delete" onClick={() => setMistakes((items) => items.filter((entry) => entry.id !== item.id))}>حذف</button>
          </div>
        </article>
      )}</div>
    </>}
    <p className="study-tools-footnote">اطلاعات فعلاً به‌صورت محلی روی همین دستگاه ذخیره می‌شود و هنوز با حساب کاربری همگام نیست.</p>
  </section>;
}
