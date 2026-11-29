import { useState, type ChangeEvent } from "react";

const BACKUP_KEYS = [
  "digihub.planner.tasks.v1",
  "digihub.study.sessions.v1",
  "digihub.calendar.events.v1",
  "digihub.notes.v1",
  "digihub.mistakes.v1",
  "digihub.personal-question-bank.v1",
  "digihub.practice-exam.active.v1",
  "digihub.practice-exam.history.v1",
] as const;
const ACTIVE_EXAM_KEY = "digihub.practice-exam.active.v1";

export default function BackupPanel() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function exportBackup() {
    const payload: Record<string, unknown> = {};
    for (const key of BACKUP_KEYS) {
      try { payload[key] = JSON.parse(localStorage.getItem(key) || (key === ACTIVE_EXAM_KEY ? "{}" : "[]")); }
      catch { payload[key] = key === ACTIVE_EXAM_KEY ? {} : []; }
    }
    const backup = { product: "DigiHub", schemaVersion: 1, exportedAt: new Date().toISOString(), data: payload };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `digihub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setMessage("نسخه پشتیبان ساخته شد.");
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true); setMessage("");
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error("حجم فایل بیشتر از ۵ مگابایت است.");
      const parsed = JSON.parse(await file.text()) as { product?: string; schemaVersion?: number; data?: Record<string, unknown> };
      if (parsed.product !== "DigiHub" || parsed.schemaVersion !== 1 || !parsed.data) throw new Error("ساختار فایل پشتیبان معتبر نیست.");
      for (const key of BACKUP_KEYS) {
        const incoming = parsed.data[key];
        if (incoming === undefined) continue;
        if (key === ACTIVE_EXAM_KEY) {
          if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) throw new Error("ساختار آزمون فعال معتبر نیست.");
          continue;
        }
        if (!Array.isArray(incoming) || incoming.some((item) => !item || typeof item !== "object" || typeof (item as { id?: unknown }).id !== "string")) {
          throw new Error("ساختار یکی از بخش‌های فایل معتبر نیست.");
        }
      }
      for (const key of BACKUP_KEYS) {
        const incoming = parsed.data[key];
        if (incoming === undefined) continue;
        if (key === ACTIVE_EXAM_KEY) {
          localStorage.setItem(key, JSON.stringify(incoming));
          continue;
        }
        if (!Array.isArray(incoming)) continue;
        const current = JSON.parse(localStorage.getItem(key) || "[]") as Array<{ id: string }>;
        const merged = new Map(current.map((item) => [item.id, item]));
        incoming.forEach((item) => merged.set((item as { id: string }).id, item as { id: string }));
        localStorage.setItem(key, JSON.stringify([...merged.values()]));
      }
      setMessage("بازیابی انجام شد؛ داده‌های هم‌شناسه جایگزین و سایر موارد ادغام شدند. صفحه را تازه‌سازی کن.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "بازیابی فایل ناموفق بود.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  return <section id="backup" className="backup-card">
    <div className="planner-heading"><div><h2>پشتیبان‌گیری و بازیابی</h2><p>نسخه‌ای از داده‌های محلی بساز یا آن‌ها را به این دستگاه برگردان.</p></div></div>
    <div className="backup-actions">
      <button type="button" onClick={exportBackup}>دریافت نسخه پشتیبان</button>
      <label className="backup-import">بازیابی از فایل<input type="file" accept="application/json,.json" onChange={importBackup} disabled={busy} /></label>
    </div>
    {message && <p className="account-message" role="status">{message}</p>}
    <p className="study-tools-footnote">فایل پشتیبان شامل داده‌های شخصی است؛ آن را در فضای عمومی یا برای افراد ناشناس ارسال نکن.</p>
  </section>;
}
