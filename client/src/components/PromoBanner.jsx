import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./PromoBanner.css";

const PromoBanner = ({
  promo = null,
  loading = false,
  error = false,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);

  let images = [];

  if (Array.isArray(promo?.images)) {
    images = promo.images;
  } else if (typeof promo?.images === "string") {
    try {
      images = JSON.parse(promo.images);
    } catch {
      images = [];
    }
  }

  if (!Array.isArray(images) || images.length === 0) {
    const oldImage = promo?.image || promo?.image_url || "";
    images = oldImage ? [oldImage] : [];
  }

  images = images
    .filter((url) => typeof url === "string" && url.trim())
    .slice(0, 3);

  useEffect(() => {
    setActiveIndex(0);
  }, [images.join("|")]);

  useEffect(() => {
    if (images.length <= 1) return;

    const timer = setInterval(() => {
      setActiveIndex((current) => (current + 1) % images.length);
    }, 4500);

    return () => clearInterval(timer);
  }, [images.length]);

  const goToPrevious = () => {
    setActiveIndex((current) =>
      current === 0 ? images.length - 1 : current - 1
    );
  };

  const goToNext = () => {
    setActiveIndex((current) => (current + 1) % images.length);
  };

  if (loading) {
    return (
      <section className="bg-[#11172b] px-6 py-10">
        <div className="mks-shimmer mx-auto h-64 max-w-7xl rounded-3xl md:h-80" />
      </section>
    );
  }

  if (error || !promo) return null;

  const title =
    promo.title || "Make Your Celebrations Extra Special";
  const subtitle = promo.subtitle || "Special Festival Offer";
  const offerText = promo.offer_text || "ON PREPAID ORDERS";
  const couponCode = promo.coupon_code || "";
  const discount = Number(promo.discount) || 0;
  const buttonText = promo.button_text || "SHOP NOW";
  const buttonLink = promo.button_link || "/products";

  return (
    <section className="mks-promo-slider relative isolate overflow-hidden">
      {/* BACKGROUND SLIDES */}
      <div className="mks-promo-background">
        {images.map((image, index) => (
          <img
            key={`${image}-${index}`}
            src={image}
            alt={`${title} - banner ${index + 1}`}
            className={`mks-promo-slide ${
              index === activeIndex ? "active" : ""
            }`}
            loading={index === 0 ? "eager" : "lazy"}
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        ))}
      </div>

      {/* DARK OVERLAY */}
      <div className="mks-promo-overlay" />

      {/* DECORATIVE LIGHT EFFECTS */}
      <div className="mks-promo-orb mks-promo-orb-one" />
      <div className="mks-promo-orb mks-promo-orb-two" />

      <div className="relative z-10 mx-auto grid min-h-[390px] max-w-7xl items-center gap-10 px-6 py-14 md:min-h-[470px] md:grid-cols-[1.3fr_.7fr] md:py-20">
        {/* PROMOTION CONTENT */}
        <div className="mks-promo-content max-w-2xl">
          <p className="inline-flex rounded-full border border-yellow-300/40 bg-black/40 px-4 py-2 text-xs font-bold uppercase tracking-[.2em] text-yellow-200 backdrop-blur-md">
            ✨ {subtitle}
          </p>

          <h2 className="mt-5 text-3xl font-black leading-tight text-white drop-shadow-lg sm:text-4xl md:text-6xl">
            {title}
          </h2>

          <p className="mt-5 text-sm leading-8 text-white/90 md:text-lg">
            {couponCode ? (
              <>
                Use Code:{" "}
                <strong className="inline-block rounded-lg border border-dashed border-yellow-300/70 bg-black/40 px-3 py-1 text-yellow-200">
                  {couponCode}
                </strong>

                {discount > 0 && (
                  <span>{` and get ${discount}% extra off`}</span>
                )}
              </>
            ) : discount > 0 ? (
              `Get ${discount}% extra off`
            ) : (
              offerText
            )}
          </p>

          <Link to={buttonLink} className="mks-glow-button mt-8">
            {buttonText} <span>→</span>
          </Link>
        </div>

        {/* 3D DISCOUNT CARD */}
        <div className="mks-promo-card-wrap mx-auto w-full max-w-xs">
          <div className="mks-promo-card">
            <div className="text-5xl">🎇</div>

            <p className="mt-4 text-sm font-bold uppercase tracking-[.25em] text-yellow-200">
              Special Offer
            </p>

            <div className="mks-promo-discount">
              {discount}%
            </div>

            <p className="text-2xl font-black text-white">OFF</p>

            <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-white/80">
              {offerText}
            </p>

            {couponCode && (
              <p className="mt-5 rounded-xl border border-dashed border-yellow-300/50 bg-black/30 px-4 py-3 font-black tracking-[.2em] text-yellow-200">
                {couponCode}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* SLIDER CONTROLS */}
      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={goToPrevious}
            aria-label="Previous promotion image"
            className="mks-promo-arrow left-3 md:left-8"
          >
            &#10094;
          </button>

          <button
            type="button"
            onClick={goToNext}
            aria-label="Next promotion image"
            className="mks-promo-arrow right-3 md:right-8"
          >
            &#10095;
          </button>

          <div className="mks-promo-dots">
            {images.map((image, index) => (
              <button
                key={`${image}-dot-${index}`}
                type="button"
                aria-label={`Show promotion image ${index + 1}`}
                aria-current={activeIndex === index}
                onClick={() => setActiveIndex(index)}
                className={`mks-promo-dot ${
                  activeIndex === index ? "active" : ""
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
};

export default PromoBanner;