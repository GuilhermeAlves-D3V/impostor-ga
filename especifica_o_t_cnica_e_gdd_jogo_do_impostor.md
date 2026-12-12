# Project Blueprint: Jogo do Impostor (Multiplayer Party Game)

## 1. Visão Geral do Projeto

Aplicação web/mobile-first multiplayer em tempo real (baseada em salas privadas) inspirada em jogos de dedução social (*Undercover*, *Spyfall*, *Mr. White*). Os jogadores conectam-se através dos seus telemóveis utilizando contas individuais, entram numa sala gerida por um **Party Leader** e jogam rondas de pistas verbais e votação.

## 2. Arquitetura, Stack Tecnológica e Deploy

* **Frontend:** React / Next.js (App Router, Mobile-First UI, Tailwind CSS).
* **Backend & Real-Time:** **Firebase** (Firebase Authentication para contas, Cloud Firestore para salas/estado em tempo real via `onSnapshot`, baralhos personalizados e estatísticas; Cloud Functions ou Firestore Security Rules para validação segura).
* **Hospedagem & CI/CD:** Código versionado no **GitHub** com deploy contínuo na **Vercel**, garantindo acesso público imediato via URL para qualquer pessoa no telemóvel sem necessidade de instalação.

## 3. Identidade Visual e UI/UX (Design System "GA")

* **Esquema de Cores ("Apps GA"):** A interface deve seguir rigorosamente a identidade visual e paleta de cores padrão das aplicações **GA** (ex: consultar variáveis de tema/CSS ou componentes base do ecossistema GA no repositório/contexto, mantendo consistência de cores primárias, secundárias, fundos, estados de alerta e tipografia).
* **Mobile-First:** Botões grandes de fácil toque, navegação limpa com uma mão e suporte nativo a eventos tácteis (`onTouchStart`/`onTouchEnd`).

## 4. Papéis e Modos de Jogo

### 4.1. Papéis na Sala

1. **Party Leader (Anfitrião):**
   * Cria a sala e partilha o código de acesso (4 a 6 caracteres) ou link direto da Vercel.
   * Configura as regras da partida.
   * **Sub-modo A (Leader Jogador):** O sistema sorteia automaticamente palavras da base de dados e distribui os papéis aleatoriamente (incluindo o Leader) para garantir jogo justo.
   * **Sub-modo B (Leader Mestre/Moderador):** O Leader não joga como civil/impostor. Ele escreve manualmente a(s) palavra(s) da ronda, decide se o(s) impostor(es) recebem palavra ou não, e seleciona manualmente (ou sorteia) quem recebe cada papel.

2. **Civil:**
   * Recebe a `Palavra_Principal`.
   * Objetivo: Dar pistas subtis para provar que conhece a palavra sem a revelar ao Impostor, e identificar/eliminar os impostores na votação.

3. **Impostor:**
   * **Variante 1 — Sem Palavra (Modo Cego / Mr. White):** O ecrã indica explicitamente `"És o Impostor"` e não mostra nenhuma palavra.
   * **Variante 2 — Com Palavra Semelhante (Modo Infiltrado / Undercover):** Recebe a `Palavra_Impostor` (ex: Civis = *"Café"*, Impostor = *"Chá"*). O jogador **não sabe** se é Civil ou Impostor; tem de deduzir pelo contexto das pistas dos outros.

## 5. Máquina de Estados da Partida (Game Loop)

O Firestore controla o estado global da sala (`rooms/{roomCode}`) e sincroniza os clientes em tempo real via listeners (`onSnapshot`):

### Estado 1: `LOBBY`

* Jogadores autenticados via Firebase Auth entram na sala via `roomCode`.
* Lista de jogadores conectados atualiza em tempo real.
* O Party Leader configura:
  * `gameMode`: `PRESET` (Palavras pré-definidas) ou `CUSTOM` (Definido pelo Leader).
  * `leaderParticipates`: `boolean` (Se `true`, força `PRESET` ou baralho aleatório para o Leader não saber a palavra).
  * `impostorCount`: `number` (1 a $N$, dependendo do total de jogadores).
  * `impostorHasWord`: `boolean` (`true` = recebe palavra parecida; `false` = vai sem palavra).
  * `allowLastGuess`: `boolean` (Permite ao impostor tentar adivinhar a palavra se for eliminado).
  * `chaosMode`: `boolean` (Eventos raros aleatórios: *Todos Impostores* ou *Zero Impostores*).

### Estado 2: `ROLE_ASSIGNMENT` (Distribuição)

* Se `CUSTOM`: O Leader preenche no seu ecrã:
  * Input `civilWord` (Obrigatório).
  * Input `impostorWord` (Obrigatório apenas se `impostorHasWord === true`).
  * Seleção de quem é o Impostor (Manual via checkboxes ou botão "Sortear").
* O backend grava o segredo individual de cada jogador numa subcoleção protegida (`rooms/{roomCode}/secrets/{userId}`) com Firestore Security Rules para que cada utilizador só consiga ler o **seu próprio** documento.

### Estado 3: `CLUE_ROUND` (Ronda de Pistas)

* O sistema gera e exibe a ordem aleatória de fala (`turnOrder: userId[]`).
* O ecrã de cada jogador mostra o seu cartão secreto (com proteção *Tap & Hold* para revelar) e indica de quem é a vez de falar.
* O Leader (ou o jogador da vez) clica em "Próximo Turno" após dizer a pista em voz alta.
* No fim da ronda, o Leader decide se avançam para a `VOTING` ou se fazem mais uma `CLUE_ROUND`.

### Estado 4: `VOTING` (Votação)

* Cada jogador vivo recebe uma lista dos jogadores vivos para votar (mais a opção `"Pular Votação / Empate"`).
* Os votos são registados na subcoleção de votos ou campo privado até todos votarem ou o temporizador terminar.

### Estado 5: `IMPOSTOR_LAST_GUESS` (Condicional)

* Acionado apenas se um Impostor for o mais votado E `allowLastGuess === true`.
* O jogo pausa para todos e abre um input no ecrã do Impostor eliminado: *"Foste apanhado! Qual é a palavra dos Civis?"*.
* Validação: Comparação *case-insensitive* e sem acentos (ex: `"submarino" === "Submarino"`). Se acertar, os Impostores vencem imediatamente.

### Estado 6: `GAME_OVER` (Resultados)

* Revela todos os papéis, as palavras (`civilWord` e `impostorWord`) e o vencedor.
* Atualiza as estatísticas nos documentos de utilizador no Firestore.
* Botão para o Leader iniciar nova ronda mantendo os jogadores na sala.

## 6. Esquema de Dados (Firestore Collections)

### 6.1. Coleção `users/{userId}`

```json
{
  "id": "string (Firebase Auth UID)",
  "username": "string (unique)",
  "email": "string",
  "avatarUrl": "string",
  "customDecks": [
    {
      "deckId": "string",
      "title": "string",
      "pairs": [
        { "civil": "string", "impostor": "string" }
      ]
    }
  ],
  "stats": {
    "matchesPlayed": 0,
    "civilWins": 0,
    "impostorWins": 0,
    "impostorGuessesCorrect": 0,
    "timesVotedOutAsCivil": 0
  }
}
```

### 6.2. Coleção `rooms/{roomCode}` (Estado Público da Sala)

```json
{
  "roomCode": "string (4 chars uppercase)",
  "leaderId": "string (User ID)",
  "status": "LOBBY | ROLE_ASSIGNMENT | CLUE_ROUND | VOTING | IMPOSTOR_LAST_GUESS | GAME_OVER",
  "roundNumber": 1,
  "settings": {
    "source": "PRESET | CUSTOM | USER_DECK",
    "selectedDeckId": "string | null",
    "leaderIsPlaying": false,
    "impostorCount": 1,
    "impostorReceivesWord": true,
    "allowLastGuess": true,
    "chaosMode": false
  },
  "players": [
    {
      "userId": "string",
      "username": "string",
      "isLeader": true,
      "isAlive": true,
      "hasVoted": false,
      "turnIndex": 0
    }
  ],
  "revealedData": null
}
```

### 6.3. Subcoleção `rooms/{roomCode}/secrets/{userId}` (Privado por Jogador)

```json
{
  "role": "LEADER_MOD | CIVIL | IMPOSTOR",
  "word": "string | null",
  "showRoleWarning": false,
  "message": "string | null"
}
```

## 7. Requisitos Críticos de Segurança e UX

1. **Segurança Anti-Batota (Firestore Security Rules):**
   * O documento público `rooms/{roomCode}` **NUNCA** deve conter a palavra secreta nem o papel (`CIVIL`/`IMPOSTOR`) dos jogadores enquanto o estado não for `GAME_OVER`.
   * Configurar regras do Firestore na subcoleção `secrets/{userId}` para permitir leitura (`allow read`) **apenas** quando `request.auth.uid == userId` (e escrita apenas pelo `leaderId` da sala ou via Cloud Function).

2. **UI Anti-Espreitadelas (Privacy Shield):**
   * No ecrã do telemóvel, a palavra secreta deve estar oculta por padrão (efeito `blur` ou cartão virado).
   * O jogador deve **manter o dedo pressionado (`onTouchStart` / `onMouseDown`)** para visualizar a palavra, ocultando-a imediatamente ao soltar (`onTouchEnd` / `onMouseUp`).

3. **Reconexão (Resiliência Mobile):**
   * Como os jogadores estão no telemóvel, podem bloquear o ecrã ou trocar de app. Como o estado reside no Firestore e a sessão no Firebase Auth, ao reabrir a página na Vercel o cliente sincroniza automaticamente o estado atual da sala e o cartão secreto do jogador.

## 8. Roteiro de Implementação (Passo a Passo para o Agente)

* [ ] **Fase 1 — Setup, Design System GA & Firebase:** Configurar projeto Next.js/React preparado para Vercel, aplicar o esquema de cores/tema das **apps GA**, integrar Firebase SDK (Auth + Firestore) e configurar variáveis de ambiente (`.env.local` / Vercel Env Vars).
* [ ] **Fase 2 — Gestão de Salas (Lobby):** Criar lógica de geração de `roomCode` no Firestore, entrada/saída de jogadores em tempo real (`onSnapshot`) e painel de configurações do Party Leader.
* [ ] **Fase 3 — Base de Palavras & Custom Input:** Criar seed inicial de palavras pré-definidas (pares `civil`/`impostor` por categorias) e o formulário de inserção manual do Leader.
* [ ] **Fase 4 — Core Game Loop & Firestore Rules:** Implementar a gravação segura na subcoleção `secrets/{userId}`, máquina de estados (`CLUE_ROUND` -> `VOTING` -> `GAME_OVER`), apuramento de votos e mecânica de *Último Suspiro* do impostor.
* [ ] **Fase 5 — Polimento UX, Stats & Deploy Vercel:** Implementar o componente *Hold-to-Reveal*, atualização das estatísticas pós-jogo, suporte para Baralhos Personalizados guardados na conta e deploy via GitHub -> Vercel.