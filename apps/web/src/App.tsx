import { useMemo, useState } from "react";
import {
  Activity, AlarmClock, ArrowUpLeft, Award, BookOpen, CalendarDays,
  CheckCircle2, ChevronLeft, CircleHelp, Clock3, FileText, FolderOpen,
  GraduationCap, Home, Library, MessageSquare, Search, Settings2,
  ShieldCheck, Sparkles, Target, Timer, Trophy, Users, Zap
} from "lucide-react";

type Section = "home" | "planner" | "library" | "exams" | "reports" | "competitions";
const nav: { id: Section; label: string; icon: typeof Home }[] = [
  { id: "home", label: "داشبورد", icon: Home },
  { id: "planner", label: "برنامه‌ریز", icon: CalendarDays },
  { id: "library", label: "کتابخانه و جزوه‌ها", icon: Library },
  { id: "exams", label: "آزمون‌ها", icon: FileText },
  { id: "reports", label: "گزارش مطالعه", icon: Activity },
  { id: "competitions", label: "رقابت‌های علمی", icon: Trophy }
];

const tasks = [
  { title: "مرور فصل اول ریاضی", detail: "ریاضی · ۳۰ دقیقه", color: "violet", done: false },
  { title: "حل ۲۰ تست هوش", detail: "هوش · ۴۵ دقیقه", color: "cyan", done: false },
  { title: "مطالعه درس علوم", detail: "علوم · ۲۵ دقیقه", color: "orange", done: true }
];

function App() {
  const [section, setSection] = useState<Section>("home");
  const [completed, setCompleted] = useState([false, false, true]);
  const [query, setQuery] = useState("");
  const [timerRunning, setTimerRunning] = useState(false);

  const pageTitle = nav.find((item) => item.id === section)?.label ?? "داشبورد";
  const filteredTasks = useMemo(
    () => tasks.filter((task) => task.title.includes(query) || task.detail.includes(query)),
    [query]
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><GraduationCap size={25} /></div>
          <div><strong>DigiHub</strong><span>دیجی‌هاب</span></div>
        </div>
        <div className="profile-mini">
          <div className="avatar">د</div>
          <div><b>پنل دانش‌آموزی</b><small>به فضای یادگیری خوش آمدی</small></div>
        </div>
        <div className="nav-caption">فضای آموزشی</div>
        <nav>
          {nav.map(({ id, label, icon: Icon }) => (
            <button key={id} className={section === id ? "nav-item active" : "nav-item"} onClick={() => setSection(id)}>
              <Icon size={19} /><span>{label}</span><ChevronLeft className="nav-arrow" size={15} />
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="secure-note"><ShieldCheck size={17} /><span>محیط امن یادگیری</span></div>
          <button className="settings-link"><Settings2 size={18} /> تنظیمات</button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div><div className="eyebrow">شنبه، ۸ آذر ۱۴۰۵</div><h1>{pageTitle}</h1></div>
          <div className="top-actions">
            <label className="search"><Search size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جست‌وجو در برنامه..." /></label>
            <button className="icon-button" aria-label="پیام‌ها"><MessageSquare size={18} /></button>
            <div className="avatar small">د</div>
          </div>
        </header>

        {section === "home" && <>
          <section className="welcome-panel">
            <div className="welcome-copy">
              <span className="pill"><Sparkles size={14} /> مسیر یادگیری تو</span>
              <h2>هر روز، یک قدم جلوتر.</h2>
              <p>برنامه‌ات را مدیریت کن، پیشرفتت را ببین و برای هدف‌های علمی آماده شو.</p>
              <button className="primary-button" onClick={() => setSection("planner")}>مشاهده برنامه امروز <ArrowUpLeft size={17} /></button>
            </div>
            <div className="welcome-art"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="cap"><GraduationCap size={76} /></div><div className="glow-dot" /></div>
          </section>

          <section className="stats-grid">
            <Stat icon={Clock3} label="زمان مطالعه امروز" value="۱ ساعت و ۳۵ دقیقه" note="ثبت‌شده در میز مطالعه" tone="blue" />
            <Stat icon={Target} label="هدف مطالعه روزانه" value="۲ ساعت" note="حدود ۷۹٪ از هدف" tone="purple" />
            <Stat icon={CheckCircle2} label="کارهای انجام‌شده" value="۳ از ۵ کار" note="برنامه امروز" tone="green" />
            <Stat icon={Trophy} label="رقابت‌های فعال" value="۲ رقابت" note="در حال ثبت‌نام" tone="orange" />
          </section>

          <div className="content-grid">
            <section className="panel tasks-panel">
              <div className="panel-heading"><div><span className="eyebrow">برنامه امروز</span><h3>کارهای پیش‌رو</h3></div><button className="text-button" onClick={() => setSection("planner")}>همه برنامه <ArrowUpLeft size={15} /></button></div>
              <div className="task-list">
                {filteredTasks.map((task) => {
                  const index = tasks.indexOf(task);
                  return <div className="task-row" key={task.title}>
                    <button className={completed[index] ? "check checked" : "check"} onClick={() => setCompleted((old) => old.map((v, i) => i === index ? !v : v))} aria-label="تغییر وضعیت کار"><CheckCircle2 size={19} /></button>
                    <div className="task-color" data-tone={task.color} />
                    <div className="task-copy"><b className={completed[index] ? "is-done" : ""}>{task.title}</b><small>{task.detail}</small></div>
                    <span className={completed[index] ? "status done" : "status"}>{completed[index] ? "انجام‌شده" : "در انتظار"}</span>
                  </div>;
                })}
                {filteredTasks.length === 0 && <p className="empty">موردی با این عبارت پیدا نشد.</p>}
              </div>
            </section>
            <section className="panel focus-panel">
              <div className="panel-heading"><div><span className="eyebrow">میز مطالعه</span><h3>زمان تمرکز</h3></div><div className="focus-icon"><Timer size={20} /></div></div>
              <div className="timer-ring"><div><strong>۲۵:۰۰</strong><small>{timerRunning ? "جلسه تمرکز فعال است" : "آماده شروع"}</small></div></div>
              <button className="primary-button full" onClick={() => setTimerRunning((v) => !v)}>{timerRunning ? "توقف نمایشی" : "شروع جلسه تمرکز"}</button>
              <p className="muted-note">این کنترل در نسخه نمایشی است؛ هنوز تایمر پایدار و ثبت نشست به آن متصل نشده است.</p>
            </section>
          </div>

          <section className="panel quick-panel">
            <div className="panel-heading"><div><span className="eyebrow">دسترسی سریع</span><h3>ادامه مسیر</h3></div></div>
            <div className="quick-grid">
              <Quick icon={BookOpen} title="کتابخانه" subtitle="کتاب‌ها و جزوه‌ها" onClick={() => setSection("library")} />
              <Quick icon={FileText} title="آزمون‌ها" subtitle="تمرین و سنجش" onClick={() => setSection("exams")} />
              <Quick icon={Award} title="رقابت علمی" subtitle="چالش‌ها و لیگ‌ها" onClick={() => setSection("competitions")} />
              <Quick icon={Activity} title="گزارش مطالعه" subtitle="روند پیشرفت" onClick={() => setSection("reports")} />
            </div>
          </section>
        </>}

        {section !== "home" && <section className="panel placeholder-panel">
          <div className="placeholder-icon"><FolderOpen size={30} /></div>
          <span className="pill">در نقشه راه نسخه ۱</span>
          <h2>{pageTitle}</h2>
          <p>ساختار این بخش در نقشه محصول ثبت شده است. این صفحه هنوز به داده واقعی، پایگاه‌داده یا سرویس اجرایی متصل نشده است.</p>
          <button className="primary-button" onClick={() => setSection("home")}>بازگشت به داشبورد <ArrowUpLeft size={17} /></button>
        </section>}
        <footer>دیجی‌هاب · نسخه پایه ۱.۰.۰ <span>ساخته‌شده برای یادگیری بهتر</span></footer>
      </main>
    </div>
  );
}

function Stat({ icon: Icon, label, value, note, tone }: { icon: typeof Clock3; label: string; value: string; note: string; tone: string }) {
  return <article className="stat-card"><div className={"stat-icon " + tone}><Icon size={19} /></div><div><small>{label}</small><strong>{value}</strong><span>{note}</span></div></article>;
}
function Quick({ icon: Icon, title, subtitle, onClick }: { icon: typeof BookOpen; title: string; subtitle: string; onClick: () => void }) {
  return <button className="quick-item" onClick={onClick}><span><Icon size={21} /></span><b>{title}</b><small>{subtitle}</small><ArrowUpLeft className="quick-arrow" size={16} /></button>;
}

export default App;
