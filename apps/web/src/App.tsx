export default function App() {
  const areas = ["برنامه‌ریز", "آزمون‌ها", "بانک سؤال", "کتابخانه", "میز مطالعه", "گزارش پیشرفت"];
  return (
    <main className="shell">
      <header className="topbar">
        <div><strong className="brand">DigiHub</strong><span className="subtitle">فضای یکپارچه یادگیری</span></div>
        <span className="version">نسخه ۱.۰.۰</span>
      </header>
      <section className="welcome">
        <p className="eyebrow">به دیجی‌هاب خوش آمدی</p>
        <h1>مسیر یادگیری، منظم و یکپارچه</h1>
        <p>زیرساخت تازه وب آماده توسعه قابلیت‌های اصلی دانش‌آموزی است.</p>
      </section>
      <section className="domains" aria-label="حوزه‌های اصلی">
        {areas.map((area) => <article className="domain" key={area}>{area}</article>)}
      </section>
      <footer>پوسته اولیه است؛ داده‌ها و سرویس‌ها هنوز متصل نشده‌اند.</footer>
    </main>
  );
}
