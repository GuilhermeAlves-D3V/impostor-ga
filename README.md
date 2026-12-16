# Impostor · GA

> **Jogo de dedução social multiplayer em tempo real para jogar com amigos no telemóvel** — cria uma sala, manda o link no WhatsApp, dá pistas sem dar demasiado na vista e descobre o Impostor.

[![Live App](https://img.shields.io/badge/live-impostor--ga.vercel.app-1951fc?style=flat-square&logo=vercel&logoColor=ffffff)](https://impostor-ga.vercel.app)
![Next.js](https://img.shields.io/badge/Next.js-15-09090b?style=flat-square&logo=next.js&logoColor=ffffff)
![React](https://img.shields.io/badge/React-19-09090b?style=flat-square&logo=react&logoColor=3781fc)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%2B_Firestore_%2B_App_Check-1951fc?style=flat-square&logo=firebase&logoColor=ffffff)
![PWA](https://img.shields.io/badge/PWA-Instal%C3%A1vel_iOS_%2F_Android-09090b?style=flat-square)
![Decks](https://img.shields.io/badge/Baralhos-18_temas_%C2%B7_362_pares-1951fc?style=flat-square)

---

## Demo da Aplicação

![Demo do Impostor GA em split-screen entre Anfitrião e Convidado: criação de sala, entrada via link WhatsApp com popup de mini perfil, regras minimalistas, cartão secreto Hold-to-Reveal, ronda de pistas, votação, Último Suspiro e revelação final](docs/media/impostor-demo.gif)

> **Experimenta já ao vivo em [impostor-ga.vercel.app](https://impostor-ga.vercel.app)** — sem registo obrigatório, pensado para jogar num grupo de WhatsApp em 10 segundos.

---

## Como funciona na prática

1. **O Anfitrião cria uma sala** (modo **Automático** com 18 baralhos temáticos ou modo **Moderador** com palavras manuais e rotação) e partilha por **QR Code** (para os amigos apontarem a câmara) ou pelo botão **Convidar** no WhatsApp.
2. **Os amigos abrem o link** — entram automaticamente na sala com confirmação visual e um **popup de mini perfil** para escolherem o nome e o avatar cartoon (16 animais).
3. **Ecrã minimalista para convidados** — dentro da sala veem apenas o essencial (jogadores e estado de espera), com um botão discreto **Ver regras** caso queiram consultar as definições da partida.
4. **Ronda de Pistas com cartão anti-espreitadelas** — cada jogador mantém o dedo pressionado (*Hold-to-Reveal*) para ver a sua palavra secreta. No modo **Infiltrado**, o Impostor recebe uma palavra parecida (ex.: `Elétrico 28` vs `Metro`); no modo **Cego**, tem de improvisar sem palavra.
5. **Votação & Último Suspiro** — todos votam secretamente no suspeito. Se apanharem o Impostor e o **Último Suspiro** estiver ativo, ele ainda tem uma última hipótese de adivinhar a palavra dos Civis (sem contar acentos ou maiúsculas) para roubar a vitória.

---

## Screenshots

| Ecrã Inicial | Lobby do Anfitrião (18 Baralhos) | Popup de Entrada + Mini Perfil |
| :---: | :---: | :---: |
| ![Ecrã Inicial](docs/media/home.png) | ![Lobby do Anfitrião](docs/media/lobby-host.png) | ![Mini Perfil Convidado](docs/media/guest-popup.png) |

| Lobby Minimalista (Convidado) | Cartão Secreto (*Hold-to-Reveal*) | Resultados & Revelação |
| :---: | :---: | :---: |
| ![Lobby Convidado](docs/media/lobby-guest.png) | ![Cartão Secreto](docs/media/secret-card.png) | ![Fim de Jogo](docs/media/game-over.png) |

---

## Funcionalidades principais

- **18 baralhos prontos a jogar em PT-PT (362 pares Civil vs. Impostor):** *Comida & Bebida*, *Portugal & Cultura Tuga*, *Noite & Festas*, *Lugares & Viagens*, *Filmes & Séries*, *Videojogos*, *Música & Festivais*, *Marcas & Lojas*, *Objetos do Dia-a-Dia*, *Animais*, *Desporto & Lazer*, *Profissões & Personagens*, *Internet & Tecnologia*, *Escola, Faculdade & Trabalho*, *Transportes & Motores*, *Fantasia & Superpoderes*, *Corpo, Estilo & Hábitos* e *Natureza & Conceitos*.
- **Baralhos Personalizados (`/decks`):** cria e guarda os teus próprios baralhos (piadas internas do grupo, faculdade, trabalho) associados à tua conta.
- **2 modos de sala + Modo Caos:** **Automático** (todos jogam com sorteio de baralhos) e **Moderador** (palavras manuais + candidaturas + eleição/rotação de moderador por ronda), além do **Modo Caos** (eventos raros com todos ou zero impostores).
- **Zero fricção no telemóvel:** entrada automática como convidado com avatares SVG de 16 animais, login opcional com Google/Email para guardar **Win Streaks** (`/stats`), botão *Voltar à sala* se navegares para o perfil/baralhos e **PWA instalável** em iOS e Android.
- **Salas limpas automaticamente:** fecho e limpeza automática após **10 minutos sem atividade**, além de suporte testado em carga até 26 telemóveis simultâneos.

---

## Arquitetura & Segurança

```mermaid
flowchart LR
  subgraph MOBILE["Telemóveis (Next.js 15 · React 19 · PWA)"]
    HOST["Anfitrião / Moderador"]
    GUESTS["Convidados (Link WhatsApp)"]
  end

  subgraph FIREBASE["Firebase (Auth · Cloud Firestore · App Check)"]
    AUTH["Auth Anónimo + Google / Email"]
    APPCHECK["App Check (Google Cloud Fraud Defense)"]
    ROOMS["rooms/{code}\n(estado público + profiles.<uid>)"]
    SECRETS["rooms/{code}/secrets/{uid}\n(leitura só pelo próprio uid)"]
    VOTES["rooms/{code}/votes/{uid}\n(voto secreto + voteReceipts)"]
  end

  HOST -->|"App Check + Regras"| ROOMS
  GUESTS -->|"App Check + arrayUnion / profiles.<uid>"| ROOMS
  HOST -->|"Escreve segredos"| SECRETS
  GUESTS -->|"Lê só o seu"| SECRETS
  GUESTS -->|"Voto secreto"| VOTES
  AUTH -.-> APPCHECK
```

- **Segurança em camadas:** regras estritas em [firestore.rules](firestore.rules) (`allow list: if false` em `rooms`, `secrets/{uid}` isolados por `uid`, `isValidAvatarUrl` contra tracking pixels externos, `updatedAt` validado contra relógio do servidor), **CSP + Security Headers** em [next.config.ts](next.config.ts), **Firebase App Check** (*Google Cloud Fraud Defense*) e eliminação completa de conta e dados (RGPD) em `/stats`.

---

## Arranque Rápido

### 1. Instalar dependências e configurar ambiente

```bash
npm install
cp .env.example .env.local
```

Preenche as credenciais públicas do teu projeto Firebase em `.env.local` (e opcionalmente `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` para Firebase App Check).

### 2. Correr localmente, testar e compilar

```bash
npm run dev      # servidor local em http://localhost:3000
npm test         # 14 testes unitários (motor de jogo + integridade dos 362 pares)
npx tsc --noEmit # verificação estrita de TypeScript
npm run build    # build de produção Next.js
```

### 3. Deploy de regras Firestore

```bash
npx firebase-tools deploy --only firestore:rules
```

---

Feito por **Guilherme Alves** ([GuilhermeAlves-D3V](https://github.com/GuilhermeAlves-D3V)).
