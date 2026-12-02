"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

type RegistrationStatus = "checking" | "open" | "closed";

const RegistrationContext = createContext<RegistrationStatus>("checking");

export function RegistrationStatusProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<RegistrationStatus>("checking");

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/registrations/options", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Registration status unavailable");
        return response.json() as Promise<{ available?: boolean }>;
      })
      .then((data) => {
        setStatus(data.available === true ? "open" : "closed");
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setStatus("closed");
      });

    return () => controller.abort();
  }, []);

  return (
    <RegistrationContext.Provider value={status}>
      {children}
    </RegistrationContext.Provider>
  );
}

type RegistrationCTAProps = {
  variant: "header" | "hero" | "banner";
};

export function RegistrationCTA({ variant }: RegistrationCTAProps) {
  const status = useContext(RegistrationContext);
  const isOpen = status === "open";

  const styles = {
    header: "inline-flex items-center rounded-full bg-[#d1b36d] px-4 py-2.5 text-xs font-bold text-[#17372d] transition hover:bg-[#e2ca8d]",
    hero: "inline-flex items-center rounded-full bg-[#d1b36d] px-7 py-4 text-sm font-bold text-[#17372d] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#e4cb8a]",
    banner: "mt-8 inline-flex items-center rounded-full bg-[#d1b36d] px-7 py-4 text-sm font-bold text-[#17372d] transition hover:bg-[#e4cb8a]",
  };

  const labels = {
    header: isOpen ? "Daftar" : "Belum Dibuka",
    hero: isOpen ? "Mulai Pendaftaran" : "Pendaftaran Belum Dibuka",
    banner: isOpen ? "Daftar Sekarang" : "Pendaftaran Belum Dibuka",
  };

  if (status === "checking") {
    return (
      <span className={`${styles[variant]} cursor-wait opacity-70`} aria-live="polite">
        Memeriksa...
      </span>
    );
  }

  return (
    <Link
      href="/pendaftaran"
      aria-label={isOpen ? "Mulai pendaftaran" : "Pendaftaran belum dibuka"}
      className={styles[variant]}
    >
      {labels[variant]}
      {isOpen && <ArrowUpRight className="ml-2" size={variant === "header" ? 14 : 16} />}
    </Link>
  );
}
