import SketchScene from "@/components/SketchScene";
import styles from "./Hero.module.css";

const PRACTICE_AREAS = [
  "product design",
  "interaction design",
  "frugal space design",
  "psychology",
  "AI assistant user experience",
];

export default function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.intro}>
        <h1 id="hero-title" className={styles.title}>
          Hi, I am Anukriti
        </h1>

        <p className={styles.desc}>
          A multidisciplinary designer working across digital and physical
          products — researching, sketching, prototyping, and building ideas
          that have to survive contact with people.
        </p>

        <ul className={styles.tags} aria-label="What I work on">
          {PRACTICE_AREAS.map((area) => (
            <li key={area}>{area}</li>
          ))}
        </ul>

        <a className={styles.scrollCue} href="#selected-work">
          <svg viewBox="0 0 22 70" aria-hidden="true">
            <path d="M11,2 C9.5,18 12.8,36 11,62" />
            <path d="M4.5,53 C7,56.5 9.5,60 11,64 C12.6,59.6 15,56 18,52.5" />
          </svg>
          <span>have a look at my work</span>
        </a>
      </div>

      <figure className={styles.art}>
        <SketchScene />
      </figure>
    </section>
  );
}
