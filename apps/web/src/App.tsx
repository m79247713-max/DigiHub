import { useEffect, useMemo, useState, type FormEvent } from "react";
import { supabase } from "./supabaseClient";
import StudyTools from "./StudyTools";
import AccountPanel from "./AccountPanel";
import QuestionBank from "./QuestionBank";
import BackupPanel from "./BackupPanel";
import SupportPanel from "./SupportPanel";
import TeacherPanel from "./TeacherPanel";
import PracticeExam from "./PracticeExam";
import AnalyticsPanel from "./AnalyticsPanel";
import ProfilePanel from "./ProfilePanel";
import NotificationPanel from "./NotificationPanel";
import LibraryPanel from "./LibraryPanel";
import CompetitionPanel from "./CompetitionPanel";
import TemplateStudio from "./TemplateStudio";
import AdminWorkspace from "./AdminWorkspace";

type Task = { id: string; title: string; done: boolean; updatedAt?: string };
type StudySession = { id: string; subject: string; seconds: number; endedAt: string };
type CalendarEvent = { id: string; title: string; date: string; updatedAt?: string };
type AppRole = "student" | "teacher" | "counselor" | "parent" | "admin";
const EVENTS_KEY = "digihub.calendar.events.v1";
const persianParts = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", { year: "numeric", month: "numeric", day: "numeric" });
function persianDay(date: Date) {
  return Number(persianParts.formatToParts(date).find((part) => part.type === "day")?.value ?? 1);
}
function persianMonthStart(date: Date) {
  const cursor = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  while (persianDay(cursor) !== 1) cursor.setDate(cursor.getDate() - 1);
  return cursor;
}
function gregorianMonthStart(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}
function calendarMonthStart(date: Date, mode: "jalali" | "gregorian") {
  return mode === "jalali" ? persianMonthStart(date) : gregorianMonthStart(date);
}
function shiftCalendarMonth(start: Date, direction: -1 | 1, mode: "jalali" | "gregorian") {
  if (mode === "jalali") {
    const probe = new Date(start);
    probe.setDate(probe.getDate() + (direction === 1 ? 35 : -1));
    return persianMonthStart(probe);
  }
  return new Date(start.getFullYear(), start.getMonth() + direction, 1);
}
function localDateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}
function fromDateKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}
function dateLabel(date: Date, mode: "jalali" | "gregorian") {
  const locale = mode === "jalali" ? "fa-IR-u-ca-persian" : "fa-IR-u-ca-gregory";
  return new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", day: "numeric" }).format(date);
}

const TASKS_KEY = "digihub.planner.tasks.v1";
const SESSIONS_KEY = "digihub.study.sessions.v1";
const DELETED_PLANNER_KEY = "digihub.planner.deleted.v1";

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function mergeByUpdatedAt<T extends { id: string; updatedAt?: string }>(local: T[], cloud: T[]): T[] {
  const merged = new Map<string, T>();
  for (const item of [...local, ...cloud]) {
    const previous = merged.get(item.id);
    const previousTime = Date.parse(previous?.updatedAt ?? "") || 0;
    const itemTime = Date.parse(item.updatedAt ?? "") || 0;
    if (!previous || itemTime >= previousTime) merged.set(item.id, item);
  }
  return [...merged.values()];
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
  const [events, setEvents] = useState<CalendarEvent[]>(() => readJson(EVENTS_KEY, []));
  const [eventDraft, setEventDraft] = useState("");
  const [selectedDate, setSelectedDate] = useState(() => localDateKey(new Date()));
  const [calendarMode, setCalendarMode] = useState<"jalali" | "gregorian">("jalali");
  const [cloudUserId, setCloudUserId] = useState<string | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudMessage, setCloudMessage] = useState("داده‌ها روی این دستگاه ذخیره می‌شوند.");
  const [visibleMonth, setVisibleMonth] = useState(() => persianMonthStart(new Date()));
  const [userRoles, setUserRoles] = useState<AppRole[]>([]);
  const [roleReady, setRoleReady] = useState(false);
  const [adminMode, setAdminMode] = useState(false);
  useEffect(() => {
    let active = true;
    let requestVersion = 0;
    const loadCloud = async (userId: string | null) => {
      const requestId = ++requestVersion;
      setCloudReady(false);
      setUserRoles([]);
      setRoleReady(false);
      setAdminMode(false);
      setCloudUserId(userId);
      if (!userId) {
        setRoleReady(true);
        setCloudMessage("برای همگام‌سازی بین دستگاه‌ها وارد حساب شوید.");
        return;
      }
      const roleResult = await supabase.from("user_roles").select("role").eq("user_id", userId);
      if (!active || requestId !== requestVersion) return;
      if (roleResult.error) {
        setUserRoles([]);
        setCloudMessage("نقش‌های حساب دریافت نشد؛ دسترسی مدیریتی غیرفعال است.");
      } else {
        setUserRoles((roleResult.data ?? []).map((row) => row.role as AppRole));
      }
      setRoleReady(true);
      const pendingDeletes = readJson<string[]>(DELETED_PLANNER_KEY, []);
      const deletedIds = new Set(pendingDeletes);
      let deletePending = false;
      if (pendingDeletes.length > 0) {
        const { error: deleteError } = await supabase
          .from("planner_entries")
          .delete()
          .in("id", pendingDeletes)
          .eq("owner_id", userId);
        if (!active || requestId !== requestVersion) return;
        if (!deleteError) localStorage.setItem(DELETED_PLANNER_KEY, "[]");
        else deletePending = true;
      }
      const [plannerResult, sessionResult] = await Promise.all([
        supabase.from("planner_entries").select("id,title,details,completed_at,starts_at,updated_at").eq("owner_id", userId),
        supabase.from("study_sessions").select("id,subject,duration_seconds,ended_at").eq("owner_id", userId).order("ended_at", { ascending: false }).limit(100),
      ]);
      if (!active || requestId !== requestVersion) return;
      if (plannerResult.error || sessionResult.error) {
        setCloudMessage("دریافت اطلاعات ابری ناموفق بود؛ داده‌های محلی حفظ شدند.");
        return;
      }
      const cloudTasks: Task[] = [];
      const cloudEvents: CalendarEvent[] = [];
      for (const row of plannerResult.data ?? []) {
        if (deletedIds.has(row.id)) continue;
        let meta: { kind?: string; date?: string } = {};
        try { meta = JSON.parse(row.details || "{}"); } catch { /* keep as task */ }
        if (meta.kind === "calendar_event" && meta.date) cloudEvents.push({ id: row.id, title: row.title, date: meta.date, updatedAt: row.updated_at });
        else cloudTasks.push({ id: row.id, title: row.title, done: Boolean(row.completed_at), updatedAt: row.updated_at });
      }
      setTasks((local) => mergeByUpdatedAt(local, cloudTasks));
      setEvents((local) => mergeByUpdatedAt(local, cloudEvents));
      const cloudSessions: StudySession[] = (sessionResult.data ?? []).map((row) => ({
        id: row.id, subject: row.subject || "مطالعه آزاد",
        seconds: row.duration_seconds || 0, endedAt: row.ended_at || new Date().toISOString(),
      }));
      setSessions((local) => Array.from(new Map([...local, ...cloudSessions].map((item) => [item.id, item])).values()).slice(0, 100));
      setCloudReady(true);
      setCloudMessage(deletePending
        ? "اطلاعات دریافت شد؛ حذف برخی موارد در صف همگام‌سازی باقی مانده است."
        : "همگام‌سازی ابری فعال است.");
    };
    supabase.auth.getSession().then(({ data }) => { if (active) void loadCloud(data.session?.user.id ?? null); });
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      void loadCloud(session?.user.id ?? null);
    });
    return () => { active = false; requestVersion += 1; authListener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!cloudUserId || !cloudReady) return;
    const rows = [
      ...tasks.map((task) => ({
        id: task.id, owner_id: cloudUserId, title: task.title, details: JSON.stringify({ kind: "task" }),
        completed_at: task.done ? (task.updatedAt ?? new Date().toISOString()) : null,
        updated_at: task.updatedAt ?? new Date().toISOString(),
      })),
      ...events.map((event) => ({
        id: event.id, owner_id: cloudUserId, title: event.title,
        details: JSON.stringify({ kind: "calendar_event", date: event.date }),
        starts_at: new Date(event.date + "T12:00:00").toISOString(),
        updated_at: event.updatedAt ?? new Date().toISOString(),
      })),
    ];
    if (rows.length) void supabase.from("planner_entries").upsert(rows, { onConflict: "id" })
      .then(({ error }) => { if (error) setCloudMessage("ذخیره برنامه در فضای ابری ناموفق بود."); });
  }, [tasks, events, cloudUserId, cloudReady]);

  useEffect(() => {
    if (!cloudUserId || !cloudReady || sessions.length === 0) return;
    const rows = sessions.map((session) => ({
      id: session.id, owner_id: cloudUserId, subject: session.subject,
      started_at: new Date(new Date(session.endedAt).getTime() - session.seconds * 1000).toISOString(),
      ended_at: session.endedAt, duration_seconds: session.seconds, session_kind: "focus",
    }));
    void supabase.from("study_sessions").upsert(rows, { onConflict: "id" })
      .then(({ error }) => { if (error) setCloudMessage("ذخیره جلسات مطالعه در فضای ابری ناموفق بود."); });
  }, [sessions, cloudUserId, cloudReady]);

  const completed = useMemo(() => tasks.filter((task) => task.done).length, [tasks]);
  const todaySeconds = useMemo(() => {
    const today = new Date().toDateString();
    return sessions.filter((session) => new Date(session.endedAt).toDateString() === today)
      .reduce((sum, session) => sum + session.seconds, 0);
  }, [sessions]);

  useEffect(() => { localStorage.setItem(TASKS_KEY, JSON.stringify(tasks)); }, [tasks]);
  useEffect(() => { localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions)); }, [sessions]);
  useEffect(() => { localStorage.setItem(EVENTS_KEY, JSON.stringify(events)); }, [events]);
  const calendarCells = useMemo(() => {
    const first = new Date(visibleMonth);
    const next = shiftCalendarMonth(first, 1, calendarMode);
    const count = Math.round((next.getTime() - first.getTime()) / 86400000);
    const offset = (first.getDay() + 1) % 7;
    return [...Array.from({ length: offset }, () => null), ...Array.from({ length: count }, (_, index) => {
      const date = new Date(first);
      date.setDate(first.getDate() + index);
      return date;
    })];
  }, [visibleMonth, calendarMode]);
  const selectedEvents = events.filter((event) => event.date === selectedDate);
  const monthLabel = new Intl.DateTimeFormat(calendarMode === "jalali" ? "fa-IR-u-ca-persian" : "fa-IR-u-ca-gregory", { year: "numeric", month: "long" }).format(visibleMonth);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = draft.trim();
    if (!title) return;
    setTasks((current) => [...current, { id: crypto.randomUUID(), title, done: false, updatedAt: new Date().toISOString() }]);
    setDraft("");
  }

  async function deletePlannerEntry(id: string) {
    const pending = new Set(readJson<string[]>(DELETED_PLANNER_KEY, []));
    pending.add(id);
    localStorage.setItem(DELETED_PLANNER_KEY, JSON.stringify([...pending]));
    if (!cloudUserId) return;
    const { error } = await supabase
      .from("planner_entries")
      .delete()
      .eq("id", id)
      .eq("owner_id", cloudUserId);
    if (error) {
      setCloudMessage("حذف ذخیره شد و با اتصال بعدی دوباره همگام می‌شود.");
      return;
    }
    pending.delete(id);
    localStorage.setItem(DELETED_PLANNER_KEY, JSON.stringify([...pending]));
  }

  function finishSession() {
    setRunning(false);
    if (elapsed > 0) {
      const nextSession = {
        id: crypto.randomUUID(),
        subject: subject.trim() || "مطالعه آزاد",
        seconds: elapsed,
        endedAt: new Date().toISOString(),
      };
      const updatedSessions = [nextSession, ...sessions].slice(0, 100);
      setSessions(updatedSessions);
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(updatedSessions));
      window.dispatchEvent(new Event("digihub:local-data-updated"));
    }
    setElapsed(0);
  }

  const isAdmin = roleReady && userRoles.includes("admin");
  if (adminMode && isAdmin) return <AdminWorkspace onExit={() => setAdminMode(false)} />;

  return (
    <main className="shell">
      <header className="topbar">
        <div><strong className="brand">DigiHub</strong><span className="subtitle">فضای یکپارچه یادگیری</span></div>
        <span className="version">نسخه ۱.۰.۰</span>
      </header>
      <nav className="module-nav" aria-label="بخش‌های دیجی‌هاب">
        <a href="#calendar">تقویم</a><a href="#study">میز مطالعه</a><a href="#analytics">گزارش</a><a href="#planner">برنامه‌ریز</a><a href="#account">حساب</a><a href="#profile">پروفایل</a><a href="#notifications">اعلان‌ها</a><a href="#library">کتابخانه</a><a href="#templates">قالب آموزشی</a><a href="#competitions">رقابت‌ها</a><a href="#notes">یادداشت و مرور</a><a href="#questions">بانک سؤال</a><a href="#practice-exam">آزمون</a><a href="#backup">پشتیبان</a><a href="#support">پشتیبانی</a>
        {userRoles.includes("teacher") && <a href="#teacher">پنل معلم</a>}
        {roleReady && userRoles.includes("admin") && <button type="button" className="workspace-switch" onClick={() => setAdminMode(true)}>ورود به مدیریت</button>}
      </nav>
      <section className="welcome">
        <p className="eyebrow">فضای دانش‌آموزی</p>
        <h1>هر روز، یک قدم جلوتر.</h1>
        <p>برنامه‌ریزی کن، متمرکز درس بخوان و روند پیشرفتت را ثبت کن.</p>
      </section>
      <section id="calendar" className="calendar-card">
        <div className="planner-heading">
          <div><h2>تقویم {calendarMode === "jalali" ? "شمسی" : "میلادی"}</h2><p>{dateLabel(fromDateKey(selectedDate), calendarMode)}</p></div>
          <div className="month-controls">
            <button type="button" onClick={() => {
              const nextMode = calendarMode === "jalali" ? "gregorian" : "jalali";
              setCalendarMode(nextMode);
              setVisibleMonth(calendarMonthStart(new Date(), nextMode));
            }}>تغییر تقویم</button>
            <button type="button" onClick={() => setVisibleMonth((month) => shiftCalendarMonth(month, -1, calendarMode))}>ماه قبل</button>
            <strong>{monthLabel}</strong>
            <button type="button" onClick={() => setVisibleMonth((month) => shiftCalendarMonth(month, 1, calendarMode))}>ماه بعد</button>
          </div>
        </div>
        <div className="calendar-grid calendar-weekdays">
          {["ش", "ی", "د", "س", "چ", "پ", "ج"].map((day) => <span key={day}>{day}</span>)}
        </div>
        <div className="calendar-grid">
          {calendarCells.map((date, index) => date ? (
            <button key={localDateKey(date)} type="button" className={selectedDate === localDateKey(date) ? "calendar-day selected" : "calendar-day"} onClick={() => setSelectedDate(localDateKey(date))}>
              <span>{calendarMode === "jalali" ? persianDay(date) : date.getDate()}</span>
              {events.some((event) => event.date === localDateKey(date)) && <i />}
            </button>
          ) : <span className="calendar-empty" key={"empty-" + index} />)}
        </div>
        <form className="event-form" onSubmit={(event) => {
          event.preventDefault();
          const title = eventDraft.trim();
          if (!title) return;
          setEvents((current) => [...current, { id: crypto.randomUUID(), title, date: selectedDate, updatedAt: new Date().toISOString() }]);
          setEventDraft("");
        }}>
          <input value={eventDraft} onChange={(event) => setEventDraft(event.target.value)} placeholder="رویداد، امتحان یا کلاس جدید" aria-label="عنوان رویداد" />
          <button type="submit" disabled={!eventDraft.trim()}>ثبت رویداد</button>
        </form>
        <div className="event-list">
          {selectedEvents.length === 0 ? <p className="empty">برای این روز رویدادی ثبت نشده است.</p> : selectedEvents.map((event) => (
            <div className="event-row" key={event.id}><span>{event.title}</span><button type="button" onClick={() => { setEvents((current) => current.filter((item) => item.id !== event.id)); void deletePlannerEntry(event.id); }}>حذف</button></div>
          ))}
        </div>
      </section>
      <section id="study" className="study-card">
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
      <section id="planner" className="planner">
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
                <label><input type="checkbox" checked={task.done} onChange={(event) => setTasks((current) => current.map((item) => item.id === task.id ? { ...item, done: event.target.checked, updatedAt: new Date().toISOString() } : item))} /><span>{task.title}</span></label>
                <button className="delete" type="button" onClick={() => { setTasks((current) => current.filter((item) => item.id !== task.id)); void deletePlannerEntry(task.id); }} aria-label={"حذف " + task.title}>حذف</button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="account-card" aria-live="polite"><strong>وضعیت همگام‌سازی</strong><p>{cloudMessage}</p></section>\n      <AccountPanel />
      <ProfilePanel />
      <NotificationPanel />
      <LibraryPanel />
      <TemplateStudio />
      <CompetitionPanel />
      <StudyTools />
      <QuestionBank />
      <PracticeExam />
      <AnalyticsPanel />
      <BackupPanel />
      <SupportPanel />
      {userRoles.includes("teacher") && <TeacherPanel />}
      <footer>اطلاعات برنامه‌ریز و جلسات مطالعه برای کاربران واردشده با Supabase همگام می‌شود؛ سایر بخش‌ها طبق وضعیت اتصال خود عمل می‌کنند. زمان‌سنج در پس‌زمینه و پس از بسته‌شدن صفحه تضمین نمی‌شود.</footer>
    </main>
  );
}
