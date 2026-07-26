"use client";

import { useEffect, useState } from "react";

import "@/styles/CookieBanner.scss";

const STORAGE_KEY = "cookie-banner-dismissed";

const CookieBanner = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem(STORAGE_KEY);
    if (!dismissed) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsVisible(true);
    }
  }, []);

  const handleDismiss = () => {
    localStorage.setItem(STORAGE_KEY, "true");
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="cookie-banner" role="dialog" aria-live="polite">
      <p className="cookie-banner-text">
        Пользуясь сайтом, вы соглашаетесь с{" "}
        <a
          href="/policy.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="cookie-banner-link"
        >
          Политикой конфиденциальности
        </a>
        .
      </p>
      <button onClick={handleDismiss} className="cookie-banner-button">
        Ок
      </button>
    </div>
  );
};

export default CookieBanner;