"use client";

import { Swiper, SwiperSlide } from "swiper/react";
import {
  Navigation,
  Pagination,
  A11y,
  Autoplay,
  Mousewheel,
} from "swiper/modules";

import ExampleSlide from "./ExampleSlide";
import gallery from "@/data/gallery";

import "@/styles/ExamplesGallery.scss";

const ExamplesGallery = () => {
  const swiperParams = {
    modules: [Navigation, Pagination, A11y, Autoplay, Mousewheel],
    spaceBetween: 10,
    slidesPerView: 1,
    navigation: true,
    pagination: { clickable: true },
    loop: gallery.length > 1,
    autoplay: { delay: 5000, pauseOnMouseEnter: true },
    mousewheel: { forceToAxis: true },
    a11y: { enabled: true },
    lazyPreloadPrevNext: 1,
    className: "gallery",
  };

  return (
    <section id="gallery">
      <h2>Примеры наших работ</h2>
      <Swiper {...swiperParams}>
        {gallery.map(({ src, alt }, index) => (
          <SwiperSlide key={`Example${index}`}>
            <ExampleSlide src={src} alt={alt} index={index} />
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
};

export default ExamplesGallery;
