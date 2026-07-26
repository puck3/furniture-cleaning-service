import Image from "next/image";
import React from "react";

interface ExampleSlideProps {
  src: string;
  alt: string;
  index: number;
}

const ExampleSlide: React.FC<ExampleSlideProps> = ({ src, alt, index }) => {
  return (
    <div className="image-container">
      <Image
        src={src}
        alt={alt}
        className="example-image"
        width={1920}
        height={1440}
        priority={index === 0}
        loading={index === 0 ? "eager" : "lazy"}
      />
    </div>
  );
};

export default ExampleSlide;
