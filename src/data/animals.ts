export interface AnimalDef {
  id: string;
  name: string;
  gender: "m" | "f";
  bg: string;
}

export const CARTOON_ANIMALS: AnimalDef[] = [
  { id: "fox", name: "Raposa", gender: "f", bg: "#FFE4CC" },
  { id: "panda", name: "Panda", gender: "m", bg: "#E4E4E7" },
  { id: "wolf", name: "Lobo", gender: "m", bg: "#DBEAFE" },
  { id: "owl", name: "Coruja", gender: "f", bg: "#EDE9FE" },
  { id: "tiger", name: "Tigre", gender: "m", bg: "#FFEDD5" },
  { id: "penguin", name: "Pinguim", gender: "m", bg: "#E0F2FE" },
  { id: "koala", name: "Coala", gender: "m", bg: "#E2E8F0" },
  { id: "cat", name: "Gato", gender: "m", bg: "#FCE7F3" },
  { id: "bear", name: "Urso", gender: "m", bg: "#FDE68A" },
  { id: "rabbit", name: "Coelho", gender: "m", bg: "#FCE7F3" },
  { id: "frog", name: "Sapo", gender: "m", bg: "#DCFCE7" },
  { id: "lion", name: "Leão", gender: "m", bg: "#FEF3C7" },
  { id: "dog", name: "Cão", gender: "m", bg: "#FEE2E2" },
  { id: "octopus", name: "Polvo", gender: "m", bg: "#F3E8FF" },
  { id: "shark", name: "Tubarão", gender: "m", bg: "#CFFAFE" },
  { id: "duck", name: "Pato", gender: "m", bg: "#FEF9C3" },
];

const ADJECTIVES: Array<{ m: string; f: string }> = [
  { m: "Veloz", f: "Veloz" },
  { m: "Sábio", f: "Sábia" },
  { m: "Astuto", f: "Astuta" },
  { m: "Bravo", f: "Brava" },
  { m: "Curioso", f: "Curiosa" },
  { m: "Zen", f: "Zen" },
  { m: "Ágil", f: "Ágil" },
  { m: "Ninja", f: "Ninja" },
  { m: "Fixe", f: "Fixe" },
  { m: "Lendário", f: "Lendária" },
];

export function generateRandomAnimalIdentity(rng: () => number = Math.random): {
  username: string;
  avatarUrl: string;
} {
  const animal =
    CARTOON_ANIMALS[Math.floor(rng() * CARTOON_ANIMALS.length)] ??
    CARTOON_ANIMALS[0]!;
  const adj =
    ADJECTIVES[Math.floor(rng() * ADJECTIVES.length)] ?? ADJECTIVES[0]!;
  const suffix = Math.floor(10 + rng() * 90);
  const adjText = animal.gender === "f" ? adj.f : adj.m;

  return {
    username: `${animal.name} ${adjText} ${suffix}`,
    avatarUrl: `animal:${animal.id}`,
  };
}

export function getAnimalById(id: string): AnimalDef {
  return CARTOON_ANIMALS.find((a) => a.id === id) ?? CARTOON_ANIMALS[0]!;
}

export function getAnimalByAvatarUrl(
  avatarUrl: string | null | undefined
): AnimalDef | null {
  if (!avatarUrl || !avatarUrl.startsWith("animal:")) return null;
  const id = avatarUrl.slice("animal:".length);
  return CARTOON_ANIMALS.find((a) => a.id === id) ?? null;
}

export function getDeterministicAnimalId(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return CARTOON_ANIMALS[hash % CARTOON_ANIMALS.length]?.id ?? "fox";
}
