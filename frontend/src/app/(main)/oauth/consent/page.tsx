"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Lock,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { useAuthStore } from "@/store/userData.store";

type OAuthApproveResponse = {
  redirect_to?: string;
  error?: string;
  error_description?: string;
  msg?: string;
};
const getDisplayHost = (uri: string) => {
  try {
    return new URL(uri).host;
  } catch {
    return uri;
  }
};

function ConsentCard() {
  const params = useSearchParams();
  const token = useAuthStore((state) => state.token);

  const [loading, setLoading] = useState<"allow" | "deny" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const clientId = params.get("client_id") ?? "";
  const clientName = params.get("client_name") || "Unknown MCP Client";
  const redirectUri = params.get("redirect_uri") ?? "";
  const codeChallenge = params.get("code_challenge") ?? "";
  const codeChallengeMethod = params.get("code_challenge_method") ?? "";
  const state = params.get("state") ?? "";
  const scope = params.get("scope") ?? "";

  const isInvalid =
    !clientId ||
    !redirectUri ||
    !codeChallenge ||
    codeChallengeMethod !== "S256";

  const handleDecision = async (approved: boolean) => {
    if (!token) return;
    setLoading(approved ? "allow" : "deny");
    setError(null);
    const data = await apiRequest<OAuthApproveResponse>("/oauth/approve", {
      method: "POST",
      skipApiPrefix: true,
      body: {
        client_id: clientId,
        redirect_uri: redirectUri,
        code_challenge: codeChallenge,
        code_challenge_method: codeChallengeMethod,
        state,
        scope,
        approved,
      },
    });

    if (!data.redirect_to) {
      setError(
        data.error_description ||
          data.error ||
          data.msg ||
          "Authorization failed.",
      );
      setLoading(null);
      return;
    }

    window.location.href = data.redirect_to;
  };

  if (isInvalid) {
    return (
      <div className="w-full max-w-md rounded-2xl border border-brand-border bg-brand-card p-8 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-brand-border bg-brand-overlay text-neutral-300">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h1 className="text-lg font-semibold text-white">
          Invalid authorization request
        </h1>
        <p className="mt-2 text-sm text-neutral-400">
          This link is missing required OAuth or PKCE parameters. Please restart
          the connection from your MCP client.
        </p>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="w-full max-w-md rounded-2xl border border-brand-border bg-brand-card p-8 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-brand-border bg-brand-overlay text-neutral-200">
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="text-lg font-semibold text-white">Sign in required</h1>
        <p className="mt-2 text-sm text-neutral-400">
          Sign in to your Nexus account before authorizing{" "}
          <span className="font-medium text-white">{clientName}</span>.
        </p>
        <Link
          href={`/auth/login?next=${encodeURIComponent(`/oauth/consent?${params.toString()}`)}`}
          className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-black transition hover:bg-brand-hover"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-brand-border bg-brand-card p-8 shadow-2xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-border bg-brand-overlay text-white">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-neutral-500">
            Nexus MCP OAuth
          </p>
          <h1 className="text-lg font-semibold text-white">
            Authorize {clientName}
          </h1>
        </div>
      </div>

      {/* Description */}
      <p className="mt-5 text-sm leading-relaxed text-neutral-400">
        <span className="font-medium text-white">{clientName}</span> is
        requesting permission to connect to your Nexus MCP server using your
        account.
      </p>

      {/* Permissions summary */}
      <div className="mt-5 space-y-2.5 rounded-xl border border-brand-border bg-brand-surface p-4">
        <div className="flex items-start gap-2.5 text-sm text-neutral-300">
          <Terminal className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
          <span>Access and run your connected Nexus MCP tools</span>
        </div>
        <div className="flex items-start gap-2.5 text-sm text-neutral-300">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
          <span>
            Redirect back to{" "}
            <span className="font-mono text-xs text-white">
              {getDisplayHost(redirectUri)}
            </span>
          </span>
        </div>
      </div>

      {/* Client metadata */}
      <div className="mt-4 flex items-center justify-between px-1 text-xs text-neutral-500">
        <span>Method: PKCE (S256)</span>
        <span className="truncate pl-4 font-mono">
          {clientId.slice(0, 8)}...
        </span>
      </div>

      {/* Error */}
      {error && (
        <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Actions */}
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          disabled={loading !== null}
          onClick={() => handleDecision(false)}
          className="inline-flex flex-1 items-center justify-center rounded-xl border border-brand-border bg-brand-surface px-4 py-2.5 text-sm font-medium text-neutral-200 transition hover:bg-brand-overlay disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading === "deny" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            "Deny"
          )}
        </button>
        <button
          type="button"
          disabled={loading !== null}
          onClick={() => handleDecision(true)}
          className="inline-flex flex-1 items-center justify-center rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-black transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading === "allow" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            "Allow"
          )}
        </button>
      </div>
    </div>
  );
}

export default function OAuthConsentPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-base px-4 py-12">
      <Suspense
        fallback={
          <div className="flex items-center gap-2 text-sm text-neutral-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading authorization request...</span>
          </div>
        }
      >
        <ConsentCard />
      </Suspense>
    </main>
  );
}
