import type { StoreHours } from "../../core/types";
import { ASSETS } from "../../data/config";
import { StoreStatusBadge } from "./StoreStatusBadge";

interface HeroProps {
  title: string;
  tagline: string;
  horarios: StoreHours;
}

export function Hero({ title, tagline, horarios }: HeroProps) {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <img className="hero-bg" src={ASSETS.hero} alt="" />
      <div className="hero-overlay" aria-hidden="true" />
      <div className="hero-content">
        <StoreStatusBadge horarios={horarios} />
        <h1 id="hero-title">{title}</h1>
        <p className="hero-tagline">{tagline}</p>
      </div>
    </section>
  );
}
