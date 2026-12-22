import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchSlides } from "../../features/slides/slideThunk";
import Row from "../ui/Row";
import Section from "../ui/Section";
import { Star } from "lucide-react";
import Heading from "../ui/Heading";

const BASE_URL = process.env.REACT_APP_API_URL_IMAGE;

const imgSrc = (path) => {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `${BASE_URL}${path}`;
};

export default function ReportCard() {
  const dispatch = useDispatch();
  const location = useLocation();
  const containerRef = useRef(null);
  const isHoveredRef = useRef(false);
  const isDraggingRef = useRef(false);

  const [activeDot, setActiveDot] = useState(0);

  const { slides } = useSelector((state) => state.slides);
  const sectionData = slides?.find((item) => item.section === "reportCard");

  useEffect(() => {
    dispatch(fetchSlides());
  }, [dispatch]);

  const currentPage = useMemo(() => {
    const path = location.pathname.toLowerCase();
    if (path === "/") return "home";
    return path.replace("/", "");
  }, [location.pathname]);

  const shouldShow = sectionData?.showOnPages?.includes(currentPage);

  const reviews = useMemo(
    () =>
      sectionData?.reportCardSlides?.filter((s) => s.status !== "inactive") ||
      [],
    [sectionData],
  );

  const totalDots = reviews.length;

  const tripleReviews = useMemo(() => {
    if (!reviews.length) return [];
    return [...reviews, ...reviews, ...reviews];
  }, [reviews]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !reviews.length) return;

    const initScroll = () => {
      const W = container.scrollWidth / 3;
      const prevBehavior = container.style.scrollBehavior;
      container.style.scrollBehavior = "auto";
      container.scrollLeft = W;
      container.style.scrollBehavior = prevBehavior;
    };

    initScroll();
    const timer = setTimeout(initScroll, 50);

    const handleScroll = () => {
      const W = container.scrollWidth / 3;
      if (W <= 0) return;

      if (container.scrollLeft >= 2 * W) {
        const prevBehavior = container.style.scrollBehavior;
        container.style.scrollBehavior = "auto";
        container.scrollLeft -= W;
        container.style.scrollBehavior = prevBehavior;
      } else if (container.scrollLeft < W) {
        const prevBehavior = container.style.scrollBehavior;
        container.style.scrollBehavior = "auto";
        container.scrollLeft += W;
        container.style.scrollBehavior = prevBehavior;
      }

      const firstCard = container.children[0];
      if (firstCard && totalDots > 0) {
        const gap = 24;
        const cardWidth = firstCard.offsetWidth + gap;
        const scrolledIndex = Math.round(container.scrollLeft / cardWidth);
        const realIndex = ((scrolledIndex % totalDots) + totalDots) % totalDots;
        setActiveDot(realIndex);
      }
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", initScroll);

    let startX;
    let scrollLeftVal;

    const handleMouseDown = (e) => {
      isDraggingRef.current = true;
      startX = e.pageX - container.offsetLeft;
      scrollLeftVal = container.scrollLeft;
      container.style.scrollBehavior = "auto";
    };

    const handleMouseLeave = () => {
      isDraggingRef.current = false;
      isHoveredRef.current = false;
    };

    const handleMouseEnter = () => {
      isHoveredRef.current = true;
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
      container.style.scrollBehavior = "smooth";
    };

    const handleMouseMove = (e) => {
      if (!isDraggingRef.current) return;
      e.preventDefault();
      const x = e.pageX - container.offsetLeft;
      const walk = (x - startX) * 1.5;
      container.scrollLeft = scrollLeftVal - walk;
    };

    container.addEventListener("mousedown", handleMouseDown);
    container.addEventListener("mouseenter", handleMouseEnter);
    container.addEventListener("mouseleave", handleMouseLeave);
    container.addEventListener("mouseup", handleMouseUp);
    container.addEventListener("mousemove", handleMouseMove);

    const autoScrollInterval = setInterval(() => {
      if (isHoveredRef.current || isDraggingRef.current) return;
      const firstCard = container.children[0];
      if (!firstCard) return;

      const gap = 24;
      const cardWidth = firstCard.offsetWidth + gap;
      container.scrollBy({
        left: cardWidth,
        behavior: "smooth",
      });
    }, 3000);

    return () => {
      clearTimeout(timer);
      clearInterval(autoScrollInterval);
      container.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", initScroll);
      container.removeEventListener("mousedown", handleMouseDown);
      container.removeEventListener("mouseenter", handleMouseEnter);
      container.removeEventListener("mouseleave", handleMouseLeave);
      container.removeEventListener("mouseup", handleMouseUp);
      container.removeEventListener("mousemove", handleMouseMove);
    };
  }, [reviews.length, totalDots]);

  const goToDot = useCallback(
    (index) => {
      const container = containerRef.current;
      if (!container || !totalDots) return;

      const firstCard = container.children[0];
      if (!firstCard) return;

      const gap = 24;
      const cardWidth = firstCard.offsetWidth + gap;

      const targetIndex = totalDots + index;
      container.scrollTo({
        left: targetIndex * cardWidth,
        behavior: "smooth",
      });
      setActiveDot(index);
    },
    [totalDots],
  );

  if (!sectionData) return null;
  if (!shouldShow) return null;
  if (!reviews.length) return null;

  return (
    <Section>
      {sectionData?.reportCardTitle && (
        <Heading title={sectionData.reportCardTitle} />
      )}
      <Row>
        <div
          ref={containerRef}
          className="flex gap-6 overflow-x-auto py-2 cursor-grab active:cursor-grabbing select-none snap-x snap-mandatory scroll-smooth"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {tripleReviews.map((review, index) => (
            <div
              key={`${review._id || "review"}-${index}`}
              className="w-[88%] sm:w-[calc((100%-24px)/2)] lg:w-[calc((100%-48px)/3)] flex-shrink-0 snap-start rounded-[24px] border border-gray-200 bg-[#FAFAF5] p-4 shadow-sm overflow-hidden flex flex-col"
            >
              <div className="grid grid-cols-2 gap-2">
                <div className="relative rounded-[14px] overflow-hidden">
                  <img
                    src={imgSrc(review.beforeImage)}
                    alt={`${review.name} before`}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-[180px] object-cover pointer-events-none"
                  />
                  <div className="absolute bottom-2 left-2 right-2 bg-[#0f2c5c]/90 text-white text-center text-sm font-semibold py-1 rounded-md">
                    {review.beforeMonth}
                  </div>
                </div>
                <div className="relative rounded-[14px] overflow-hidden">
                  <img
                    src={imgSrc(review.afterImage)}
                    alt={`${review.name} after`}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-[180px] object-cover pointer-events-none"
                  />
                  <div className="absolute bottom-2 left-2 right-2 bg-[#0f2c5c]/90 text-white text-center text-sm font-semibold py-1 rounded-md">
                    {review.afterMonth}
                  </div>
                </div>
              </div>

              <div className="mt-4 text-left flex-1 flex flex-col justify-between">
                <div>
                  <span className="inline-block bg-gray-100 text-gray-700 text-[13px] font-medium px-2 py-1 rounded-md">
                    {review.stage}
                  </span>

                  <h2 className="mt-2 text-[20px] font-bold text-[#0f2c5c]">
                    {review.title}
                  </h2>

                  <p className="mt-2 text-gray-600 text-[15px] leading-6">
                    {review.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-1">
                  <span className="font-bold text-gray-800">
                    {review.name},
                  </span>
                  <span className="text-gray-500">{review.age}</span>
                  <span className="text-yellow-500">
                    <Star
                      size={18}
                      fill={"#fbbf24"}
                      className={"text-yellow-400"}
                    />
                  </span>
                  <span className="font-semibold text-gray-700">
                    {review.rating}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {totalDots > 1 && (
          <div className="flex items-center justify-center gap-2 mt-4">
            {reviews.map((_, index) => (
              <button
                key={index}
                onClick={() => goToDot(index)}
                aria-label={`Go to slide ${index + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  activeDot === index ? "w-10 bg-primary" : "w-5 bg-gray-300"
                }`}
              />
            ))}
          </div>
        )}
      </Row>
    </Section>
  );
}
