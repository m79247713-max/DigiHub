import { useEffect, useMemo, useState, type FormEvent } from "react";

type Task = { id: string; title: string; done: boolean };
type StudySession = { id: string; subject: string; seconds: number; endedAt: string };
const TASKS_KEY = "digihub.planner.tasks.v1";
const SESSIONS_KEY = "digihub.study.sessions.v1";

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function formatTime(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(() => readJson(TASKS_KEY, []));
  const [draft, setDraft] = useState("");
  const [subject, setSubject] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [sessions, setSessions] = useState<StudySession[]>(() => readJson(SESSIONS_KEY, []));
  const completed = useMemo(() => tasks.filter((task) => task.done).length, [tasks]);
  const todaySeconds = useMemo(() => {
    const today = new Date().toDateString();
    return sessions.filter((session) => new Date(session.endedAt).toDateString() === today)
      .reduce((sum, session) => sum + session.seconds, 0);
  }, [sessions]);

  useEffect(() => { localStorage.setItem(TASKS_KEY, JSON.stringify(tasks)); }, [tasks]);
  useEffect(() => { localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions)); }, [sessions]);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = draft.trim();
    if (!title) return;
    setTasks((current) => [...current, { id: crypto.randomUUID(), title, done: false }]);
    setDraft("");
  }

  function finishSession() {
    setRunning(false);
    if (elapsed > 0) {
      setSessions((current) => [{
        id: crypto.randomUUID(),
        subject: subject.trim() || "مطالعه آزاد",
        seconds: elapsed,
        endedAt: new Date().toISOString(),
      }, ...current].slice(0, 100));
    }
    setElapsed(0);
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div><strong className="brand">DigiHub</strong><span className="subtitle">فضای یکپارچه یادگیری</span></div>
        <span className="version">نسخه ۱.۰.۰</span>
      </header>
      <section className="welcome">
        <p className="eyebrow">فضای دانش‌آموزی</p>
        <h1>هر روز، یک قدم جلوتر.</h1>
        <p>برنامه‌ریزی کن، متمرکز درس بخوان و روند پیشرفتت را ثبت کن.</p>
      </section>
      <section className="study-card">
        <div className="planner-heading">
          <div><h2>میز مطالعه</h2><p>زمان مطالعه‌ات را ثبت کن؛ با پایان جلسه، زمان آن ذخیره می‌شود.</p></div>
          <span className="progress">امروز: {formatTime(todaySeconds)}</span>
        </div>
        <input className="subject-input" value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="درس یا موضوع (مثلاً ریاضی)" aria-label="موضوع مطالعه" />
        <div className="timer-display" aria-live="off" aria-label={"زمان سپری‌شده " + formatTime(elapsed)}>{formatTime(elapsed)}</div>
        <div className="timer-actions">
          <button type="button" onClick={() => setRunning((value) => !value)}>{running ? "مکث" : "شروع مطالعه"}</button>
          <button className="secondary" type="button" onClick={finishSession} disabled={elapsed === 0}>پایان و ذخیره جلسه</button>
        </div>
        {running && <p className="running-note">زمان‌سنج فعال است. با بستن یا تازه‌سازی صفحه، زمان جاری این جلسه حفظ نمی‌شود.</p>}
        {sessions.length > 0 && <div className="session-history">
          <h3>جلسه‌های اخیر</h3>
          <ul>{sessions.slice(0, 5).map((session) => <li key={session.id}><span>{session.subject}</span><strong>{formatTime(session.seconds)}</strong><time>{new Date(session.endedAt).toLocaleDateString("fa-IR")}</time></li>)}</ul>
        </div>}
      </section>
      <section className="planner">
        <div className="planner-heading">
          <div><h2>کارهای من</h2><p>{completed} از {tasks.length} کار انجام شده</p></div>
          <span className="progress">{tasks.length ? Math.round(completed / tasks.length * 100) : 0}%</span>
        </div>
        <div className="progress-track"><span style={{ width: (tasks.length ? completed / tasks.length * 100 : 0) + "%" }} /></div>
        <form className="task-form" onSubmit={addTask}>
          <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="مثلاً: حل تمرین‌های ریاضی" aria-label="عنوان کار جدید" />
          <button type="submit" disabled={!draft.trim()}>افزودن کار</button>
        </form>
        {tasks.length === 0 ? <p className="empty">هنوز کاری ثبت نکرده‌ای. اولین کار امروزت را اضافه کن.</p> : (
          <ul className="task-list">
            {tasks.map((task) => (
              <li className={task.done ? "task done" : "task"} key={task.id}>
                <label><input type="checkbox" checked={task.done} onChange={(event) => setTasks((current) => current.map((item) => item.id === task.id ? { ...item, done: event.target.checked } : item))} /><span>{task.title}</span></label>
                <button className="delete" type="button" onClick={() => setTasks((current) => current.filter((item) => item.id !== task.id))} aria-label={"حذف " + task.title}>حذف</button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <footer>این نسخه اطلاعات را روی همین دستگاه ذخیره می‌کند؛ همگام‌سازی ابری هنوز متصل نیست. زمان‌سنج در پس‌زمینه و پس از بسته‌شدن صفحه تضمین نمی‌شود.</footer>
    </main>
  );
}
