"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, Megaphone } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { api, ApiError } from "@/lib/api";
import type { PickupDelivery, PickupRequestQueueItem } from "@/lib/types";
import { Alert, Badge, Button, Card, EmptyState, Loading, PageHeader, SelectField } from "@/components/ui";

const VERIFICATION_METHODS = [
  { value: "MANUAL_IDENTITY_CHECK", label: "Verificación manual de identidad" },
  { value: "DIGITAL_REQUEST", label: "Solicitud digital" },
  { value: "QR", label: "Código QR" },
];

export default function TeacherClassroomPage() {
  const { classroomId } = useParams<{ classroomId: string }>();
  const { token } = useAuth();
  const [queue, setQueue] = useState<PickupRequestQueueItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.get<PickupRequestQueueItem[]>(`/teacher/classrooms/${classroomId}/queue`, token);
      setQueue(data);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo cargar la cola.");
    }
  }, [classroomId, token]);

  useEffect(() => {
    let ignore = false;
    const tick = () => {
      api
        .get<PickupRequestQueueItem[]>(`/teacher/classrooms/${classroomId}/queue`, token)
        .then((data) => {
          if (ignore) return;
          setQueue(data);
          setError(null);
        })
        .catch((err) => {
          if (ignore) return;
          setError(err instanceof ApiError ? err.message : "No se pudo cargar la cola.");
        });
    };
    tick();
    const interval = setInterval(tick, 5000);
    return () => {
      ignore = true;
      clearInterval(interval);
    };
  }, [classroomId, token]);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/dashboard" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted hover:text-ink">
          <ArrowLeft className="size-3.5" strokeWidth={1.75} />
          Panel
        </Link>
        <PageHeader title="Cola de recojo" description="Se actualiza automáticamente." />
      </div>

      {error && <Alert>{error}</Alert>}
      {queue === null && !error && <Loading label="Cargando cola" />}
      {queue && queue.length === 0 && <EmptyState>No hay solicitudes en espera.</EmptyState>}

      <div className="flex flex-col gap-3">
        {queue?.map((item) => (
          <QueueRow key={item.id} item={item} token={token} onChanged={load} />
        ))}
      </div>
    </div>
  );
}

function QueueRow({
  item,
  token,
  onChanged,
}: {
  item: PickupRequestQueueItem;
  token: string | null;
  onChanged: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [delivering, setDelivering] = useState(false);
  const [collectorId, setCollectorId] = useState(item.intended_collector_member_id);
  const [method, setMethod] = useState("MANUAL_IDENTITY_CHECK");
  const [observation, setObservation] = useState("");

  async function call() {
    setBusy(true);
    setError(null);
    try {
      await api.post(`/teacher/requests/${item.id}/call`, {}, token);
      await onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo llamar.");
    } finally {
      setBusy(false);
    }
  }

  async function deliver(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post<PickupDelivery>(
        `/teacher/requests/${item.id}/deliver`,
        { collector_member_id: collectorId, verification_method: method, observation: observation || undefined },
        token,
      );
      await onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo registrar la entrega.");
    } finally {
      setBusy(false);
    }
  }

  const sameCollector = collectorId === item.intended_collector_member_id;

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="font-mono text-2xl text-ink">{item.turn_number ? `#${item.turn_number}` : "—"}</span>
          <span className="flex flex-col">
            <span className="text-sm font-medium text-ink">{item.student_name}</span>
            <span className="text-xs text-muted">Solicitó: {item.requested_by_name}</span>
          </span>
        </div>
        <Badge>{item.status}</Badge>
      </div>

      {error && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}

      {(item.status === "PENDING" || item.status === "QUEUED") && (
        <div className="mt-4">
          <Button onClick={call} loading={busy}>
            <Megaphone className="size-3.5" strokeWidth={1.75} />
            Llamar
          </Button>
        </div>
      )}

      {(item.status === "CALLED" || item.status === "IN_PROGRESS") && !delivering && (
        <div className="mt-4">
          <p className="mb-2 text-xs text-muted">
            Prevista para recoger: <span className="text-ink">{item.intended_collector_name}</span>
          </p>
          <Button onClick={() => setDelivering(true)}>
            <Check className="size-3.5" strokeWidth={1.75} />
            Registrar entrega
          </Button>
        </div>
      )}

      {delivering && (
        <form className="mt-4 flex flex-col gap-3 border border-line p-4" onSubmit={deliver}>
          {!sameCollector && (
            <Alert tone="warn">
              Vas a registrar la entrega a una persona distinta a la prevista ({item.intended_collector_name}). El
              sistema volverá a validar que esté autorizada.
            </Alert>
          )}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">ID de quien recoge</span>
            <input
              className="border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-ink"
              value={collectorId}
              onChange={(e) => setCollectorId(e.target.value)}
            />
            <span className="text-xs text-muted">
              Por defecto: la persona prevista ({item.intended_collector_name}). Cámbialo solo si llegó alguien
              distinto y ya tienes su ID de familiar.
            </span>
          </label>
          <SelectField label="Método de verificación" value={method} onChange={(e) => setMethod(e.target.value)}>
            {VERIFICATION_METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </SelectField>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">Observación (opcional)</span>
            <input
              className="border border-line bg-paper px-3 py-2 text-sm text-ink outline-none focus:border-ink"
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
            />
          </label>
          <div className="flex gap-2">
            <Button type="submit" loading={busy}>
              Confirmar entrega
            </Button>
            <Button type="button" variant="ghost" onClick={() => setDelivering(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
