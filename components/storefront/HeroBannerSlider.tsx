"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

interface Banner {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  linkUrl: string | null;
  altText: string | null;
  openInNewTab: boolean;
}

interface Props {
  banners: Banner[];
}

const DEFAULT_BANNER: Banner = {
  id: "__default__",
  title: "春日新品・輕盈上市",
  subtitle: "每一件，都是精心挑選的生活提案\n限時首購優惠・免費配送",
  imageUrl: "",
  linkUrl: "/products",
  altText: "首頁主視覺",
  openInNewTab: false
};

export default function HeroBannerSlider({ banners }: Props) {
  const slides = banners.length > 0 ? banners : [DEFAULT_BANNER];
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  const goTo = useCallback((idx: number) => {
    setCurrent((idx + slides.length) % slides.length);
  }, [slides.length]);

  const prev = () => goTo(current - 1);
  const next = useCallback(() => goTo(current + 1), [current, goTo]);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const t = setInterval(next, 5000);
    return () => clearInterval(t);
  }, [slides.length, paused, next]);

  const slide = slides[current];

  const bgStyle = slide.imageUrl
    ? {
        backgroundImage: `linear-gradient(135deg, rgba(26,26,26,0.72) 0%, rgba(45,45,45,0.5) 100%), url(${slide.imageUrl})`,
        backgroundSize: "cover",
        backgroundPosition: "center"
      }
    : {};

  const content = (
    <div
      className="hero-banner"
      style={bgStyle}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="hero-bg-text">MAISON</div>

      <div className="hero-content">
        <div className="hero-tag">NEW ARRIVAL 2025</div>
        <h1 className="hero-title">
          {slide.title.split("・").map((part, i, arr) => (
            <span key={i}>
              {part}
              {i < arr.length - 1 && <><br /><em style={{ color: "#D4B483", fontStyle: "italic" }}>・</em></>}
            </span>
          ))}
        </h1>
        {slide.subtitle && (
          <p className="hero-sub">
            {slide.subtitle.split("\n").map((line, i) => (
              <span key={i}>{line}<br /></span>
            ))}
          </p>
        )}
        <div className="hero-btns">
          <Link href={slide.linkUrl ?? "/products"} target={slide.openInNewTab ? "_blank" : undefined}>
            <button className="btn-primary" type="button">立即選購</button>
          </Link>
          <Link href="/blog">
            <button className="btn-outline" type="button">查看 Lookbook</button>
          </Link>
        </div>
      </div>

      <div className="hero-visual">
        <div className="hero-circle" />
        {slide.imageUrl ? (
          <img
            src={slide.imageUrl}
            alt={slide.altText ?? slide.title}
            style={{ width: 200, height: 200, objectFit: "cover", borderRadius: 10, boxShadow: "0 16px 48px rgba(0,0,0,0.4)", transform: "rotate(3deg)", position: "relative", zIndex: 2 }}
          />
        ) : (
          <div className="hero-product-card">
            <div className="hero-product-img" />
            <div className="hero-product-name">春日精選連衣裙</div>
            <div className="hero-product-price">NT$1,980</div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <section>
      {slide.linkUrl && !slide.imageUrl ? content : content}

      {/* Slider dots + arrows */}
      <div className="hero-slider-dots">
        <span style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--muted)" }}>SLIDE</span>
        {slides.map((_, i) => (
          <div
            key={i}
            className={i === current ? "dot-active" : "dot"}
            onClick={() => goTo(i)}
            style={{ cursor: "pointer" }}
          />
        ))}
        <div className="hero-arrows">
          <button className="hero-arrow" type="button" aria-label="上一張" onClick={prev}>‹</button>
          <button className="hero-arrow" type="button" aria-label="下一張" onClick={next}>›</button>
        </div>
      </div>
    </section>
  );
}
