"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, GraduationCap, ShieldCheck, Users } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { api, ApiError } from "@/lib/api";
import type { School } from "@/lib/types";
import { Alert, Badge, Button, Card, EmptyState, Field, Loading, PageHeader, SelectField } from "@/components/ui";

export default function DashboardPage() {
  const { me, meLoading, meError, token, refreshMe } = useAuth();

  if (meLoading && !me) return <Loading label="Cargando tu perfil" />;
  if (meError && !me) return <Alert>{meError}</Alert>;
  if (!me) return null;

  const isAdmin = me.school_roles.some((r) => r.role === "ADMIN");

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={`Hola, ${me.full_name}`}
        description={me.email ?? undefined}
      />

      <div className="grid gap-6 md:grid-cols-2">
        <Card
          title="Familias"
          action={<Users className="size-4 text-muted" strokeWidth={1.75} />}
        >
          <div className="flex flex-col gap-3">
            {me.family_memberships.length === 0 && (
              <EmptyState>Todavía no perteneces a ninguna familia.</EmptyState>
            )}
            {me.family_memberships.map((fm) => (
              <Link
                key={fm.family_id}
                href={`/family/${fm.family_id}`}
                className="flex items-center justify-between border border-line px-4 py-3 hover:border-ink"
              >
                <span className="flex flex-col">
                  <span className="text-sm font-medium text-ink">{fm.relationship}</span>
                  <Badge>{fm.family_role}</Badge>
                </span>
                <ChevronRight className="size-4 text-muted" strokeWidth={1.75} />
              </Link>
            ))}
            <CreateFamily token={token} onCreated={refreshMe} />
          </div>
        </Card>

        <Card
          title="Aulas asignadas"
          action={<GraduationCap className="size-4 text-muted" strokeWidth={1.75} />}
        >
          <TeacherSection classrooms={me.teacher_classrooms} isTeacher={me.school_roles.some((r) => r.role === "TEACHER")} />
        </Card>
      </div>

      {isAdmin && (
        <Card
          title="Administración del colegio"
          action={<ShieldCheck className="size-4 text-muted" strokeWidth={1.75} />}
        >
          <div className="flex flex-col gap-3">
            {me.school_roles
              .filter((r) => r.role === "ADMIN")
              .map((r) => (
                <Link
                  key={r.school_id}
                  href={`/admin/${r.school_id}`}
                  className="flex items-center justify-between border border-line px-4 py-3 hover:border-ink"
                >
                  <span className="text-sm font-medium text-ink">Panel de administración</span>
                  <ChevronRight className="size-4 text-muted" strokeWidth={1.75} />
                </Link>
              ))}
          </div>
        </Card>
      )}
    </div>
  );
}

function TeacherSection({
  classrooms,
  isTeacher,
}: {
  classrooms: { classroom_id: string; name: string; grade: string; section: string | null }[];
  isTeacher: boolean;
}) {
  const router = useRouter();
  const [manualId, setManualId] = useState("");

  if (classrooms.length > 0) {
    return (
      <div className="flex flex-col gap-3">
        {classrooms.map((c) => (
          <Link
            key={c.classroom_id}
            href={`/teacher/${c.classroom_id}`}
            className="flex items-center justify-between border border-line px-4 py-3 hover:border-ink"
          >
            <span className="text-sm font-medium text-ink">
              {c.grade} {c.section ?? ""} — {c.name}
            </span>
            <ChevronRight className="size-4 text-muted" strokeWidth={1.75} />
          </Link>
        ))}
      </div>
    );
  }

  if (!isTeacher) return <EmptyState>No tienes rol de docente en ningún colegio.</EmptyState>;

  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (manualId.trim()) router.push(`/teacher/${manualId.trim()}`);
      }}
    >
      <Field
        label="ID de aula"
        hint="Pídelo al administrador mientras se sincroniza tu asignación."
        value={manualId}
        onChange={(e) => setManualId(e.target.value)}
        className="flex-1"
      />
      <Button type="submit" variant="secondary">
        Ir
      </Button>
    </form>
  );
}

function CreateFamily({ token, onCreated }: { token: string | null; onCreated: () => Promise<void> }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [schools, setSchools] = useState<School[] | null>(null);
  const [schoolId, setSchoolId] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || schools !== null) return;
    api
      .get<School[]>("/schools", token)
      .then((list) => {
        setSchools(list);
        if (list[0]) setSchoolId(list[0].id);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "No se pudo cargar la lista de colegios."));
  }, [open, schools, token]);

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Crear familia
      </Button>
    );
  }

  return (
    <form
      className="flex flex-col gap-3 border border-line p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        setSubmitting(true);
        try {
          const member = await api.post<{ family_id: string }>("/families", { school_id: schoolId, name }, token);
          await onCreated();
          router.push(`/family/${member.family_id}`);
        } catch (err) {
          setError(err instanceof ApiError ? err.message : "No se pudo crear la familia.");
        } finally {
          setSubmitting(false);
        }
      }}
    >
      {schools === null && <Loading label="Cargando colegios" />}
      {schools?.length === 0 && <EmptyState>Aún no hay colegios registrados.</EmptyState>}
      {schools && schools.length > 0 && (
        <>
          <SelectField label="Colegio" value={schoolId} onChange={(e) => setSchoolId(e.target.value)} required>
            {schools.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </SelectField>
          <Field
            label="Nombre de la familia"
            placeholder="Familia Pérez"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </>
      )}
      {error && <Alert>{error}</Alert>}
      <div className="flex gap-2">
        <Button type="submit" loading={submitting} disabled={!schoolId}>
          Guardar
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
