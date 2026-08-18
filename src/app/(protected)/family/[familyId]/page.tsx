"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Send, UserPlus } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { api, ApiError } from "@/lib/api";
import type { Authorization, Family, FamilyStudent, Invitation, PickupRequest, PickupSession } from "@/lib/types";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Loading,
  PageHeader,
  SelectField,
} from "@/components/ui";

export default function FamilyPage() {
  const { familyId } = useParams<{ familyId: string }>();
  const { me, token } = useAuth();

  const [family, setFamily] = useState<Family | null>(null);
  const [students, setStudents] = useState<FamilyStudent[]>([]);
  const [authorizations, setAuthorizations] = useState<Authorization[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [familyData, studentsData, authorizationsData] = await Promise.all([
        api.get<Family>(`/families/${familyId}`, token),
        api.get<FamilyStudent[]>(`/families/${familyId}/students`, token),
        api.get<Authorization[]>(`/families/${familyId}/authorizations`, token),
      ]);
      setFamily(familyData);
      setStudents(studentsData);
      setAuthorizations(authorizationsData);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo cargar la familia.");
    } finally {
      setLoading(false);
    }
  }, [familyId, token]);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.get<Family>(`/families/${familyId}`, token),
      api.get<FamilyStudent[]>(`/families/${familyId}/students`, token),
      api.get<Authorization[]>(`/families/${familyId}/authorizations`, token),
    ])
      .then(([familyData, studentsData, authorizationsData]) => {
        if (ignore) return;
        setFamily(familyData);
        setStudents(studentsData);
        setAuthorizations(authorizationsData);
      })
      .catch((err) => {
        if (ignore) return;
        setError(err instanceof ApiError ? err.message : "No se pudo cargar la familia.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [familyId, token]);

  if (loading) return <Loading label="Cargando familia" />;
  if (error) return <Alert>{error}</Alert>;
  if (!family || !me) return null;

  const myMembership = family.members.find((m) => m.user_id === me.id);
  const canManage = myMembership?.family_role === "OWNER" || myMembership?.family_role === "ADMIN";
  const verifiedStudents = students.filter((s) => s.status === "VERIFIED");

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/dashboard" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted hover:text-ink">
          <ArrowLeft className="size-3.5" strokeWidth={1.75} />
          Panel
        </Link>
        <PageHeader title={family.name} description={`Estado: ${family.status}`} />
      </div>

      <Card title="Solicitar recojo">
        <PickupSection familyId={familyId} students={verifiedStudents} authorizations={authorizations} members={family.members} schoolId={family.school_id} token={token} />
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Miembros" action={canManage ? <UserPlus className="size-4 text-muted" strokeWidth={1.75} /> : undefined}>
          <MembersSection familyId={familyId} members={family.members} canManage={canManage} token={token} />
        </Card>

        <Card title="Estudiantes vinculados">
          <StudentsSection familyId={familyId} students={students} canManage={canManage} token={token} onChanged={load} />
        </Card>
      </div>

      <Card title="Autorizaciones de recojo">
        <AuthorizationsSection
          familyId={familyId}
          members={family.members}
          students={verifiedStudents}
          authorizations={authorizations}
          canManage={canManage}
          token={token}
          onChanged={load}
        />
      </Card>
    </div>
  );
}

function MembersSection({
  familyId,
  members,
  canManage,
  token,
}: {
  familyId: string;
  members: Family["members"];
  canManage: boolean;
  token: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [relationship, setRelationship] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [invitation, setInvitation] = useState<Invitation | null>(null);

  return (
    <div className="flex flex-col gap-3">
      {members.map((m) => (
        <div key={m.id} className="flex items-center justify-between border border-line px-4 py-3">
          <span className="text-sm text-ink">{m.relationship_label}</span>
          <div className="flex items-center gap-2">
            <Badge>{m.family_role}</Badge>
            <Badge>{m.status}</Badge>
          </div>
        </div>
      ))}

      {canManage && !open && (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Invitar miembro
        </Button>
      )}

      {canManage && open && (
        <form
          className="flex flex-col gap-3 border border-line p-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            setSubmitting(true);
            try {
              const inv = await api.post<Invitation>(
                `/families/${familyId}/invitations`,
                { email: email || undefined, relationship, family_role: "MEMBER" },
                token,
              );
              setInvitation(inv);
            } catch (err) {
              setError(err instanceof ApiError ? err.message : "No se pudo crear la invitación.");
            } finally {
              setSubmitting(false);
            }
          }}
        >
          <Field label="Parentesco" placeholder="Abuela, tío..." required value={relationship} onChange={(e) => setRelationship(e.target.value)} />
          <Field label="Correo (opcional)" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          {error && <Alert>{error}</Alert>}
          {invitation && (
            <Alert tone="warn">
              Comparte este código de invitación manualmente (aún no se envía por correo): <br />
              <code className="mt-1 block break-all bg-surface px-2 py-1 text-xs">{invitation.token}</code>
            </Alert>
          )}
          <div className="flex gap-2">
            <Button type="submit" loading={submitting}>
              Generar invitación
            </Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cerrar
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

function StudentsSection({
  familyId,
  students,
  canManage,
  token,
  onChanged,
}: {
  familyId: string;
  students: FamilyStudent[];
  canManage: boolean;
  token: string | null;
  onChanged: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [studentCode, setStudentCode] = useState("");
  const [relationshipType, setRelationshipType] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      {students.length === 0 && <EmptyState>Ningún estudiante vinculado todavía.</EmptyState>}
      {students.map((s) => (
        <div key={s.id} className="flex items-center justify-between border border-line px-4 py-3">
          <span className="flex flex-col">
            <span className="text-sm font-medium text-ink">
              {s.first_name} {s.last_name}
            </span>
            <span className="text-xs text-muted">{s.relationship_type}</span>
          </span>
          <Badge>{s.status}</Badge>
        </div>
      ))}

      {canManage && !open && (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Vincular estudiante
        </Button>
      )}

      {canManage && open && (
        <form
          className="flex flex-col gap-3 border border-line p-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            setSubmitting(true);
            try {
              await api.post(`/families/${familyId}/students/link`, { student_code: studentCode, relationship_type: relationshipType }, token);
              setStudentCode("");
              setRelationshipType("");
              setOpen(false);
              await onChanged();
            } catch (err) {
              setError(err instanceof ApiError ? err.message : "No se pudo vincular al estudiante.");
            } finally {
              setSubmitting(false);
            }
          }}
        >
          <Field label="Código del estudiante" hint="Lo entrega el colegio." required value={studentCode} onChange={(e) => setStudentCode(e.target.value)} />
          <Field label="Parentesco" placeholder="Hijo, hija..." required value={relationshipType} onChange={(e) => setRelationshipType(e.target.value)} />
          {error && <Alert>{error}</Alert>}
          <p className="text-xs text-muted">El colegio debe verificar este vínculo antes de poder autorizar recojos.</p>
          <div className="flex gap-2">
            <Button type="submit" loading={submitting}>
              Solicitar vínculo
            </Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

function AuthorizationsSection({
  familyId,
  members,
  students,
  authorizations,
  canManage,
  token,
  onChanged,
}: {
  familyId: string;
  members: Family["members"];
  students: FamilyStudent[];
  authorizations: Authorization[];
  canManage: boolean;
  token: string | null;
  onChanged: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [memberId, setMemberId] = useState(members[0]?.id ?? "");
  const [studentId, setStudentId] = useState(students[0]?.student_id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function label(auth: Authorization) {
    const member = members.find((m) => m.id === auth.family_member_id);
    const student = students.find((s) => s.student_id === auth.student_id);
    return {
      member: member?.relationship_label ?? "Miembro",
      student: student ? `${student.first_name} ${student.last_name}` : "Estudiante",
    };
  }

  return (
    <div className="flex flex-col gap-3">
      {authorizations.length === 0 && <EmptyState>No hay autorizaciones registradas.</EmptyState>}
      {authorizations.map((a) => {
        const l = label(a);
        return (
          <div key={a.id} className="flex items-center justify-between border border-line px-4 py-3">
            <span className="text-sm text-ink">
              {l.member} → {l.student}
            </span>
            <Badge>{a.authorized ? a.status : "REVOKED"}</Badge>
          </div>
        );
      })}

      {canManage && students.length === 0 && (
        <EmptyState>Necesitas al menos un estudiante verificado para crear autorizaciones.</EmptyState>
      )}

      {canManage && students.length > 0 && !open && (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Autorizar a alguien
        </Button>
      )}

      {canManage && open && students.length > 0 && (
        <form
          className="flex flex-col gap-3 border border-line p-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            setSubmitting(true);
            try {
              await api.post(`/families/${familyId}/authorizations`, { family_member_id: memberId, student_id: studentId, authorized: true }, token);
              setOpen(false);
              await onChanged();
            } catch (err) {
              setError(err instanceof ApiError ? err.message : "No se pudo guardar la autorización.");
            } finally {
              setSubmitting(false);
            }
          }}
        >
          <SelectField label="Miembro" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.relationship_label}
              </option>
            ))}
          </SelectField>
          <SelectField label="Estudiante" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            {students.map((s) => (
              <option key={s.student_id} value={s.student_id}>
                {s.first_name} {s.last_name}
              </option>
            ))}
          </SelectField>
          {error && <Alert>{error}</Alert>}
          <div className="flex gap-2">
            <Button type="submit" loading={submitting}>
              Autorizar
            </Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

function PickupSection({
  familyId,
  students,
  authorizations,
  members,
  schoolId,
  token,
}: {
  familyId: string;
  students: FamilyStudent[];
  authorizations: Authorization[];
  members: Family["members"];
  schoolId: string;
  token: string | null;
}) {
  const [session, setSession] = useState<PickupSession | null | undefined>(undefined);

  useEffect(() => {
    let ignore = false;
    api
      .get<PickupSession>(`/schools/${schoolId}/pickup-sessions/current`, token)
      .then((s) => {
        if (!ignore) setSession(s);
      })
      .catch(() => {
        if (!ignore) setSession(null);
      });
    return () => {
      ignore = true;
    };
  }, [schoolId, token]);

  if (session === undefined) return <Loading label="Consultando jornada de recojo" />;
  if (!session) return <EmptyState>No hay una jornada de recojo abierta hoy.</EmptyState>;
  if (students.length === 0) return <EmptyState>No tienes estudiantes verificados todavía.</EmptyState>;

  return (
    <div className="flex flex-col gap-4">
      {students.map((s) => (
        <StudentPickupRow
          key={s.student_id}
          familyId={familyId}
          student={s}
          session={session}
          eligibleCollectors={members.filter((m) =>
            authorizations.some(
              (a) => a.family_member_id === m.id && a.student_id === s.student_id && a.authorized && a.status === "ACTIVE",
            ),
          )}
          token={token}
        />
      ))}
    </div>
  );
}

function StudentPickupRow({
  familyId,
  student,
  session,
  eligibleCollectors,
  token,
}: {
  familyId: string;
  student: FamilyStudent;
  session: PickupSession;
  eligibleCollectors: Family["members"];
  token: string | null;
}) {
  // Clave por familia + estudiante: antes era solo por familia, lo que
  // bloqueaba pedir el turno de un segundo hijo mientras el primero seguía
  // activo (ver sección 18 del documento: hermanos deben poder solicitarse
  // por separado).
  const storageKey = `safe-pickup:last-request:${familyId}:${student.student_id}`;
  const [collectorId, setCollectorId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [request, setRequest] = useState<PickupRequest | null>(null);
  const [checkedStorage, setCheckedStorage] = useState(false);

  useEffect(() => {
    let ignore = false;
    const saved = typeof window !== "undefined" ? window.localStorage.getItem(storageKey) : null;
    if (!saved) {
      setCheckedStorage(true);
      return;
    }
    api
      .get<PickupRequest>(`/pickup/requests/${saved}`, token)
      .then((r) => {
        if (ignore) return;
        if (!["COMPLETED", "CANCELLED", "REJECTED"].includes(r.status)) setRequest(r);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!ignore) setCheckedStorage(true);
      });
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  useEffect(() => {
    if (!request || ["COMPLETED", "CANCELLED", "REJECTED"].includes(request.status)) return;
    const interval = setInterval(() => {
      api
        .get<PickupRequest>(`/pickup/requests/${request.id}`, token)
        .then(setRequest)
        .catch(() => undefined);
    }, 4000);
    return () => clearInterval(interval);
  }, [request, token]);

  if (!checkedStorage) return null;

  if (request && !["COMPLETED", "CANCELLED", "REJECTED"].includes(request.status)) {
    return (
      <div className="border border-line p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-ink">
            {student.first_name} {student.last_name}
          </span>
          <Badge>{request.status}</Badge>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="font-mono text-2xl text-ink">
            {request.turn_number ? `#${request.turn_number}` : "—"}
          </span>
          <Button
            variant="danger"
            onClick={async () => {
              const updated = await api.post<PickupRequest>(`/pickup/requests/${request.id}/cancel`, {}, token);
              setRequest(updated);
              window.localStorage.removeItem(storageKey);
            }}
          >
            Cancelar solicitud
          </Button>
        </div>
      </div>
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
          const created = await api.post<PickupRequest>(
            "/pickup/requests",
            { pickup_session_id: session.id, student_id: student.student_id, intended_collector_member_id: collectorId },
            token,
          );
          setRequest(created);
          window.localStorage.setItem(storageKey, created.id);
        } catch (err) {
          setError(err instanceof ApiError ? err.message : "No se pudo registrar la solicitud.");
        } finally {
          setSubmitting(false);
        }
      }}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <span className="text-sm font-medium text-ink">
          {student.first_name} {student.last_name}
        </span>
        <SelectField label="Quién recoge" value={collectorId} onChange={(e) => setCollectorId(e.target.value)} className="max-w-xs">
          <option value="">Selecciona...</option>
          {eligibleCollectors.map((m) => (
            <option key={m.id} value={m.id}>
              {m.relationship_label}
            </option>
          ))}
        </SelectField>
      </div>
      {eligibleCollectors.length === 0 && (
        <Alert tone="warn">Nadie está autorizado todavía para recoger a este estudiante.</Alert>
      )}
      {error && <Alert>{error}</Alert>}
      <Button type="submit" loading={submitting} disabled={!collectorId} className="self-start">
        <Send className="size-3.5" strokeWidth={1.75} />
        Solicitar turno
      </Button>
    </form>
  );
}
