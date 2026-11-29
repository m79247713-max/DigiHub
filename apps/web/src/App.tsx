import { useEffect, useMemo, useState, type FormEvent } from "react";

type Task = { id: string; title: string; done: boolean };
const STORAGE_KEY = "digihub.planner.tasks.v1";

function loadTasks(): Task[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Task[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(loadTasks);
  const [draft, setDraft] = useState("");
  const completed = useMemo(() => tasks.filter((task) => task.done).length, [tasks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = draft.trim();
    if (!title) return;
    setTasks((current) => [...current, { id: crypto.randomUUID(), title, done: false }]);
    setDraft("");
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div><strong className="brand">DigiHub</strong><span className="subtitle">فضای یکپارچه یادگیری</span></div>
        <span className="version">نسخه ۱.۰.۰</span>
      </header>
      <section className="welcome">
        <p className="eyebrow">برنامه‌ریز شخصی</p>
        <h1>هر روز، یک قدم جلوتر.</h1>
        <p>کارهای درسی و برنامه‌های روزانه‌ات را ثبت و پیگیری کن.</p>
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
        {tasks.length === 0 ? (
          <p className="empty">هنوز کاری ثبت نکرده‌ای. اولین کار امروزت را اضافه کن.</p>
        ) : (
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
      <footer>اطلاعات این نسخه در مرورگر همین دستگاه ذخیره می‌شود؛ همگام‌سازی ابری هنوز متصل نیست.</footer>
    </main>
  );
}
