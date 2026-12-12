import { AlertTriangle, Terminal } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/Card";

export function FirebaseSetupNotice() {
  return (
    <div className="flex flex-col gap-4 my-auto py-4">
      <Card accent>
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[var(--ga-warning)] shrink-0 mt-0.5" />
          <div>
            <CardTitle subtitle="As variáveis de ambiente do Firebase ainda não estão configuradas.">
              Ligação Firebase Pendente
            </CardTitle>
            <p className="text-xs text-[var(--ga-text-muted)] leading-relaxed">
              Para ativar o multiplayer em tempo real, cria um ficheiro{" "}
              <code className="font-mono-ga text-[var(--ga-text)] bg-[var(--ga-surface-alt)] px-1.5 py-0.5 rounded">
                .env.local
              </code>{" "}
              na raiz do projeto a partir de{" "}
              <code className="font-mono-ga text-[var(--ga-text)] bg-[var(--ga-surface-alt)] px-1.5 py-0.5 rounded">
                .env.example
              </code>{" "}
              com as chaves da tua Web App no Firebase Console.
            </p>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-[var(--ga-text)]">
          <Terminal className="w-4 h-4 text-[var(--ga-accent)]" />
          Variáveis necessárias
        </div>
        <pre className="font-mono-ga text-[11px] text-[var(--ga-text-muted)] bg-[var(--ga-surface-alt)] border border-[var(--ga-border)] rounded-[var(--ga-radius)] p-3 overflow-x-auto leading-relaxed">
{`NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...`}
        </pre>
      </Card>
    </div>
  );
}
