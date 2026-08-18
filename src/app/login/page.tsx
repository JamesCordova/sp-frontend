"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Square } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/components/AuthProvider";
import { Alert, Button, Field } from "@/components/ui";

export default function LoginPage() {
  const { session, loading } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && session) router.replace("/dashboard");
  }, [loading, session, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setSubmitting(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.replace("/dashboard");
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface px-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center justify-center gap-2">
          <Square className="size-4 fill-ink text-ink" strokeWidth={0} />
          <span className="text-sm font-semibold uppercase tracking-[0.15em] text-ink">
            Safe Pickup
          </span>
        </div>

        <form onSubmit={handleSubmit} className="border border-line bg-paper p-6">
          <h1 className="mb-1 text-lg font-semibold text-ink">Iniciar sesión</h1>
          <p className="mb-6 text-sm text-muted">Accede con tu cuenta del colegio.</p>

          <div className="flex flex-col gap-4">
            <Field
              label="Correo"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Field
              label="Contraseña"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error && <Alert>{error}</Alert>}
            <Button type="submit" loading={submitting} className="w-full">
              Entrar
            </Button>
          </div>
        </form>

        <p className="mt-4 text-center text-sm text-muted">
          ¿No tienes cuenta?{" "}
          <Link href="/signup" className="font-semibold text-ink underline underline-offset-2">
            Regístrate
          </Link>
        </p>
      </div>
    </div>
  );
}
