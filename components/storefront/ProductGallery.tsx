"use client";

import { useState } from "react";

interface Props {
  images: string[];
  productName: string;
}

export default function ProductGallery({ images, productName }: Props) {
  const [activeIdx, setActiveIdx] = useState(0);

  return (
    <>
      <div className="pdp-main-img">
        {images.length > 0 ? (
          <img src={images[activeIdx]} alt={`${productName} - 圖片 ${activeIdx + 1}`} />
        ) : (
          <div style={{ width: "100%", height: "100%", background: "linear-gradient(145deg, #F5F0E8, #DDD5C5)" }} />
        )}
      </div>
      {images.length > 1 && (
        <div className="pdp-thumbs">
          {images.map((img, i) => (
            <div
              key={i}
              className={`pdp-thumb ${i === activeIdx ? "active" : ""}`}
              onClick={() => setActiveIdx(i)}
              role="button"
              aria-label={`圖片 ${i + 1}`}
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && setActiveIdx(i)}
            >
              <img src={img} alt={`${productName} - 縮圖 ${i + 1}`} />
            </div>
          ))}
        </div>
      )}
      {images.length === 0 && (
        <div className="pdp-thumbs">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className={`pdp-thumb ${i === 0 ? "active" : ""}`} />
          ))}
        </div>
      )}
    </>
  );
}
