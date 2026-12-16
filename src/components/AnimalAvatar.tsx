"use client";

import type { ReactNode } from "react";
import {
  getAnimalByAvatarUrl,
  getAnimalById,
  getDeterministicAnimalId,
} from "@/data/animals";

interface AnimalAvatarProps {
  avatarUrl?: string | null;
  username?: string;
  size?: number;
  className?: string;
}

function renderAnimalFace(id: string): ReactNode {
  switch (id) {
    case "fox":
      return (
        <>
          <polygon points="15,24 22,8 34,20" fill="#EA580C" />
          <polygon points="49,24 42,8 30,20" fill="#EA580C" />
          <polygon points="18,22 23,12 30,20" fill="#FDBA74" />
          <polygon points="46,22 41,12 34,20" fill="#FDBA74" />
          <ellipse cx="32" cy="36" rx="18" ry="15" fill="#F97316" />
          <path d="M15 36 Q32 49 49 36 Q43 50 32 51 Q21 50 15 36Z" fill="#FFF7ED" />
          <circle cx="25" cy="33" r="2.6" fill="#18181B" />
          <circle cx="39" cy="33" r="2.6" fill="#18181B" />
          <circle cx="25.8" cy="32.2" r="0.9" fill="#FFFFFF" />
          <circle cx="39.8" cy="32.2" r="0.9" fill="#FFFFFF" />
          <ellipse cx="32" cy="41" rx="3.2" ry="2.2" fill="#18181B" />
          <path d="M29 45 Q32 47.5 35 45" stroke="#18181B" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </>
      );
    case "panda":
      return (
        <>
          <circle cx="18" cy="18" r="7" fill="#18181B" />
          <circle cx="46" cy="18" r="7" fill="#18181B" />
          <circle cx="32" cy="34" r="18" fill="#FFFFFF" stroke="#18181B" strokeWidth="2" />
          <ellipse cx="24" cy="32" rx="5.2" ry="6.2" transform="rotate(-15 24 32)" fill="#18181B" />
          <ellipse cx="40" cy="32" rx="5.2" ry="6.2" transform="rotate(15 40 32)" fill="#18181B" />
          <circle cx="24.5" cy="31.5" r="2" fill="#FFFFFF" />
          <circle cx="39.5" cy="31.5" r="2" fill="#FFFFFF" />
          <ellipse cx="32" cy="39" rx="3.2" ry="2.2" fill="#18181B" />
          <path d="M28 43.5 Q32 46 36 43.5" stroke="#18181B" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </>
      );
    case "wolf":
      return (
        <>
          <polygon points="15,25 21,8 31,20" fill="#475569" />
          <polygon points="49,25 43,8 33,20" fill="#475569" />
          <polygon points="18,22 22,12 28,20" fill="#CBD5E1" />
          <polygon points="46,22 42,12 36,20" fill="#CBD5E1" />
          <ellipse cx="32" cy="36" rx="18" ry="15" fill="#64748B" />
          <path d="M18 36 Q32 48 46 36 Q42 50 32 51 Q22 50 18 36Z" fill="#E2E8F0" />
          <circle cx="25" cy="33" r="2.6" fill="#FBBF24" />
          <circle cx="39" cy="33" r="2.6" fill="#FBBF24" />
          <circle cx="25" cy="33" r="1.2" fill="#09090B" />
          <circle cx="39" cy="33" r="1.2" fill="#09090B" />
          <ellipse cx="32" cy="40" rx="3.2" ry="2.3" fill="#0F172A" />
          <path d="M28 44.5 Q32 47 36 44.5" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </>
      );
    case "owl":
      return (
        <>
          <polygon points="15,20 20,11 26,19" fill="#6D28D9" />
          <polygon points="49,20 44,11 38,19" fill="#6D28D9" />
          <circle cx="32" cy="35" r="18" fill="#7C3AED" />
          <circle cx="24" cy="32" r="7.5" fill="#FAF5FF" />
          <circle cx="40" cy="32" r="7.5" fill="#FAF5FF" />
          <circle cx="24.5" cy="32" r="3.2" fill="#18181B" />
          <circle cx="39.5" cy="32" r="3.2" fill="#18181B" />
          <circle cx="25.5" cy="31" r="1.1" fill="#FFFFFF" />
          <circle cx="40.5" cy="31" r="1.1" fill="#FFFFFF" />
          <polygon points="29,37 35,37 32,44" fill="#F59E0B" />
        </>
      );
    case "tiger":
      return (
        <>
          <circle cx="17" cy="19" r="6" fill="#EA580C" />
          <circle cx="47" cy="19" r="6" fill="#EA580C" />
          <circle cx="32" cy="35" r="18" fill="#FB923C" />
          <path d="M28 19 L32 25 L36 19" stroke="#18181B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M16 32 L21 33 M16 37 L20 37" stroke="#18181B" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M48 32 L43 33 M48 37 L44 37" stroke="#18181B" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="32" cy="42" rx="9" ry="7" fill="#FFF7ED" />
          <circle cx="25" cy="32" r="2.5" fill="#18181B" />
          <circle cx="39" cy="32" r="2.5" fill="#18181B" />
          <polygon points="29,38 35,38 32,42" fill="#EC4899" />
          <path d="M28 45 Q32 47.5 36 45" stroke="#18181B" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </>
      );
    case "penguin":
      return (
        <>
          <circle cx="32" cy="35" r="18" fill="#1E293B" />
          <path d="M19 37 C19 25, 29 24, 32 30 C35 24, 45 25, 45 37 C45 48, 39 51, 32 51 C25 51, 19 48, 19 37 Z" fill="#FFFFFF" />
          <circle cx="25.5" cy="32" r="2.4" fill="#0F172A" />
          <circle cx="38.5" cy="32" r="2.4" fill="#0F172A" />
          <circle cx="26.2" cy="31.2" r="0.8" fill="#FFFFFF" />
          <circle cx="39.2" cy="31.2" r="0.8" fill="#FFFFFF" />
          <polygon points="28,37 36,37 32,43" fill="#F59E0B" />
          <circle cx="21" cy="38" r="2.4" fill="#FDA4AF" />
          <circle cx="43" cy="38" r="2.4" fill="#FDA4AF" />
        </>
      );
    case "koala":
      return (
        <>
          <circle cx="14" cy="28" r="9" fill="#94A3B8" />
          <circle cx="50" cy="28" r="9" fill="#94A3B8" />
          <circle cx="14" cy="28" r="5" fill="#E2E8F0" />
          <circle cx="50" cy="28" r="5" fill="#E2E8F0" />
          <circle cx="32" cy="35" r="16.5" fill="#94A3B8" />
          <circle cx="25" cy="32" r="2.4" fill="#18181B" />
          <circle cx="39" cy="32" r="2.4" fill="#18181B" />
          <ellipse cx="32" cy="37" rx="4.2" ry="6" fill="#334155" />
          <path d="M28 45.5 Q32 48 36 45.5" stroke="#18181B" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </>
      );
    case "cat":
      return (
        <>
          <polygon points="15,26 19,10 30,20" fill="#EC4899" />
          <polygon points="49,26 45,10 34,20" fill="#EC4899" />
          <polygon points="18,23 20.5,14 27,20" fill="#FBCFE8" />
          <polygon points="46,23 43.5,14 37,20" fill="#FBCFE8" />
          <ellipse cx="32" cy="36" rx="17" ry="15" fill="#F472B6" />
          <circle cx="25" cy="33" r="2.5" fill="#18181B" />
          <circle cx="39" cy="33" r="2.5" fill="#18181B" />
          <polygon points="30,38 34,38 32,41" fill="#FCE7F3" />
          <path d="M28 43 Q32 45.5 36 43" stroke="#18181B" strokeWidth="1.7" strokeLinecap="round" fill="none" />
          <path d="M12 36 L20 37 M12 40 L20 40 M52 36 L44 37 M52 40 L44 40" stroke="#831843" strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    case "bear":
      return (
        <>
          <circle cx="17" cy="18" r="6.5" fill="#92400E" />
          <circle cx="47" cy="18" r="6.5" fill="#92400E" />
          <circle cx="17" cy="18" r="3.3" fill="#FDE68A" />
          <circle cx="47" cy="18" r="3.3" fill="#FDE68A" />
          <circle cx="32" cy="35" r="18" fill="#B45309" />
          <ellipse cx="32" cy="40" rx="8.5" ry="6.8" fill="#FDE68A" />
          <circle cx="25" cy="31" r="2.5" fill="#18181B" />
          <circle cx="39" cy="31" r="2.5" fill="#18181B" />
          <ellipse cx="32" cy="37.5" rx="3.2" ry="2.2" fill="#18181B" />
          <path d="M28.5 42.5 Q32 45 35.5 42.5" stroke="#18181B" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </>
      );
    case "rabbit":
      return (
        <>
          <ellipse cx="24" cy="16" rx="4.5" ry="12" fill="#F9A8D4" />
          <ellipse cx="40" cy="16" rx="4.5" ry="12" fill="#F9A8D4" />
          <ellipse cx="24" cy="16" rx="2.3" ry="8.5" fill="#FDF2F8" />
          <ellipse cx="40" cy="16" rx="2.3" ry="8.5" fill="#FDF2F8" />
          <ellipse cx="32" cy="38" rx="16.5" ry="14.5" fill="#FBCFE8" />
          <circle cx="26" cy="35" r="2.4" fill="#18181B" />
          <circle cx="38" cy="35" r="2.4" fill="#18181B" />
          <ellipse cx="32" cy="40" rx="2.6" ry="1.9" fill="#EC4899" />
          <path d="M29 44 Q32 46.5 35 44" stroke="#18181B" strokeWidth="1.7" strokeLinecap="round" fill="none" />
        </>
      );
    case "frog":
      return (
        <>
          <circle cx="22" cy="21" r="7" fill="#22C55E" />
          <circle cx="42" cy="21" r="7" fill="#22C55E" />
          <ellipse cx="32" cy="37" rx="18" ry="14" fill="#4ADE80" />
          <circle cx="22" cy="21" r="4.2" fill="#FFFFFF" />
          <circle cx="42" cy="21" r="4.2" fill="#FFFFFF" />
          <circle cx="22" cy="21" r="2.2" fill="#18181B" />
          <circle cx="42" cy="21" r="2.2" fill="#18181B" />
          <circle cx="21" cy="37" r="2.5" fill="#86EFAC" />
          <circle cx="43" cy="37" r="2.5" fill="#86EFAC" />
          <path d="M23 39 Q32 46 41 39" stroke="#14532D" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </>
      );
    case "lion":
      return (
        <>
          <circle cx="32" cy="34" r="22" fill="#B45309" />
          <circle cx="19" cy="21" r="5" fill="#F59E0B" />
          <circle cx="45" cy="21" r="5" fill="#F59E0B" />
          <circle cx="32" cy="35" r="15" fill="#FBBF24" />
          <ellipse cx="32" cy="40" rx="7" ry="5.5" fill="#FEF3C7" />
          <circle cx="26" cy="32" r="2.3" fill="#18181B" />
          <circle cx="38" cy="32" r="2.3" fill="#18181B" />
          <polygon points="29.5,37 34.5,37 32,40.5" fill="#78350F" />
          <path d="M28.5 42.5 Q32 45 35.5 42.5" stroke="#78350F" strokeWidth="1.7" strokeLinecap="round" fill="none" />
        </>
      );
    case "dog":
      return (
        <>
          <ellipse cx="15" cy="30" rx="5.5" ry="12" transform="rotate(14 15 30)" fill="#78350F" />
          <ellipse cx="49" cy="30" rx="5.5" ry="12" transform="rotate(-14 49 30)" fill="#78350F" />
          <circle cx="32" cy="35" r="17" fill="#D97706" />
          <ellipse cx="32" cy="41" rx="8.5" ry="6.5" fill="#FEF3C7" />
          <circle cx="25.5" cy="31" r="2.5" fill="#18181B" />
          <circle cx="38.5" cy="31" r="2.5" fill="#18181B" />
          <ellipse cx="32" cy="38" rx="3.4" ry="2.4" fill="#18181B" />
          <path d="M30 43.5 Q32 47.5 34 43.5" fill="#F43F5E" />
        </>
      );
    case "octopus":
      return (
        <>
          <circle cx="32" cy="31" r="16.5" fill="#A855F7" />
          <circle cx="20" cy="48" r="4" fill="#9333EA" />
          <circle cx="28" cy="49" r="4" fill="#9333EA" />
          <circle cx="36" cy="49" r="4" fill="#9333EA" />
          <circle cx="44" cy="48" r="4" fill="#9333EA" />
          <circle cx="26" cy="30" r="3" fill="#FFFFFF" />
          <circle cx="38" cy="30" r="3" fill="#FFFFFF" />
          <circle cx="26.5" cy="30" r="1.5" fill="#18181B" />
          <circle cx="38.5" cy="30" r="1.5" fill="#18181B" />
          <path d="M27 37 Q32 41 37 37" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" fill="none" />
        </>
      );
    case "shark":
      return (
        <>
          <polygon points="32,8 25,22 39,22" fill="#0284C7" />
          <ellipse cx="32" cy="36" rx="18" ry="15" fill="#0EA5E9" />
          <path d="M18 39 Q32 50 46 39 Q42 50 32 51 Q22 50 18 39Z" fill="#F0F9FF" />
          <circle cx="24" cy="32" r="2.5" fill="#0F172A" />
          <circle cx="40" cy="32" r="2.5" fill="#0F172A" />
          <path d="M23 41 L26 44 L29 41 L32 44 L35 41 L38 44 L41 41" stroke="#0F172A" strokeWidth="1.6" strokeLinejoin="round" fill="none" />
        </>
      );
    case "duck":
    default:
      return (
        <>
          <circle cx="32" cy="35" r="17.5" fill="#FACC15" />
          <circle cx="25" cy="31" r="2.5" fill="#18181B" />
          <circle cx="39" cy="31" r="2.5" fill="#18181B" />
          <ellipse cx="32" cy="39" rx="7.5" ry="4.5" fill="#F97316" />
          <path d="M27 39 Q32 41.5 37 39" stroke="#9A3412" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </>
      );
  }
}

export function AnimalAvatar({
  avatarUrl,
  username = "Jogador",
  size = 36,
  className = "",
}: AnimalAvatarProps) {
  const fromUrl = getAnimalByAvatarUrl(avatarUrl);
  const fallbackId = getDeterministicAnimalId(username);
  const animal = fromUrl ?? getAnimalById(fallbackId);

  const isTrustedGoogleAvatar =
    typeof avatarUrl === "string" &&
    avatarUrl.startsWith("https://lh3.googleusercontent.com/");

  if (isTrustedGoogleAvatar) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={username}
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        className={`rounded-full object-cover shrink-0 border border-[var(--ga-border)] ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full shrink-0 overflow-hidden border border-[var(--ga-border)] ${className}`}
      style={{ width: size, height: size, backgroundColor: animal.bg }}
      aria-label={animal.name}
    >
      <svg
        viewBox="0 0 64 64"
        width={size}
        height={size}
        fill="none"
        aria-hidden="true"
      >
        {renderAnimalFace(animal.id)}
      </svg>
    </span>
  );
}
