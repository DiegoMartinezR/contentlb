import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay } from 'swiper/modules';
import 'swiper/css';

const DEFAULT_TESTIMONIALS = [
  {
    title: "Collaborating with Tanj was a game changer for us.",
    description: "We turned vague ideas into actionable plans and designs in record time.",
    name: "Sofia Kim",
    role: "Creative Director at Inno Labs",
    image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80"
  },
  {
    title: "Collaborating with Tanj was a game changer for us.",
    description: "We turned vague ideas into actionable plans and designs in record time.",
    name: "Sofia Kim",
    role: "Creative Director at Inno Labs",
    image: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80"
  },
  {
    title: "Collaborating with Tanj was a game changer for us.",
    description: "We turned vague ideas into actionable plans and designs in record time.",
    name: "Sofia Kim",
    role: "Creative Director at Inno Labs",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80"
  },
  {
    title: "Collaborating with Tanj was a game changer for us.",
    description: "We turned vague ideas into actionable plans and designs in record time.",
    name: "Sofia Kim",
    role: "Creative Director at Inno Labs",
    image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80"
  },
  {
    title: "Collaborating with Tanj was a game changer for us.",
    description: "We turned vague ideas into actionable plans and designs in record time.",
    name: "Sofia Kim",
    role: "Creative Director at Inno Labs",
    image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=200&q=80"
  }
];

const TestimonialsSimple = ({ items, data }) => {
  const swiperRef = useRef(null);

  // Normalize testimonies items with fallback if none exists
  const rawList = items && items.length > 0 ? items : DEFAULT_TESTIMONIALS;
  const testimonials = rawList.map((item, idx) => ({
    id: item.id || `testimony-${idx}`,
    title: item.title || item.name_title || "Collaborating with Tanj was a game changer for us.",
    description: item.description || "We turned vague ideas into actionable plans and designs in record time.",
    name: item.name || "Sofia Kim",
    role: item.role || item.profession || item.company || "Creative Director at Inno Labs",
    image: item.image
      ? item.image.startsWith('http') || item.image.startsWith('/')
        ? item.image
        : `/storage/images/testimony/${item.image}`
      : (DEFAULT_TESTIMONIALS[idx % DEFAULT_TESTIMONIALS.length].image)
  }));

  return (
    <section
      id={data?.element_id || 'testimonialsSimple'}
      className={`relative w-full py-16 sm:py-24 bg-white overflow-hidden ${data?.class_section || ''}`}
    >
      {/* Inject Epilogue font */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="true" />
      <link
        href="https://fonts.googleapis.com/css2?family=Epilogue:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&display=swap"
        rel="stylesheet"
      />

      <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12 sm:mb-16 max-w-[1000px] mx-auto">
          <div className="max-w-xl">
            <h2
              className="text-3xl sm:text-3xl lg:text-3xl font-normal text-neutral-900 tracking-tight leading-[1.15]"
              style={{ fontFamily: "'Epilogue', sans-serif" }}
            >
              {data?.title ? (
                <span dangerouslySetInnerHTML={{ __html: data.title }} />
              ) : (
                <>
                  What people <span className="italic font-serif">create</span> with Tanj?
                </>
              )}
            </h2>
          </div>

          <div className="max-w-md md:text-right">
            <p
              className="text-[14px] sm:text-[15px] lg:text-[16px] text-neutral-500 font-light leading-relaxed"
              style={{ fontFamily: "'Epilogue', sans-serif" }}
            >
              {data?.subtitle ||
                data?.description ||
                "From founders refining pitches to writers drafting faster, Tanj helps real people turn raw ideas into polished results. Here's how they describe the difference."}
            </p>
          </div>
        </div>

        {/* Carousel / Cards Row */}
        <div className="relative -mx-4 px-4 sm:mx-0 sm:px-0">
          <Swiper
            modules={[Autoplay]}
            onSwiper={(swiper) => (swiperRef.current = swiper)}
            spaceBetween={16}
            slidesPerView={1.15}
            grabCursor={true}
            autoplay={
              testimonials.length > 5
                ? {
                  delay: 5500,
                  disableOnInteraction: false,
                  pauseOnMouseEnter: true
                }
                : false
            }
            breakpoints={{
              640: {
                slidesPerView: 2,
                spaceBetween: 16
              },
              768: {
                slidesPerView: 3,
                spaceBetween: 18
              },
              1024: {
                slidesPerView: 4,
                spaceBetween: 18
              },
              1280: {
                slidesPerView: 5,
                spaceBetween: 20
              }
            }}
            className="!overflow-visible !py-5"
          >
            {testimonials.map((testimonial, idx) => (
              <SwiperSlide key={testimonial.id || idx} className="!h-auto flex">
                <div
                  className="group relative w-full rounded-[26px] bg-[#f4f4f4] p-5 sm:p-6 flex flex-col justify-between min-h-[360px] sm:min-h-[390px] overflow-hidden transition-all duration-500 ease-out cursor-pointer hover:-translate-y-2 hover:shadow-[0_18px_36px_-12px_rgba(162,81,57,0.15)]"
                >
                  {/* Hover Gradient Overlay between #fdb061 and #a25139 (Intensidad suave y reducida) */}
                  <div
                    className="absolute inset-0 rounded-[26px] opacity-0 group-hover:opacity-50 transition-all duration-500 ease-out pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(244, 244, 244, 0) 15%, #fdb061 55%, #a25139 100%)'
                    }}
                  />

                  {/* Ambient secondary radial blur for warm subtle glow */}
                  <div
                    className="absolute -bottom-10 -right-10 w-48 h-48 rounded-full opacity-0 group-hover:opacity-20 blur-2xl transition-all duration-500 ease-out pointer-events-none"
                    style={{
                      background: 'radial-gradient(circle, #fdb061 0%, #a25139 80%)'
                    }}
                  />

                  {/* Top: Comment Title & Description */}
                  <div className="relative z-10 flex-1">
                    <h3
                      className="font-medium text-[17px] sm:text-[18px] text-neutral-900 leading-[1.3] tracking-tight group-hover:text-neutral-900 transition-colors duration-300 line-clamp-2"
                      style={{ fontFamily: "'Epilogue', sans-serif" }}
                    >
                      {testimonial.title}
                    </h3>

                    <p
                      className="font-light text-[13px] sm:text-[14px] text-neutral-600 leading-[1.5] mt-2.5 group-hover:text-neutral-800 transition-colors duration-300 line-clamp-[7]"
                      style={{
                        fontFamily: "'Epilogue', sans-serif",
                        display: '-webkit-box',
                        WebkitLineClamp: 7,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}
                    >
                      {testimonial.description}
                    </p>
                  </div>

                  {/* Bottom: User avatar image, Name, Profession */}
                  <div className="relative z-10 flex items-center gap-3 mt-auto pt-5">
                    {testimonial.image ? (
                      <img
                        src={testimonial.image}
                        alt={testimonial.name}
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover ring-2 ring-white/70 shadow-sm flex-shrink-0 group-hover:ring-white transition-all duration-300"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          const fallback = document.createElement('div');
                          fallback.className =
                            'w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-neutral-300 flex items-center justify-center text-neutral-700 font-medium text-sm flex-shrink-0';
                          fallback.textContent = testimonial.name?.charAt(0) || 'U';
                          e.target.parentNode.insertBefore(fallback, e.target);
                        }}
                      />
                    ) : (
                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-neutral-300 flex items-center justify-center text-neutral-700 font-medium text-sm flex-shrink-0">
                        {testimonial.name?.charAt(0) || 'U'}
                      </div>
                    )}

                    <div className="flex flex-col min-w-0">
                      <span
                        className="font-medium text-[13px] sm:text-[14px] leading-tight text-neutral-900 truncate group-hover:text-neutral-900 transition-colors duration-300"
                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                      >
                        {testimonial.name}
                      </span>
                      <span
                        className="font-light text-[11px] sm:text-[12px] leading-tight text-neutral-500 truncate group-hover:text-neutral-700 transition-colors duration-300 mt-0.5"
                        style={{ fontFamily: "'Epilogue', sans-serif" }}
                      >
                        {testimonial.role}
                      </span>
                    </div>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSimple;
