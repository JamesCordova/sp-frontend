"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, Plus, X } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { api, ApiError } from "@/lib/api";
import type {
  AcademicYear,
  Classroom,
  PendingFamilyStudent,
  PickupDelivery,
  PickupSession,
  SchoolUserRoleItem,
  Student,
} from "@/lib/types";
import { Alert, Badge, Button, Card, EmptyState, Field, Loading, PageHeader, SelectField } from "@/components/ui";

export default function AdminSchoolPage() {
  const { schoolId } = useParams<{ schoolId: string }>();
  const { token } = useAuth();

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/dashboard" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted hover:text-ink">
          <ArrowLeft className="size-3.5" strokeWidth={1.75} />
          Panel
        </Link>
        <PageHeader title="Administración" description="Verificaciones, jornadas de recojo e historial." />
      </div>

      <Card title="Aulas">
        <Classrooms schoolId={schoolId} token={token} />
      </Card>

      <Card title="Estudiantes">
        <Students schoolId={schoolId} token={token} />
      </Card>

      <Card title="Docentes y administradores">
        <StaffRoles schoolId={schoolId} token={token} />
      </Card>

      <Card title="Vínculos familia-estudiante pendientes">
        <PendingLinks schoolId={schoolId} token={token} />
      </Card>

      <Card title="Jornadas de recojo">
        <Sessions schoolId={schoolId} token={token} />
      </Card>

      <Card title="Historial de entregas">
        <Deliveries schoolId={schoolId} token={token} />
      </Card>
    </div>
  );
}

function Classrooms({ schoolId, token }: { schoolId: string; token: string | null }) {
  const [classrooms, setClassrooms] = useState<Classroom[] | null>(null);
  const [years, setYears] = useState<AcademicYear[] | null>(null);
  const [open, setOpen] = useState(false);
  const [yearId, setYearId] = useState("");
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("");
  const [section, setSection] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const [c, y] = await Promise.all([
        api.get<Classroom[]>(`/admin/schools/${schoolId}/classrooms`, token),
        api.get<AcademicYear[]>(`/admin/schools/${schoolId}/academic-years`, token),
      ]);
      setClassrooms(c);
      setYears(y);
      if (y[0]) setYearId(y[0].id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo cargar la información.");
    }
  }, [schoolId, token]);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.get<Classroom[]>(`/admin/schools/${schoolId}/classrooms`, token),
      api.get<AcademicYear[]>(`/admin/schools/${schoolId}/academic-years`, token),
    ])
      .then(([c, y]) => {
        if (ignore) return;
        setClassrooms(c);
        setYears(y);
        if (y[0]) setYearId(y[0].id);
      })
      .catch((err) => {
        if (!ignore) setError(err instanceof ApiError ? err.message : "No se pudo cargar la información.");
      });
    return () => {
      ignore = true;
    };
  }, [schoolId, token]);

  return (
    <div className="flex flex-col gap-3">
      {error && <Alert>{error}</Alert>}
      {classrooms === null && <Loading label="Cargando" />}
      {classrooms?.length === 0 && <EmptyState>No hay aulas registradas.</EmptyState>}
      {classrooms?.map((c) => (
        <div key={c.id} className="flex items-center justify-between border border-line px-4 py-3">
          <span className="text-sm text-ink">
            {c.grade} {c.section ?? ""} — {c.name}
          </span>
          <Badge>{c.status}</Badge>
        </div>
      ))}

      {!open && (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          <Plus className="size-3.5" strokeWidth={1.75} />
          Nueva aula
        </Button>
      )}

      {open && (
        <form
          className="flex flex-col gap-3 border border-line p-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            setSubmitting(true);
            try {
              await api.post(
                `/admin/schools/${schoolId}/classrooms`,
                { academic_year_id: yearId, name, grade, section: section || undefined },
                token,
              );
              setName("");
              setGrade("");
              setSection("");
              setOpen(false);
              await load();
            } catch (err) {
              setError(err instanceof ApiError ? err.message : "No se pudo crear el aula.");
            } finally {
              setSubmitting(false);
            }
          }}
        >
          {years !== null && years.length === 0 ? (
            <EmptyState>No hay años académicos registrados para este colegio.</EmptyState>
          ) : (
            <SelectField label="Año académico" value={yearId} onChange={(e) => setYearId(e.target.value)}>
              {years?.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name}
                </option>
              ))}
            </SelectField>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Nombre" placeholder="4 años A" required value={name} onChange={(e) => setName(e.target.value)} />
            <Field label="Grado" placeholder="4 años" required value={grade} onChange={(e) => setGrade(e.target.value)} />
            <Field label="Sección" placeholder="A" value={section} onChange={(e) => setSection(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button type="submit" loading={submitting} disabled={!yearId}>
              Guardar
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

function Students({ schoolId, token }: { schoolId: string; token: string | null }) {
  const [students, setStudents] = useState<Student[] | null>(null);
  const [classrooms, setClassrooms] = useState<Classroom[] | null>(null);
  const [open, setOpen] = useState(false);
  const [studentCode, setStudentCode] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [classroomId, setClassroomId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, c] = await Promise.all([
        api.get<Student[]>(`/admin/schools/${schoolId}/students`, token),
        api.get<Classroom[]>(`/admin/schools/${schoolId}/classrooms`, token),
      ]);
      setStudents(s);
      setClassrooms(c);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo cargar la información.");
    }
  }, [schoolId, token]);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.get<Student[]>(`/admin/schools/${schoolId}/students`, token),
      api.get<Classroom[]>(`/admin/schools/${schoolId}/classrooms`, token),
    ])
      .then(([s, c]) => {
        if (ignore) return;
        setStudents(s);
        setClassrooms(c);
      })
      .catch((err) => {
        if (!ignore) setError(err instanceof ApiError ? err.message : "No se pudo cargar la información.");
      });
    return () => {
      ignore = true;
    };
  }, [schoolId, token]);

  return (
    <div className="flex flex-col gap-3">
      {error && <Alert>{error}</Alert>}
      {students === null && <Loading label="Cargando" />}
      {students?.length === 0 && <EmptyState>No hay estudiantes registrados.</EmptyState>}
      {students?.map((s) => (
        <div key={s.id} className="flex items-center justify-between border border-line px-4 py-3">
          <span className="text-sm text-ink">
            {s.first_name} {s.last_name} <span className="text-muted">({s.student_code})</span>
          </span>
          <Badge>{s.status}</Badge>
        </div>
      ))}

      {!open && (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          <Plus className="size-3.5" strokeWidth={1.75} />
          Nuevo estudiante
        </Button>
      )}

      {open && (
        <form
          className="flex flex-col gap-3 border border-line p-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            setSubmitting(true);
            try {
              await api.post(
                `/admin/schools/${schoolId}/students`,
                {
                  student_code: studentCode,
                  first_name: firstName,
                  last_name: lastName,
                  classroom_id: classroomId || undefined,
                },
                token,
              );
              setStudentCode("");
              setFirstName("");
              setLastName("");
              setOpen(false);
              await load();
            } catch (err) {
              setError(err instanceof ApiError ? err.message : "No se pudo crear el estudiante.");
            } finally {
              setSubmitting(false);
            }
          }}
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <Field
              label="Código"
              placeholder="EST-0001"
              required
              value={studentCode}
              onChange={(e) => setStudentCode(e.target.value)}
            />
            <Field label="Nombres" required value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            <Field label="Apellidos" required value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </div>
          <SelectField label="Aula (opcional)" value={classroomId} onChange={(e) => setClassroomId(e.target.value)}>
            <option value="">Sin asignar todavía</option>
            {classrooms?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.grade} {c.section ?? ""} — {c.name}
              </option>
            ))}
          </SelectField>
          {error && <Alert>{error}</Alert>}
          <div className="flex gap-2">
            <Button type="submit" loading={submitting}>
              Guardar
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

function StaffRoles({ schoolId, token }: { schoolId: string; token: string | null }) {
  const [roles, setRoles] = useState<SchoolUserRoleItem[] | null>(null);
  const [classrooms, setClassrooms] = useState<Classroom[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [roleEmail, setRoleEmail] = useState("");
  const [role, setRole] = useState("TEACHER");
  const [grantingRole, setGrantingRole] = useState(false);

  const [teacherEmail, setTeacherEmail] = useState("");
  const [teacherClassroomId, setTeacherClassroomId] = useState("");
  const [assigningTeacher, setAssigningTeacher] = useState(false);

  const load = useCallback(async () => {
    try {
      const [r, c] = await Promise.all([
        api.get<SchoolUserRoleItem[]>(`/admin/schools/${schoolId}/roles`, token),
        api.get<Classroom[]>(`/admin/schools/${schoolId}/classrooms`, token),
      ]);
      setRoles(r);
      setClassrooms(c);
      if (c[0]) setTeacherClassroomId(c[0].id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo cargar la información.");
    }
  }, [schoolId, token]);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.get<SchoolUserRoleItem[]>(`/admin/schools/${schoolId}/roles`, token),
      api.get<Classroom[]>(`/admin/schools/${schoolId}/classrooms`, token),
    ])
      .then(([r, c]) => {
        if (ignore) return;
        setRoles(r);
        setClassrooms(c);
        if (c[0]) setTeacherClassroomId(c[0].id);
      })
      .catch((err) => {
        if (!ignore) setError(err instanceof ApiError ? err.message : "No se pudo cargar la información.");
      });
    return () => {
      ignore = true;
    };
  }, [schoolId, token]);

  return (
    <div className="flex flex-col gap-6">
      {error && <Alert>{error}</Alert>}
      {roles === null && <Loading label="Cargando" />}
      {roles?.length === 0 && <EmptyState>Nadie tiene un rol asignado todavía.</EmptyState>}
      <div className="flex flex-col gap-3">
        {roles?.map((r) => (
          <div key={r.id} className="flex items-center justify-between border border-line px-4 py-3">
            <span className="text-sm text-ink">
              {r.full_name} <span className="text-muted">({r.email})</span>
            </span>
            <Badge>{r.role}</Badge>
          </div>
        ))}
      </div>

      <form
        className="flex flex-col gap-3 border border-line p-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          setGrantingRole(true);
          try {
            await api.post(`/admin/schools/${schoolId}/roles`, { email: roleEmail, role }, token);
            setRoleEmail("");
            await load();
          } catch (err) {
            setError(err instanceof ApiError ? err.message : "No se pudo otorgar el rol.");
          } finally {
            setGrantingRole(false);
          }
        }}
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Otorgar rol</p>
        <p className="text-xs text-muted">La persona debe haber creado su cuenta antes (con ese correo).</p>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <Field label="Correo" type="email" required value={roleEmail} onChange={(e) => setRoleEmail(e.target.value)} />
          <SelectField label="Rol" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="TEACHER">TEACHER</option>
            <option value="ADMIN">ADMIN</option>
            <option value="PARENT">PARENT</option>
          </SelectField>
        </div>
        <Button type="submit" loading={grantingRole} className="self-start">
          Otorgar
        </Button>
      </form>

      <form
        className="flex flex-col gap-3 border border-line p-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          setAssigningTeacher(true);
          try {
            await api.post(
              `/admin/schools/${schoolId}/classrooms/${teacherClassroomId}/teachers`,
              { email: teacherEmail, is_primary: true },
              token,
            );
            setTeacherEmail("");
          } catch (err) {
            setError(err instanceof ApiError ? err.message : "No se pudo asignar el aula.");
          } finally {
            setAssigningTeacher(false);
          }
        }}
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Asignar docente a un aula</p>
        {classrooms?.length === 0 ? (
          <EmptyState>Crea un aula primero.</EmptyState>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr]">
              <Field
                label="Correo del docente"
                type="email"
                required
                value={teacherEmail}
                onChange={(e) => setTeacherEmail(e.target.value)}
              />
              <SelectField label="Aula" value={teacherClassroomId} onChange={(e) => setTeacherClassroomId(e.target.value)}>
                {classrooms?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.grade} {c.section ?? ""} — {c.name}
                  </option>
                ))}
              </SelectField>
            </div>
            <Button type="submit" loading={assigningTeacher} disabled={!teacherClassroomId} className="self-start">
              Asignar
            </Button>
          </>
        )}
      </form>
    </div>
  );
}

function PendingLinks({ schoolId, token }: { schoolId: string; token: string | null }) {
  const [items, setItems] = useState<PendingFamilyStudent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.get<PendingFamilyStudent[]>(
        `/admin/schools/${schoolId}/family-students?review_status=PENDING`,
        token,
      );
      setItems(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo cargar la lista.");
    }
  }, [schoolId, token]);

  useEffect(() => {
    let ignore = false;
    api
      .get<PendingFamilyStudent[]>(`/admin/schools/${schoolId}/family-students?review_status=PENDING`, token)
      .then((data) => {
        if (!ignore) setItems(data);
      })
      .catch((err) => {
        if (!ignore) setError(err instanceof ApiError ? err.message : "No se pudo cargar la lista.");
      });
    return () => {
      ignore = true;
    };
  }, [schoolId, token]);

  async function review(id: string, approve: boolean) {
    setBusyId(id);
    try {
      await api.post(`/admin/schools/${schoolId}/family-students/${id}/verify`, { approve }, token);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo actualizar.");
    } finally {
      setBusyId(null);
    }
  }

  if (error) return <Alert>{error}</Alert>;
  if (items === null) return <Loading label="Cargando" />;
  if (items.length === 0) return <EmptyState>No hay vínculos pendientes.</EmptyState>;

  return (
    <div className="flex flex-col gap-3">
      {items.map((item) => (
        <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 border border-line px-4 py-3">
          <span className="text-sm text-ink">
            {item.family_name} → {item.student_name}{" "}
            <span className="text-muted">({item.relationship_type})</span>
          </span>
          <div className="flex gap-2">
            <Button variant="secondary" loading={busyId === item.id} onClick={() => review(item.id, true)}>
              <Check className="size-3.5" strokeWidth={1.75} />
              Aprobar
            </Button>
            <Button variant="danger" loading={busyId === item.id} onClick={() => review(item.id, false)}>
              <X className="size-3.5" strokeWidth={1.75} />
              Rechazar
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

function Sessions({ schoolId, token }: { schoolId: string; token: string | null }) {
  const [sessions, setSessions] = useState<PickupSession[] | null>(null);
  const [years, setYears] = useState<AcademicYear[] | null>(null);
  const [open, setOpen] = useState(false);
  const [yearId, setYearId] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState("12:30");
  const [endTime, setEndTime] = useState("13:30");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, y] = await Promise.all([
        api.get<PickupSession[]>(`/admin/schools/${schoolId}/pickup-sessions`, token),
        api.get<AcademicYear[]>(`/admin/schools/${schoolId}/academic-years`, token),
      ]);
      setSessions(s);
      setYears(y);
      if (y[0]) setYearId(y[0].id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo cargar la información.");
    }
  }, [schoolId, token]);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.get<PickupSession[]>(`/admin/schools/${schoolId}/pickup-sessions`, token),
      api.get<AcademicYear[]>(`/admin/schools/${schoolId}/academic-years`, token),
    ])
      .then(([s, y]) => {
        if (ignore) return;
        setSessions(s);
        setYears(y);
        if (y[0]) setYearId(y[0].id);
      })
      .catch((err) => {
        if (!ignore) setError(err instanceof ApiError ? err.message : "No se pudo cargar la información.");
      });
    return () => {
      ignore = true;
    };
  }, [schoolId, token]);

  return (
    <div className="flex flex-col gap-3">
      {error && <Alert>{error}</Alert>}
      {sessions === null && <Loading label="Cargando" />}
      {sessions?.length === 0 && <EmptyState>No hay jornadas registradas.</EmptyState>}
      {sessions?.map((s) => (
        <div key={s.id} className="flex items-center justify-between border border-line px-4 py-3">
          <span className="text-sm text-ink">
            {s.session_date} · {s.start_time}
            {s.end_time ? ` – ${s.end_time}` : ""}
          </span>
          <Badge>{s.status}</Badge>
        </div>
      ))}

      {!open && (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          <Plus className="size-3.5" strokeWidth={1.75} />
          Abrir jornada
        </Button>
      )}

      {open && (
        <form
          className="flex flex-col gap-3 border border-line p-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            setSubmitting(true);
            try {
              await api.post(
                `/admin/schools/${schoolId}/pickup-sessions`,
                {
                  school_id: schoolId,
                  academic_year_id: yearId,
                  session_date: date,
                  start_time: startTime,
                  end_time: endTime || undefined,
                },
                token,
              );
              setOpen(false);
              await load();
            } catch (err) {
              setError(err instanceof ApiError ? err.message : "No se pudo abrir la jornada.");
            } finally {
              setSubmitting(false);
            }
          }}
        >
          {years !== null && years.length === 0 ? (
            <EmptyState>No hay años académicos registrados para este colegio.</EmptyState>
          ) : (
            <SelectField label="Año académico" value={yearId} onChange={(e) => setYearId(e.target.value)}>
              {years?.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name}
                </option>
              ))}
            </SelectField>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Fecha" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
            <Field label="Hora inicio" type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            <Field label="Hora fin" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button type="submit" loading={submitting} disabled={!yearId}>
              Guardar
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

function Deliveries({ schoolId, token }: { schoolId: string; token: string | null }) {
  const [items, setItems] = useState<PickupDelivery[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<PickupDelivery[]>(`/admin/schools/${schoolId}/deliveries`, token)
      .then(setItems)
      .catch((err) => setError(err instanceof ApiError ? err.message : "No se pudo cargar el historial."));
  }, [schoolId, token]);

  if (error) return <Alert>{error}</Alert>;
  if (items === null) return <Loading label="Cargando" />;
  if (items.length === 0) return <EmptyState>Sin entregas registradas todavía.</EmptyState>;

  return (
    <div className="flex flex-col gap-3">
      {items.map((d) => (
        <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 border border-line px-4 py-3 text-sm">
          <span className="text-ink">{new Date(d.delivered_at).toLocaleString("es-PE")}</span>
          <span className="text-muted">{d.verification_method}</span>
          <Badge>{d.status}</Badge>
        </div>
      ))}
    </div>
  );
}
