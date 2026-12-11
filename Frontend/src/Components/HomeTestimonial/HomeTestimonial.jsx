import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./HomeTestimonial.css";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const AUTOPLAY_DELAY = 3200; // ms between slides
const MAX_PER_VIEW = 3; // clones needed for a seamless loop

const getPerView = () => {
  if (typeof window === "undefined") return 3;
  if (window.innerWidth >= 1024) return 3;
  if (window.innerWidth >= 700) return 2;
  return 1;
};

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "C";

const Stars = ({ rating }) => (
  <div
    className="home-testimonial__stars"
    role="img"
    aria-label={`Rated ${rating} out of 5`}
  >
    {Array.from({ length: 5 }).map((_, i) => (
      <svg
        key={i}
        viewBox="0 0 24 24"
        className={i < rating ? "is-filled" : ""}
        aria-hidden="true"
      >
        <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8L12 2.5z" />
      </svg>
    ))}
  </div>
);

const TestimonialCard = ({ item, hidden }) => {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const avatarSrc = item.image || item.avatar || "";
  const authorName = item.customer || item.name || "Customer";
  const authorRole = item.role || "Verified Customer, Bhubaneswar";
  const commentText = item.comment || item.text || item.feedback || "";
  const ratingValue = Number(item.rating) || 5;
  const reviewTitle = item.title && item.title !== "Customer Review" && item.title !== "Alkaline Water Customer Review" ? item.title : "";
  const productName = item.product || "";
  const isVerified = item.verified !== false;

  return (
    <article
      className="home-testimonial__card"
      aria-hidden={hidden ? "true" : undefined}
    >
      <span className="home-testimonial__avatar">
        {avatarSrc && !avatarFailed ? (
          <img
            src={avatarSrc}
            alt={hidden ? "" : authorName}
            className="home-testimonial__avatar-image"
            loading="lazy"
            decoding="async"
            draggable="false"
            onError={() => setAvatarFailed(true)}
          />
        ) : (
          <span className="home-testimonial__avatar-initials" aria-hidden="true">
            {getInitials(authorName)}
          </span>
        )}
      </span>

      <div className="home-testimonial__metaRow">
        <Stars rating={ratingValue} />
        {isVerified && (
          <span className="home-testimonial__verifiedBadge">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6L9 17l-5-5" />
            </svg>
            Verified Buyer
          </span>
        )}
      </div>

      {productName && (
        <span className="home-testimonial__productBadge">
          {productName}
        </span>
      )}

      {reviewTitle && (
        <h4 className="home-testimonial__cardTitle">
          &ldquo;{reviewTitle}&rdquo;
        </h4>
      )}

      <p className="home-testimonial__text">{commentText}</p>

      <div className="home-testimonial__author">
        <h3 className="home-testimonial__name">{authorName}</h3>
        <span className="home-testimonial__role">{authorRole}</span>
      </div>

      <span className="home-testimonial__quote" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M6 17h3l2-4V7H5v6h3l-2 4zm8 0h3l2-4V7h-6v6h3l-2 4z" />
        </svg>
      </span>
    </article>
  );
};

const HomeTestimonial = () => {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const lockRef = useRef(false);
  const lockTimerRef = useRef(null);
  const touchStartRef = useRef(null);

  const [testimonials, setTestimonials] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isVisible, setIsVisible] = useState(true); // Default to visible for instant rendering
  const [perView, setPerView] = useState(getPerView);
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);

  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Fetch live published reviews from backend (http://localhost:5174/admin/review-management) */
  const fetchPublishedReviews = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await axios.get(`${API_URL}/reviews`, {
        params: { status: "Published", limit: 100 },
      });
      let list = Array.isArray(res.data?.reviews)
        ? res.data.reviews
        : Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
        ? res.data
        : [];

      setTestimonials(list);
      setError(null);
    } catch (err) {
      console.error("Error loading home testimonials:", err);
      setError("Failed to load client testimonials.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPublishedReviews();

    // Re-fetch when browser window regains focus or after admin updates
    const handleFocus = () => fetchPublishedReviews();
    window.addEventListener("focus", handleFocus);
    window.addEventListener("alkaReviewUpdated", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("alkaReviewUpdated", handleFocus);
    };
  }, [fetchPublishedReviews]);

  const TOTAL = testimonials.length;

  /* Ensure enough clones so the viewport is always completely filled without white gaps */
  const clones = useMemo(() => {
    if (TOTAL === 0) return [];
    const list = [];
    while (list.length < Math.max(perView, MAX_PER_VIEW)) {
      list.push(...testimonials);
    }
    return list.slice(0, Math.max(perView, MAX_PER_VIEW));
  }, [testimonials, TOTAL, perView]);

  /* Reveal on scroll */
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    if (typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  /* Cards per screen: 3 desktop, 2 tablet, 1 mobile */
  useEffect(() => {
    const handleResize = () => setPerView(getPerView());
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  /* Pause while the browser tab is hidden */
  useEffect(() => {
    const handleVisibility = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  useEffect(() => () => clearTimeout(lockTimerRef.current), []);

  /* Lock so quick clicks can't break the animation */
  const lock = useCallback(() => {
    lockRef.current = true;
    clearTimeout(lockTimerRef.current);
    lockTimerRef.current = setTimeout(() => {
      lockRef.current = false;
    }, 1000);
  }, []);

  const unlock = useCallback(() => {
    clearTimeout(lockTimerRef.current);
    lockRef.current = false;
  }, []);

  const next = useCallback(() => {
    if (TOTAL === 0 || lockRef.current) return;
    lock();
    setAnimate(true);
    setIndex((current) => current + 1);
  }, [lock, TOTAL]);

  const prev = useCallback(() => {
    if (TOTAL === 0 || lockRef.current) return;
    lock();

    if (index === 0) {
      // jump to the cloned end without animation, then slide back one
      setAnimate(false);
      setIndex(TOTAL);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setAnimate(true);
          setIndex(TOTAL - 1);
        });
      });
    } else {
      setAnimate(true);
      setIndex((current) => current - 1);
    }
  }, [index, lock, TOTAL]);

  const goTo = useCallback(
    (target) => {
      if (TOTAL === 0 || lockRef.current || target === index % TOTAL) return;
      lock();
      setAnimate(true);
      setIndex(target);
    },
    [index, lock, TOTAL]
  );

  /* After sliding onto the cloned cards, silently jump back to the real ones */
  const handleTransitionEnd = (event) => {
    if (event.target !== trackRef.current || TOTAL === 0) return;

    if (index >= TOTAL) {
      setAnimate(false);
      setIndex(index - TOTAL);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setAnimate(true);
          unlock();
        });
      });
    } else {
      unlock();
    }
  };

  /* Automatic scroll, one card at a time */
  const isPaused = hoverPaused || tabHidden || reducedMotion;

  useEffect(() => {
    if (isPaused || !isVisible || TOTAL === 0) return undefined;
    const timer = setTimeout(next, AUTOPLAY_DELAY);
    return () => clearTimeout(timer);
  }, [index, isPaused, isVisible, next, TOTAL]);

  /* Swipe on touch screens */
  const handleTouchStart = (event) => {
    touchStartRef.current = event.touches[0].clientX;
    setHoverPaused(true);
  };

  const handleTouchEnd = (event) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    setHoverPaused(false);
    if (start === null) return;

    const distance = event.changedTouches[0].clientX - start;
    if (Math.abs(distance) > 50) {
      if (distance < 0) next();
      else prev();
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowRight") next();
    if (event.key === "ArrowLeft") prev();
  };

  const activeDot = TOTAL > 0 ? index % TOTAL : 0;

  return (
    <section
      ref={sectionRef}
      className={`home-testimonial ${isVisible ? "home-testimonial--visible" : ""}`}
      id="testimonials"
      aria-labelledby="home-testimonial-title"
    >
      {/* Background decoration */}
      <div className="home-testimonial__bg" aria-hidden="true">
        <span className="home-testimonial__orb home-testimonial__orb--one" />
        <span className="home-testimonial__orb home-testimonial__orb--two" />
        <span className="home-testimonial__big-quote">&ldquo;</span>
      </div>

      <div className="home-testimonial__container">
        {/* Heading */}
        <div className="home-testimonial__heading">
          <span className="home-testimonial__eyebrow">
            <span className="home-testimonial__eyebrow-line"></span>
            CLIENT TESTIMONIALS
            <span className="home-testimonial__eyebrow-line"></span>
          </span>

          <h2 className="home-testimonial__title" id="home-testimonial-title">
            What Our <span>Clients</span> Say
          </h2>

          <p className="home-testimonial__subtitle">
            Families, offices and businesses across Bhubaneswar trust Alka
            Drops for pure alkaline water, delivered fresh to their door.
          </p>
        </div>

        {/* Dynamic content rendering */}
        {isLoading ? (
          <div style={{ textAlign: "center", padding: "48px 16px", color: "var(--hts-muted)" }}>
            <p>Loading client testimonials...</p>
          </div>
        ) : error && TOTAL === 0 ? (
          <div style={{ textAlign: "center", padding: "48px 16px", color: "#e11d48" }}>
            <p>{error}</p>
          </div>
        ) : TOTAL === 0 ? (
          <div style={{ textAlign: "center", padding: "48px 16px", color: "var(--hts-muted)" }}>
            <p>No verified customer reviews published yet.</p>
          </div>
        ) : (
          <>
            {/* Slider */}
            <div
              className="home-testimonial__slider"
              role="region"
              aria-roledescription="carousel"
              aria-label="Client testimonials"
              tabIndex={0}
              onKeyDown={handleKeyDown}
              onMouseEnter={() => setHoverPaused(true)}
              onMouseLeave={() => setHoverPaused(false)}
              onFocus={() => setHoverPaused(true)}
              onBlur={() => setHoverPaused(false)}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <div className="home-testimonial__viewport">
                <div
                  ref={trackRef}
                  className="home-testimonial__track"
                  style={{
                    "--home-testimonial-per-view": perView,
                    transform: `translateX(-${index * (100 / perView)}%)`,
                    transition: animate ? undefined : "none",
                  }}
                  onTransitionEnd={handleTransitionEnd}
                  aria-live={isPaused ? "polite" : "off"}
                >
                  {testimonials.map((item, idx) => (
                    <div
                      className="home-testimonial__slide"
                      key={item._id || item.id || `real-${idx}`}
                    >
                      <TestimonialCard item={item} />
                    </div>
                  ))}

                  {clones.map((item, idx) => (
                    <div
                      className="home-testimonial__slide"
                      key={`clone-${item._id || item.id || idx}`}
                    >
                      <TestimonialCard item={item} hidden />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="home-testimonial__controls">
              <button
                type="button"
                className="home-testimonial__arrow"
                onClick={prev}
                aria-label="Previous testimonial"
              >
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M19 12H5M12 19L5 12L12 5"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              <div
                className="home-testimonial__dots"
                role="tablist"
                aria-label="Choose testimonial"
              >
                {testimonials.map((item, i) => (
                  <button
                    type="button"
                    key={item._id || item.id || `dot-${i}`}
                    role="tab"
                    aria-selected={activeDot === i}
                    aria-label={`Show testimonial ${i + 1}`}
                    className={`home-testimonial__dot ${
                      activeDot === i ? "home-testimonial__dot--active" : ""
                    }`}
                    onClick={() => goTo(i)}
                  />
                ))}
              </div>

              <button
                type="button"
                className="home-testimonial__arrow"
                onClick={next}
                aria-label="Next testimonial"
              >
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M5 12H19M12 5L19 12L12 19"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default HomeTestimonial;
