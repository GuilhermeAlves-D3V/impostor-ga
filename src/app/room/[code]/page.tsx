"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { collection, doc, onSnapshot } from "firebase/firestore";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { FirebaseSetupNotice } from "@/components/FirebaseSetupNotice";
import { ClueRoundView } from "@/components/room/ClueRoundView";
import { GameOverView } from "@/components/room/GameOverView";
import { LastGuessView } from "@/components/room/LastGuessView";
import { LobbyView } from "@/components/room/LobbyView";
import { ModeratorElectionView } from "@/components/room/ModeratorElectionView";
import { RoleAssignmentView } from "@/components/room/RoleAssignmentView";
import { VotingView } from "@/components/room/VotingView";
import { Card, CardTitle } from "@/components/ui/Card";
import { useAuth } from "@/context/AuthContext";
import { clearActiveRoom, setActiveRoom } from "@/lib/active-room";
import { getFirebaseDb } from "@/lib/firebase";
import {
  applyRoomProfileOverrides,
  isRoomInactive,
  ROOM_INACTIVITY_MS,
} from "@/lib/game-engine";
import {
  deleteInactiveRoom,
  finalizeModeratorElection,
  finalizeVoting,
  joinRoom,
  resolveSubmittedLastGuess,
} from "@/lib/room-service";
import type {
  LastGuessDoc,
  ModNominationDoc,
  ModVoteDoc,
  PlayerSecret,
  RoomDoc,
  VoteDoc,
  VoteReceiptDoc,
} from "@/types/game";

export default function RoomPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const roomCode = (params?.code ?? "").toUpperCase();

  const { configured, loading: authLoading, firebaseUser, profile } = useAuth();

  const [room, setRoom] = useState<RoomDoc | null>(null);
  const [roomMissing, setRoomMissing] = useState(false);
  const [roomExpired, setRoomExpired] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [secret, setSecret] = useState<PlayerSecret | null>(null);
  const [receipts, setReceipts] = useState<VoteReceiptDoc[]>([]);
  const [myVoteTargetId, setMyVoteTargetId] = useState<string | null>(null);
  const [modNominations, setModNominations] = useState<ModNominationDoc[]>([]);
  const [modVotes, setModVotes] = useState<ModVoteDoc[]>([]);
  const [justJoined, setJustJoined] = useState(false);

  const autoJoinAttemptedRef = useRef<string | null>(null);
  const voteFinalizeLockRef = useRef<string | null>(null);
  const guessResolveLockRef = useRef<string | null>(null);
  const modElectionLockRef = useRef<string | null>(null);

  const userId = firebaseUser?.uid ?? null;
  const username = profile?.username ?? "Jogador";
  const avatarUrl = profile?.avatarUrl ?? null;

  // Subscribe to public room document
  useEffect(() => {
    if (!configured || !userId || !roomCode) return;
    const db = getFirebaseDb();
    if (!db) return;

    const unsub = onSnapshot(
      doc(db, "rooms", roomCode),
      (snap) => {
        if (!snap.exists()) {
          clearActiveRoom();
          setRoom(null);
          setRoomMissing(true);
          return;
        }
        setRoomMissing(false);
        const nextRoom = applyRoomProfileOverrides(snap.data() as RoomDoc);
        if (isRoomInactive(nextRoom)) {
          clearActiveRoom();
          setRoomExpired(true);
          setRoom(null);
          deleteInactiveRoom(nextRoom.roomCode);
          return;
        }
        setRoomExpired(false);
        if (nextRoom.playerIds.includes(userId)) {
          setActiveRoom(nextRoom.roomCode, nextRoom.roomName, nextRoom.updatedAt);
        }
        setRoom(nextRoom);
      },
      () => {
        setRoomError("Não foi possível carregar a sala. Tenta novamente.");
      }
    );

    return () => unsub();
  }, [configured, roomCode, userId]);

  // Auto-close room after 10 minutes of zero activity
  useEffect(() => {
    if (!room) return;
    const lastActivity =
      typeof room.updatedAt === "number" ? room.updatedAt : room.createdAt;
    const remainingMs = Math.max(
      0,
      ROOM_INACTIVITY_MS - Math.max(0, Date.now() - lastActivity)
    );

    const timer = window.setTimeout(() => {
      clearActiveRoom();
      setRoomExpired(true);
      setRoom(null);
      deleteInactiveRoom(room.roomCode);
    }, remainingMs + 1500);

    return () => window.clearTimeout(timer);
  }, [room]);

  // Auto-join if user opened a shared link directly and isn't in the room yet
  useEffect(() => {
    if (!room || !userId || !profile) return;
    if (room.playerIds.includes(userId)) return;

    const attemptKey = `${room.roomCode}:${userId}`;
    if (autoJoinAttemptedRef.current === attemptKey) return;
    autoJoinAttemptedRef.current = attemptKey;

    joinRoom(room.roomCode, userId, username, avatarUrl)
      .then(() => {
        setJustJoined(true);
      })
      .catch((err) => {
        setRoomError(
          err instanceof Error
            ? err.message
            : "Não foi possível entrar na sala."
        );
      });
  }, [avatarUrl, profile, room, userId, username]);

  // Subscribe to player's own private secret
  useEffect(() => {
    if (!configured || !userId || !roomCode) return;
    const db = getFirebaseDb();
    if (!db) return;

    const unsub = onSnapshot(
      doc(db, "rooms", roomCode, "secrets", userId),
      (snap) => {
        setSecret(snap.exists() ? (snap.data() as PlayerSecret) : null);
      },
      () => {
        setSecret(null);
      }
    );

    return () => unsub();
  }, [configured, roomCode, userId]);

  // Subscribe to voteReceipts & own vote while in VOTING
  useEffect(() => {
    if (!configured || !userId || !roomCode || !room) return;
    if (room.status !== "VOTING" || !room.playerIds.includes(userId)) {
      setReceipts([]);
      setMyVoteTargetId(null);
      return;
    }

    const db = getFirebaseDb();
    if (!db) return;

    const unsubReceipts = onSnapshot(
      collection(db, "rooms", roomCode, "voteReceipts"),
      (snap) => {
        const list: VoteReceiptDoc[] = [];
        snap.forEach((d) => list.push(d.data() as VoteReceiptDoc));
        setReceipts(list);
      }
    );

    const unsubMyVote = onSnapshot(
      doc(db, "rooms", roomCode, "votes", userId),
      (snap) => {
        if (!snap.exists()) {
          setMyVoteTargetId(null);
          return;
        }
        const vote = snap.data() as VoteDoc;
        setMyVoteTargetId(
          vote.voteRound === room.voteRound ? vote.targetId : null
        );
      }
    );

    return () => {
      unsubReceipts();
      unsubMyVote();
    };
  }, [configured, room, roomCode, userId]);

  // Subscribe to modNominations in GAME_OVER
  useEffect(() => {
    if (!configured || !userId || !roomCode || !room) return;
    if (
      room.status !== "GAME_OVER" ||
      room.gameMode !== "MODERATOR" ||
      !room.playerIds.includes(userId)
    ) {
      setModNominations([]);
      return;
    }

    const db = getFirebaseDb();
    if (!db) return;

    const unsub = onSnapshot(
      collection(db, "rooms", roomCode, "modNominations"),
      (snap) => {
        const list: ModNominationDoc[] = [];
        snap.forEach((d) => list.push(d.data() as ModNominationDoc));
        setModNominations(list);
      }
    );

    return () => unsub();
  }, [configured, room, roomCode, userId]);

  // Subscribe to modVotes in MODERATOR_ELECTION
  useEffect(() => {
    if (!configured || !userId || !roomCode || !room) return;
    if (
      room.status !== "MODERATOR_ELECTION" ||
      !room.playerIds.includes(userId)
    ) {
      setModVotes([]);
      return;
    }

    const db = getFirebaseDb();
    if (!db) return;

    const unsub = onSnapshot(
      collection(db, "rooms", roomCode, "modVotes"),
      (snap) => {
        const list: ModVoteDoc[] = [];
        snap.forEach((d) => list.push(d.data() as ModVoteDoc));
        setModVotes(list);
      }
    );

    return () => unsub();
  }, [configured, room, roomCode, userId]);

  // Moderator auto-tally when all alive players have voted
  useEffect(() => {
    if (!room || !userId) return;
    const voteAuthorityId = room.playerIds.includes(room.moderatorId)
      ? room.moderatorId
      : room.leaderId;
    if (voteAuthorityId !== userId) return;
    if (room.status !== "VOTING") return;

    const aliveIds = room.players.filter((p) => p.isAlive).map((p) => p.userId);
    if (aliveIds.length === 0) return;

    const activeVoters = new Set(
      receipts
        .filter((r) => r.voteRound === room.voteRound)
        .map((r) => r.voterId)
    );
    const allVoted = aliveIds.every((id) => activeVoters.has(id));
    if (!allVoted) return;

    const lockKey = `${room.matchId}:${room.voteRound}`;
    if (voteFinalizeLockRef.current === lockKey) return;
    voteFinalizeLockRef.current = lockKey;

    finalizeVoting(room.roomCode).catch(() => {
      voteFinalizeLockRef.current = null;
    });
  }, [receipts, room, userId]);

  // Moderator listens for Last Guess submission and resolves automatically
  useEffect(() => {
    if (!configured || !room || !userId) return;
    if (room.moderatorId !== userId || room.status !== "IMPOSTOR_LAST_GUESS") {
      return;
    }

    const db = getFirebaseDb();
    if (!db) return;

    const unsub = onSnapshot(
      doc(db, "rooms", room.roomCode, "guesses", room.matchId),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data() as LastGuessDoc;
        if (!data.guess || data.userId !== room.pendingLastGuess?.userId) {
          return;
        }

        const lockKey = `${room.matchId}:${data.userId}:${data.submittedAt}`;
        if (guessResolveLockRef.current === lockKey) return;
        guessResolveLockRef.current = lockKey;

        resolveSubmittedLastGuess({
          roomCode: room.roomCode,
          guess: data.guess,
        }).catch(() => {
          guessResolveLockRef.current = null;
        });
      }
    );

    return () => unsub();
  }, [configured, room, userId]);

  // Single authority auto-finalizes MODERATOR_ELECTION once all room players have voted
  useEffect(() => {
    if (!room || !userId) return;
    const electionAuthorityId = room.playerIds.includes(room.moderatorId)
      ? room.moderatorId
      : room.leaderId;
    if (electionAuthorityId !== userId) return;
    if (room.status !== "MODERATOR_ELECTION") return;
    if (room.playerIds.length === 0) return;

    const activeVoters = new Set(
      modVotes
        .filter((v) => v.matchId === room.matchId)
        .map((v) => v.voterId)
    );
    const allVoted = room.playerIds.every((id) => activeVoters.has(id));
    if (!allVoted) return;

    const lockKey = `mod-election:${room.matchId}:${room.modElectionCandidates.join(",")}`;
    if (modElectionLockRef.current === lockKey) return;
    modElectionLockRef.current = lockKey;

    finalizeModeratorElection(room.roomCode).catch(() => {
      modElectionLockRef.current = null;
    });
  }, [modVotes, room, userId]);

  if (!configured) {
    return <FirebaseSetupNotice />;
  }

  if (authLoading || !firebaseUser || !profile) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 text-xs text-[var(--ga-text-muted)]">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--ga-accent)]" />
        <span>A preparar a tua sessão...</span>
      </div>
    );
  }

  if (roomExpired) {
    return (
      <Card>
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[var(--ga-warning)] shrink-0 mt-0.5" />
          <div>
            <CardTitle subtitle="Esta sala esteve 10 minutos sem atividade e foi fechada automaticamente.">
              Sala fechada por inatividade
            </CardTitle>
            <Link
              href="/"
              className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-[var(--ga-radius)] bg-[var(--ga-surface-alt)] border border-[var(--ga-border-strong)] hover:border-[var(--ga-accent)] text-xs font-semibold text-[var(--ga-text)] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Voltar ao Início
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  if (roomMissing) {
    return (
      <Card>
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[var(--ga-danger)] shrink-0 mt-0.5" />
          <div>
            <CardTitle
              subtitle={`A sala "${roomCode}" não existe ou foi fechada pelo anfitrião.`}
            >
              Sala não encontrada
            </CardTitle>
            <Link
              href="/"
              className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-[var(--ga-radius)] bg-[var(--ga-surface-alt)] border border-[var(--ga-border-strong)] hover:border-[var(--ga-accent)] text-xs font-semibold text-[var(--ga-text)] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Voltar ao Início
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  if (roomError) {
    return (
      <Card>
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[var(--ga-danger)] shrink-0 mt-0.5" />
          <div>
            <CardTitle>Não foi possível entrar</CardTitle>
            <p className="text-sm text-[var(--ga-text-muted)] mb-4">
              {roomError}
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-[var(--ga-radius)] bg-[var(--ga-surface-alt)] border border-[var(--ga-border-strong)] hover:border-[var(--ga-accent)] text-xs font-semibold text-[var(--ga-text)] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Voltar ao Início
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  if (!room || !room.playerIds.includes(firebaseUser.uid)) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 text-sm text-[var(--ga-text-muted)]">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--ga-accent)]" />
        A sincronizar sala {roomCode}...
      </div>
    );
  }

  switch (room.status) {
    case "LOBBY":
      return (
        <LobbyView
          room={room}
          currentUserId={firebaseUser.uid}
          currentUsername={profile.username}
          currentAvatarUrl={profile.avatarUrl}
          userDecks={profile.customDecks}
          justJoined={justJoined}
          onDismissJoined={() => setJustJoined(false)}
          onLeftRoom={() => {
            clearActiveRoom();
            router.push("/");
          }}
        />
      );
    case "ROLE_ASSIGNMENT":
      return (
        <RoleAssignmentView room={room} currentUserId={firebaseUser.uid} />
      );
    case "CLUE_ROUND":
      return (
        <ClueRoundView
          room={room}
          secret={secret}
          currentUserId={firebaseUser.uid}
        />
      );
    case "VOTING":
      return (
        <VotingView
          key={room.voteRound}
          room={room}
          currentUserId={firebaseUser.uid}
          receipts={receipts}
          myVoteTargetId={myVoteTargetId}
        />
      );
    case "IMPOSTOR_LAST_GUESS":
      return <LastGuessView room={room} currentUserId={firebaseUser.uid} />;
    case "GAME_OVER":
      return (
        <GameOverView
          room={room}
          currentUserId={firebaseUser.uid}
          currentUsername={profile.username}
          currentAvatarUrl={profile.avatarUrl}
          modNominations={modNominations}
        />
      );
    case "MODERATOR_ELECTION":
      return (
        <ModeratorElectionView
          key={room.matchId}
          room={room}
          currentUserId={firebaseUser.uid}
          modVotes={modVotes}
        />
      );
    default:
      return null;
  }
}
