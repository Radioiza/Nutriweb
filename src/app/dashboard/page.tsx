"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from ".././lib/supabase";
import { useRouter } from "next/navigation";

interface Paciente {
  id: string;
  nombre: string;
  email: string;
  telefono: string | null;
  edad: number | null;
  genero: string | null;
  tipo_consulta: string | null;
  peso_inicial_kg: number | null;
  estatura_cm: number | null;
  cintura_cm: number | null;
  cadera_cm: number | null;
  brazo_cm: number | null;
  muslo_cm: number | null;
  cuello_cm: number | null;
  fecha_registro: string | null;
  estado_consulta: string | null;
  estado_pago: string | null;
  complejidad: string | null;
}

interface Cita {
  id: string;
  nombre_paciente: string;
  email_paciente: string;
  fecha: string;
  hora: string;
  tipo: string | null;
  estado: string | null;
}

type Vista = "pacientes" | "citas";

function formatearFecha(fecha: string | null): string {
  if (!fecha) return "—";
  try {
    return new Date(fecha).toLocaleDateString("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

function formatearFechaCita(fecha: string): string {
  try {
    const [y, m, d] = fecha.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("es-MX", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return fecha;
  }
}

function calcularIMC(peso: number | null, estatura: number | null): string {
  if (!peso || !estatura) return "—";
  const estaturaM = estatura / 100;
  return (peso / (estaturaM * estaturaM)).toFixed(1);
}

function PillEstado({ estado }: { estado: string | null }) {
  const valor = estado ?? "Pendiente";
  const estilos: Record<string, string> = {
    Pendiente: "bg-yellow-100 text-yellow-700 border-yellow-200",
    Confirmada: "bg-[#D1FAE5] text-[#059669] border-[#10B981]/30",
    Cancelada: "bg-red-50 text-red-700 border-red-200",
  };
  const c = estilos[valor] ?? estilos.Pendiente;
  return (
    <span className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full border ${c}`}>
      {valor}
    </span>
  );
}

export default function Dashboard() {
  const [vista, setVista] = useState<Vista>("pacientes");
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [citas, setCitas] = useState<Cita[]>([]);
  const [cargando, setCargando] = useState(true);
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState<Paciente | null>(null);
  const [actualizandoId, setActualizandoId] = useState<string | null>(null);
  const router = useRouter();

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    const [pacRes, citasRes] = await Promise.all([
      supabase.from("pacientes").select("*").order("fecha_registro", { ascending: false }),
      supabase.from("citas").select("*").order("fecha", { ascending: true }),
    ]);

    if (pacRes.error) console.error("Error pacientes:", pacRes.error);
    else setPacientes(pacRes.data || []);

    if (citasRes.error) console.error("Error citas:", citasRes.error);
    else setCitas(citasRes.data || []);

    setCargando(false);
  }, []);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }
      await cargarDatos();
    };
    init();
  }, [router, cargarDatos]);

  const cambiarEstadoCita = async (id: string, nuevoEstado: "Confirmada" | "Cancelada") => {
    setActualizandoId(id);
    const { error } = await supabase.from("citas").update({ estado: nuevoEstado }).eq("id", id);
    if (error) {
      console.error("Error actualizando cita:", error);
      alert(`No se pudo actualizar la cita: ${error.message}`);
    } else {
      setCitas((prev) => prev.map((c) => (c.id === id ? { ...c, estado: nuevoEstado } : c)));
    }
    setActualizandoId(null);
  };

  const citasPendientes = citas.filter((c) => (c.estado ?? "Pendiente") === "Pendiente").length;

  return (
    <main className="min-h-screen bg-[#F8FAFC] p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-[#1E293B]">Panel de la Nutrióloga</h1>
          <button
            onClick={() => supabase.auth.signOut().then(() => router.push("/login"))}
            className="text-sm font-medium text-gray-600 hover:text-red-600 transition-colors"
          >
            Cerrar sesión
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-white p-1 rounded-xl shadow-sm w-fit">
          <button
            onClick={() => setVista("pacientes")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              vista === "pacientes"
                ? "bg-[#10B981] text-white shadow"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            Pacientes <span className="ml-1 opacity-70">({pacientes.length})</span>
          </button>
          <button
            onClick={() => setVista("citas")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              vista === "citas"
                ? "bg-[#10B981] text-white shadow"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            Citas Presenciales{" "}
            <span className="ml-1 opacity-70">
              ({citas.length}
              {citasPendientes > 0 && ` · ${citasPendientes} pendiente${citasPendientes === 1 ? "" : "s"}`})
            </span>
          </button>
        </div>

        {cargando ? (
          <p className="text-center text-[#14B8A6] font-medium text-lg">Cargando base de datos...</p>
        ) : vista === "pacientes" ? (
          <TablaPacientes pacientes={pacientes} onVerDetalles={setPacienteSeleccionado} />
        ) : (
          <TablaCitas
            citas={citas}
            actualizandoId={actualizandoId}
            onConfirmar={(id) => cambiarEstadoCita(id, "Confirmada")}
            onCancelar={(id) => cambiarEstadoCita(id, "Cancelada")}
          />
        )}
      </div>

      {pacienteSeleccionado && (
        <PanelDetalle paciente={pacienteSeleccionado} onCerrar={() => setPacienteSeleccionado(null)} />
      )}
    </main>
  );
}

function TablaPacientes({
  pacientes,
  onVerDetalles,
}: {
  pacientes: Paciente[];
  onVerDetalles: (p: Paciente) => void;
}) {
  return (
    <div className="bg-white rounded-2xl shadow-lg border-t-4 border-[#10B981] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100 text-[#1E293B]">
              <th className="p-4 font-semibold">Nombre</th>
              <th className="p-4 font-semibold">Motivo</th>
              <th className="p-4 font-semibold">Edad</th>
              <th className="p-4 font-semibold">Sexo</th>
              <th className="p-4 font-semibold">Peso</th>
              <th className="p-4 font-semibold">Estatura</th>
              <th className="p-4 font-semibold">IMC</th>
              <th className="p-4 font-semibold">Registro</th>
              <th className="p-4 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {pacientes.map((p) => (
              <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors text-black">
                <td className="p-4">
                  <div className="font-medium">{p.nombre}</div>
                  <div className="text-xs text-gray-500">{p.email}</div>
                </td>
                <td className="p-4">
                  {p.tipo_consulta ? (
                    <span className="inline-block bg-[#D1FAE5] text-[#059669] text-xs font-semibold px-2.5 py-1 rounded-full">
                      {p.tipo_consulta}
                    </span>
                  ) : (
                    <span className="text-gray-400">—</span>
                  )}
                </td>
                <td className="p-4">{p.edad ?? "—"}</td>
                <td className="p-4">{p.genero ?? "—"}</td>
                <td className="p-4">{p.peso_inicial_kg ? `${p.peso_inicial_kg} kg` : "—"}</td>
                <td className="p-4">{p.estatura_cm ? `${p.estatura_cm} cm` : "—"}</td>
                <td className="p-4 font-medium">{calcularIMC(p.peso_inicial_kg, p.estatura_cm)}</td>
                <td className="p-4 text-gray-500 text-sm">{formatearFecha(p.fecha_registro)}</td>
                <td className="p-4">
                  <button
                    onClick={() => onVerDetalles(p)}
                    className="text-[#10B981] hover:text-[#059669] font-medium transition-colors"
                  >
                    Ver Detalles
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pacientes.length === 0 && (
        <div className="p-8 text-center text-gray-500">Aún no hay pacientes registrados.</div>
      )}
    </div>
  );
}

function TablaCitas({
  citas,
  actualizandoId,
  onConfirmar,
  onCancelar,
}: {
  citas: Cita[];
  actualizandoId: string | null;
  onConfirmar: (id: string) => void;
  onCancelar: (id: string) => void;
}) {
  return (
    <div className="bg-white rounded-2xl shadow-lg border-t-4 border-[#10B981] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100 text-[#1E293B]">
              <th className="p-4 font-semibold">Paciente</th>
              <th className="p-4 font-semibold">Fecha</th>
              <th className="p-4 font-semibold">Hora</th>
              <th className="p-4 font-semibold">Estado</th>
              <th className="p-4 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {citas.map((c) => {
              const estado = c.estado ?? "Pendiente";
              const procesando = actualizandoId === c.id;
              return (
                <tr key={c.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors text-black">
                  <td className="p-4">
                    <div className="font-medium">{c.nombre_paciente}</div>
                    <div className="text-xs text-gray-500">{c.email_paciente}</div>
                  </td>
                  <td className="p-4 text-sm">{formatearFechaCita(c.fecha)}</td>
                  <td className="p-4 font-medium">{c.hora}</td>
                  <td className="p-4">
                    <PillEstado estado={estado} />
                  </td>
                  <td className="p-4">
                    <div className="flex gap-2">
                      {estado !== "Confirmada" && (
                        <button
                          onClick={() => onConfirmar(c.id)}
                          disabled={procesando}
                          className="bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Confirmar
                        </button>
                      )}
                      {estado !== "Cancelada" && (
                        <button
                          onClick={() => onCancelar(c.id)}
                          disabled={procesando}
                          className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Cancelar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {citas.length === 0 && (
        <div className="p-8 text-center text-gray-500">Aún no hay citas agendadas.</div>
      )}
    </div>
  );
}

function PanelDetalle({ paciente, onCerrar }: { paciente: Paciente; onCerrar: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex justify-end" onClick={onCerrar}>
      <div
        className="bg-white w-full max-w-lg h-full shadow-2xl overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 bg-[#10B981] text-white sticky top-0 z-10 shadow-md">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold">{paciente.nombre}</h2>
              <p className="text-[#D1FAE5] text-sm">{paciente.email}</p>
              {paciente.telefono && <p className="text-[#D1FAE5] text-sm">📞 {paciente.telefono}</p>}
            </div>
            <button
              onClick={onCerrar}
              className="hover:bg-black/10 p-2 rounded-full transition-colors text-xl font-bold"
            >
              ✕
            </button>
          </div>
          {paciente.tipo_consulta && (
            <div className="mt-3 inline-block bg-white/20 text-white text-xs font-semibold px-3 py-1 rounded-full">
              {paciente.tipo_consulta}
            </div>
          )}
        </div>

        <div className="p-6 space-y-6 text-[#1E293B]">
          <Section titulo="Datos personales">
            <Dato label="Edad" valor={paciente.edad ? `${paciente.edad} años` : "—"} />
            <Dato label="Sexo" valor={paciente.genero ?? "—"} />
            <Dato label="Teléfono" valor={paciente.telefono ?? "—"} />
            <Dato label="Registro" valor={formatearFecha(paciente.fecha_registro)} />
          </Section>

          <Section titulo="Antropometría">
            <Dato label="Peso inicial" valor={paciente.peso_inicial_kg ? `${paciente.peso_inicial_kg} kg` : "—"} />
            <Dato label="Estatura" valor={paciente.estatura_cm ? `${paciente.estatura_cm} cm` : "—"} />
            <Dato label="IMC" valor={calcularIMC(paciente.peso_inicial_kg, paciente.estatura_cm)} />
          </Section>

          <Section titulo="Medidas corporales">
            <Dato label="Cintura" valor={paciente.cintura_cm ? `${paciente.cintura_cm} cm` : "—"} />
            <Dato label="Cadera" valor={paciente.cadera_cm ? `${paciente.cadera_cm} cm` : "—"} />
            <Dato label="Brazo" valor={paciente.brazo_cm ? `${paciente.brazo_cm} cm` : "—"} />
            <Dato label="Muslo" valor={paciente.muslo_cm ? `${paciente.muslo_cm} cm` : "—"} />
            <Dato label="Cuello" valor={paciente.cuello_cm ? `${paciente.cuello_cm} cm` : "—"} />
          </Section>

          <Section titulo="Estado del expediente">
            <Dato label="Consulta" valor={paciente.estado_consulta ?? "—"} />
            <Dato label="Pago" valor={paciente.estado_pago ?? "—"} />
            <Dato label="Complejidad" valor={paciente.complejidad ?? "—"} />
          </Section>
        </div>
      </div>
    </div>
  );
}

function Section({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="text-xs font-bold uppercase text-gray-500 tracking-wider mb-3">{titulo}</h3>
      <div className="grid grid-cols-2 gap-4">{children}</div>
    </section>
  );
}

function Dato({ label, valor }: { label: string; valor: string }) {
  return (
    <div>
      <div className="text-xs text-gray-500 font-medium">{label}</div>
      <div className="text-base font-semibold">{valor}</div>
    </div>
  );
}
