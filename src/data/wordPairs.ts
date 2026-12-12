import type { WordPair } from "@/types/game";

export interface WordCategory {
  id: string;
  label: string;
  pairs: WordPair[];
}

export const WORD_CATEGORIES: WordCategory[] = [
  {
    id: "comida",
    label: "Comida & Bebida",
    pairs: [
      { civil: "Café", impostor: "Chá" },
      { civil: "Francesinha", impostor: "Tosta Mista" },
      { civil: "Pastel de Nata", impostor: "Bola de Berlim" },
      { civil: "Pizza", impostor: "Lasanha" },
      { civil: "Bacalhau", impostor: "Sardinha" },
      { civil: "Hambúrguer", impostor: "Cachorro-Quente" },
      { civil: "Gelado", impostor: "Mousse" },
      { civil: "Sumo de Laranja", impostor: "Limonada" },
      { civil: "Cerveja", impostor: "Sidra" },
      { civil: "Arroz", impostor: "Massa" },
      { civil: "Queijo", impostor: "Manteiga" },
      { civil: "Maçã", impostor: "Pera" },
      { civil: "Morango", impostor: "Framboesa" },
      { civil: "Chocolate", impostor: "Caramelo" },
      { civil: "Sopa", impostor: "Caldo Verde" },
    ],
  },
  {
    id: "lugares",
    label: "Lugares & Viagens",
    pairs: [
      { civil: "Praia", impostor: "Piscina" },
      { civil: "Hospital", impostor: "Farmácia" },
      { civil: "Aeroporto", impostor: "Estação de Comboios" },
      { civil: "Cinema", impostor: "Teatro" },
      { civil: "Biblioteca", impostor: "Livraria" },
      { civil: "Supermercado", impostor: "Mercado Municipal" },
      { civil: "Escola", impostor: "Universidade" },
      { civil: "Museu", impostor: "Galeria de Arte" },
      { civil: "Hotel", impostor: "Parque de Campismo" },
      { civil: "Restaurante", impostor: "Café de Bairro" },
      { civil: "Ginásio", impostor: "Estádio" },
      { civil: "Deserto", impostor: "Savana" },
      { civil: "Ilha", impostor: "Península" },
      { civil: "Castelo", impostor: "Palácio" },
      { civil: "Discoteca", impostor: "Bar" },
    ],
  },
  {
    id: "objetos",
    label: "Objetos",
    pairs: [
      { civil: "Telemóvel", impostor: "Tablet" },
      { civil: "Relógio", impostor: "Bússola" },
      { civil: "Guarda-Chuva", impostor: "Impermeável" },
      { civil: "Chave", impostor: "Cadeado" },
      { civil: "Óculos", impostor: "Binóculos" },
      { civil: "Espelho", impostor: "Janela" },
      { civil: "Mochila", impostor: "Mala de Viagem" },
      { civil: "Vela", impostor: "Lanterna" },
      { civil: "Cadeira", impostor: "Sofá" },
      { civil: "Faca", impostor: "Tesoura" },
      { civil: "Livro", impostor: "Revista" },
      { civil: "Guitarra", impostor: "Violino" },
      { civil: "Almofada", impostor: "Cobertor" },
      { civil: "Caneta", impostor: "Lápis" },
      { civil: "Escova de Dentes", impostor: "Fio Dentário" },
    ],
  },
  {
    id: "animais",
    label: "Animais",
    pairs: [
      { civil: "Cão", impostor: "Lobo" },
      { civil: "Gato", impostor: "Tigre" },
      { civil: "Golfinho", impostor: "Baleia" },
      { civil: "Águia", impostor: "Falcão" },
      { civil: "Cavalo", impostor: "Zebra" },
      { civil: "Abelha", impostor: "Vespa" },
      { civil: "Pato", impostor: "Cisne" },
      { civil: "Tubarão", impostor: "Polvo" },
      { civil: "Urso", impostor: "Panda" },
      { civil: "Cobra", impostor: "Lagarto" },
      { civil: "Coelho", impostor: "Lebre" },
      { civil: "Borboleta", impostor: "Libélula" },
      { civil: "Camelo", impostor: "Dromedário" },
      { civil: "Pinguim", impostor: "Foca" },
      { civil: "Coruja", impostor: "Morcego" },
    ],
  },
  {
    id: "desporto",
    label: "Desporto & Lazer",
    pairs: [
      { civil: "Futebol", impostor: "Futsal" },
      { civil: "Ténis", impostor: "Padel" },
      { civil: "Natação", impostor: "Surf" },
      { civil: "Ciclismo", impostor: "Motociclismo" },
      { civil: "Basquetebol", impostor: "Andebol" },
      { civil: "Xadrez", impostor: "Damas" },
      { civil: "Maratona", impostor: "Triatlo" },
      { civil: "Boxe", impostor: "Judo" },
      { civil: "Golfe", impostor: "Minigolfe" },
      { civil: "Voleibol", impostor: "Voleibol de Praia" },
      { civil: "Esqui", impostor: "Snowboard" },
      { civil: "Patinagem", impostor: "Skate" },
      { civil: "Pesca", impostor: "Caça" },
      { civil: "Yoga", impostor: "Pilates" },
      { civil: "Bowling", impostor: "Bilhar" },
    ],
  },
  {
    id: "profissoes",
    label: "Profissões & Personagens",
    pairs: [
      { civil: "Médico", impostor: "Enfermeiro" },
      { civil: "Bombeiro", impostor: "Polícia" },
      { civil: "Piloto", impostor: "Astronauta" },
      { civil: "Cozinheiro", impostor: "Pasteleiro" },
      { civil: "Professor", impostor: "Explicador" },
      { civil: "Advogado", impostor: "Juiz" },
      { civil: "Ator", impostor: "Cantor" },
      { civil: "Arquiteto", impostor: "Engenheiro" },
      { civil: "Pirata", impostor: "Viking" },
      { civil: "Detetive", impostor: "Espião" },
      { civil: "Fotógrafo", impostor: "Pintor" },
      { civil: "Mecânico", impostor: "Eletricista" },
      { civil: "Jornalista", impostor: "Escritor" },
      { civil: "Dentista", impostor: "Oftalmologista" },
      { civil: "Barbeiro", impostor: "Cabeleireiro" },
    ],
  },
  {
    id: "tech",
    label: "Cultura Pop & Tecnologia",
    pairs: [
      { civil: "Instagram", impostor: "TikTok" },
      { civil: "Netflix", impostor: "YouTube" },
      { civil: "Spotify", impostor: "Rádio" },
      { civil: "PlayStation", impostor: "Nintendo" },
      { civil: "Portátil", impostor: "Computador Fixo" },
      { civil: "Podcast", impostor: "Audiolivro" },
      { civil: "WhatsApp", impostor: "SMS" },
      { civil: "Wi-Fi", impostor: "Bluetooth" },
      { civil: "Drone", impostor: "Helicóptero" },
      { civil: "Robô", impostor: "Inteligência Artificial" },
      { civil: "Super-Homem", impostor: "Batman" },
      { civil: "Harry Potter", impostor: "Senhor dos Anéis" },
      { civil: "Email", impostor: "Carta" },
      { civil: "Ecrã Tátil", impostor: "Rato" },
      { civil: "Passaporte", impostor: "Cartão de Cidadão" },
    ],
  },
  {
    id: "natureza",
    label: "Natureza & Conceitos",
    pairs: [
      { civil: "Sol", impostor: "Lua" },
      { civil: "Chuva", impostor: "Neve" },
      { civil: "Vulcão", impostor: "Terramoto" },
      { civil: "Rio", impostor: "Lago" },
      { civil: "Floresta", impostor: "Selva" },
      { civil: "Relâmpago", impostor: "Trovão" },
      { civil: "Verão", impostor: "Primavera" },
      { civil: "Ouro", impostor: "Prata" },
      { civil: "Diamante", impostor: "Cristal" },
      { civil: "Fogo", impostor: "Fumo" },
      { civil: "Amanhecer", impostor: "Pôr do Sol" },
      { civil: "Montanha", impostor: "Colina" },
      { civil: "Oceano", impostor: "Mar" },
      { civil: "Vento", impostor: "Furacão" },
      { civil: "Sombra", impostor: "Reflexo" },
    ],
  },
];

export const PRESET_WORD_PAIRS: WordPair[] = WORD_CATEGORIES.flatMap(
  (category) => category.pairs
);

export function getPairsByCategory(categoryId: string | null): WordPair[] {
  if (!categoryId || categoryId === "ALL") {
    return PRESET_WORD_PAIRS;
  }
  const found = WORD_CATEGORIES.find((c) => c.id === categoryId);
  return found ? found.pairs : PRESET_WORD_PAIRS;
}
