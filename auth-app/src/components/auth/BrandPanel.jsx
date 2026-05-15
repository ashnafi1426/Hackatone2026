import styles from "./BrandPanel.module.css";
import logo from "../../assets/logo.png";

const STATS = [
  { value: "50k+", label: "Members" },
  { value: "98%", label: "Satisfaction" },
  { value: "4.9★", label: "Rating" },
];

const TESTIMONIAL = {
  quote: "We appreciate Qelem Meda Technologies for their proactive approach and ability to develop all advanced system workflows in our website and web portals.",
  author: "Mr. Mengistu Aregaw",
  role: "Gneral Director of Bahirdar Textile",
};

export default function BrandPanel() {
  return (
    <div className={styles.panel}>
      {/* Decorative circles */}
      <div className={styles.circleTopRight} />
      <div className={styles.circleBottomLeft} />
      <div className={styles.goldRing} />

      <div className={styles.inner}>
        {/* Logo */}
        <div className={styles.logoWrap}>
          <img src={logo} alt="Brand logo" className={styles.logo} />
        </div>

        {/* Headline */}
        <div className={styles.headline}>
          <h1 className={styles.title}>
          Qelem Meda 
            <br />
            <em>Technologies</em>
            <br />
        ቀለም ሜዳ ቴክኖሎጂስ
</h1>
          <p className={styles.sub}>
            Qelem Meda Technologies® is an ISO 27001:2022 and ISO 9001:2015 certified software company, committed to the highest standards of information security and quality management.
          </p>
        </div>

        {/* Stats */}
        <div className={styles.stats}>
          {STATS.map((s) => (
            <div key={s.label} className={styles.stat}>
              <span className={styles.statValue}>{s.value}</span>
              <span className={styles.statLabel}>{s.label}</span>
            </div>
          ))}
        </div>

        {/* Testimonial */}
        <div className={styles.testimonial}>
          <div className={styles.quoteIcon}>"</div>
          <p className={styles.quoteText}>{TESTIMONIAL.quote}</p>
          <div className={styles.quoteAuthor}>
            <div className={styles.avatar}>{TESTIMONIAL.author.charAt(0)}</div>
            <div>
              <p className={styles.authorName}>{TESTIMONIAL.author}</p>
              <p className={styles.authorRole}>{TESTIMONIAL.role}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
