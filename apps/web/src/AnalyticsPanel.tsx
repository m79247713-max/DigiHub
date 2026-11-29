import { useEffect, useMemo, useState } from "react";

type Session = { id: string; subject: string; seconds: number; endedAt: string };
const KEY = "digihub.study.sessions.v1";
function readSessions(): Session[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]") as Session[]; } catch { return []; }
}
function dateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}
function duration(value: number) {
  const hours = Math.floor(value / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  return hours ? `${hours} ساعت و ${minutes} دقیقه` : `${minutes} دقیقه`;
}

export default function AnalyticsPanel() {
  const [sessions, setSessions] = useState<Session[]>(readSessions);
  useEffect(() => {
    const refresh = () => setSessions(readSessions());
    window.addEventListener("digihub:local-data-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => { window.removeEventListener("digihub:local-data-updated", refresh); window.removeEventListener("storage", refresh); };
  }, []);
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setHours(12, 0, 0, 0); date.setDate(date.getDate() - (6 - index));
    const key = dateKey(date);
    return { key, label: new Intl.DateTimeFormat("fa-IR", { weekday: "short" }).format(date), seconds: sessions.filter((s) => dateKey(new Date(s.endedAt)) === key).reduce((sum, s) => sum + s.seconds, 0) };
  }), [sessions]);
  const total = days.reduce((sum, day) => sum + day.seconds, 0);
  const max = Math.max(1, ...days.map((day) => day.seconds));
  const subjectTotals = useMemo(() => {
    const totals = new Map<string, number>();
    sessions.forEach((session) => { const subject = session.subject || "مطالعه آزاد"; totals.set(subject, (totals.get(subject) ?? 0) + session.seconds); });
    return [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [sessions]);
  return <section id="analytics" className="analytics-card">
    <div className="planner-heading"><div><h2>گزارش مطالعه</h2><p>نمای هفتگی زمان‌های ثبت‌شده در میز مطالعه</p></div><span className="progress">{duration(total)}</span></div>
    <div className="analytics-bars">{days.map((day) => <div className="analytics-day" key={day.key}>
      <div className="analytics-bar-track"><span style={{ height: (day.seconds / max * 100) + "%" }} /></div>
      <strong>{day.seconds ? Math.round(day.seconds / 60) : "۰"}</strong><small>{day.label}</small>
    </div>)}</div>
    <div className="analytics-summary"><div><strong>{sessions.length}</strong><span>جلسه ثبت‌شده</span></div><div><strong>{duration(total)}</strong><span>مطالعه این هفته</span></div></div>
    {subjectTotals.length > 0 && <div className="analytics-subjects"><h3>درس‌های پرتکرار</h3>{subjectTotals.map(([subject, seconds]) => <div key={subject}><span>{subject}</span><strong>{duration(seconds)}</strong></div>)}</div>}
    {sessions.length === 0 && <p className="empty">با ثبت جلسه‌های مطالعه، گزارش هفتگی اینجا نمایش داده می‌شود.</p>}
  </section>;
}
