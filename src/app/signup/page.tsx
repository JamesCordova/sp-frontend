"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Square } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/components/AuthProvider";
import { Alert, Button, Field } from "@/components/ui";

export default function SignupPage() {
  const { session, loading } = useAuth();
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);

  useEffect(() => {
    if (!loading && session) router.replace("/dashboard");
  }, [loading, session, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        // Sin esto, el enlace de confirmación usa el "Site URL" configurado
        // en el dashboard de Supabase (Authentication > URL Configuration),
        // que por defecto es localhost:3000. Con esto, siempre apunta a
        // donde realmente corre la app (Vercel o local).
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
    setSubmitting(false);
    if (error) {
      setError(error.message);
      return;
    }
    if (!data.session) {
      // El proyecto exige confirmar el correo antes de iniciar sesión.
      setConfirmationSent(true);
      return;
    }
    router.replace("/dashboard");
  }

  if (confirmationSent) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface px-6">
        <div className="w-full max-w-sm border border-line bg-paper p-6 text-center">
          <h1 className="mb-2 text-lg font-semibold text-ink">Revisa tu correo</h1>
          <p className="text-sm text-muted">
            Te enviamos un enlace de confirmación a <strong className="text-ink">{email}</strong>.
            Confírmalo y luego inicia sesión.
          </p>
          <Link href="/login" className="mt-6 inline-block text-sm font-semibold text-ink underline underline-offset-2">
            Ir a iniciar sesión
          </Link>
        </div>
      </div>
    );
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
          <h1 className="mb-1 text-lg font-semibold text-ink">Crear cuenta</h1>
          <p className="mb-6 text-sm text-muted">Regístrate para gestionar el recojo de tu familia.</p>

          <div className="flex flex-col gap-4">
            <Field
              label="Nombre completo"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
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
              autoComplete="new-password"
              minLength={6}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error && <Alert>{error}</Alert>}
            <Button type="submit" loading={submitting} className="w-full">
              Crear cuenta
            </Button>
          </div>
        </form>

        <p className="mt-4 text-center text-sm text-muted">
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="font-semibold text-ink underline underline-offset-2">
            Inicia sesión
          </Link>
        </p>
      </div>
    </div>
  );
}
