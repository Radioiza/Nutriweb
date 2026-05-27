"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";
import Link from "next/link";

const PALABRAS_BLOQUEADAS = [
  // ofensivas
  "penetrador", "penetrar", "penetra",
  "puto", "puta", "pendejo", "pendeja", "mierda",
  "cabron", "cabrón", "chinga", "chingar", "verga",
  "pene", "vagina", "culo", "joto", "marica", "maricón",
  "follar", "joder", "coño", "polla", "perra",
  "tumama", "tu mama", "tu madre", "tumadre",
  // claramente broma
  "fulano", "mengano", "perengano", "zutano",
  "anonimo", "anónimo", "anonymous",
  "asdf", "qwerty", "test", "prueba", "ejemplo", "lorem ipsum",
];

function validarNombre(nombre: string): string | null {
  const limpio = nombre.trim();
  if (!limpio) return "El nombre es obligatorio.";
  if (limpio.length < 5) return "Escribe tu nombre completo (mínimo 5 caracteres).";
  if (!limpio.includes(" ")) return "Escribe tu nombre y al menos un apellido.";
  if (/\d/.test(limpio)) return "El nombre no debe contener números.";
  if (/[^\p{L}\s'-]/u.test(limpio)) return "Solo letras, espacios, apóstrofos y guiones.";

  const lower = ` ${limpio.toLowerCase()} `;
  if (PALABRAS_BLOQUEADAS.some((p) => lower.includes(` ${p} `) || lower.includes(p))) {
    return "Por favor ingresa tu nombre real para poder atenderte.";
  }
  return null;
}

function validarEmail(email: string): string | null {
  const limpio = email.trim();
  if (!limpio) return "El correo es obligatorio.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpio)) return "Ingresa un correo válido.";
  if (PALABRAS_BLOQUEADAS.some((p) => limpio.toLowerCase().includes(p))) {
    return "Por favor usa un correo real.";
  }
  return null;
}

export default function AgendarCita() {
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState("");
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [errorNombre, setErrorNombre] = useState<string | null>(null);
  const [errorEmail, setErrorEmail] = useState<string | null>(null);

  const manejarReserva = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje("");

    const eNombre = validarNombre(nombre);
    const eEmail = validarEmail(email);
    setErrorNombre(eNombre);
    setErrorEmail(eEmail);

    if (eNombre || eEmail) return;
    if (!fecha) {
      setMensaje("Selecciona una fecha.");
      return;
    }
    if (!hora) {
      setMensaje("Selecciona un horario.");
      return;
    }

    setEnviando(true);
    setMensaje("Procesando reserva...");

    const { error } = await supabase.from("citas").insert([
      {
        nombre_paciente: nombre.trim(),
        email_paciente: email.trim(),
        fecha,
        hora,
        tipo: "Presencial",
      },
    ]);

    setEnviando(false);

    if (error) {
      console.error("[agendar] Error guardando cita:", error);
      // Caso típico: violación de constraint UNIQUE (fecha, hora) si la nutrióloga lo configuró así
      if (error.code === "23505" || /duplicate|unique/i.test(error.message)) {
        setMensaje("Ese horario ya está ocupado. Elige otro.");
      } else {
        setMensaje(`No se pudo agendar: ${error.message}`);
      }
    } else {
      setMensaje("¡Cita agendada con éxito! Te esperamos.");
      setNombre("");
      setEmail("");
      setFecha("");
      setHora("");
    }
  };

  const exitoso = mensaje.startsWith("¡Cita");
  const procesando = mensaje === "Procesando reserva...";

  return (
    <main className="min-h-screen bg-[#F8FAFC] p-4 md:p-8">
      <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100">
        <div className="p-8 bg-[#10B981] text-white">
          <Link href="/" className="text-sm bg-white/20 px-3 py-1 rounded-full hover:bg-white/30 transition-colors">
            ← Volver al inicio
          </Link>
          <h1 className="text-3xl font-bold mt-4">Agendar Cita Presencial</h1>
          <p className="text-[#D1FAE5] mt-2">Selecciona el mejor momento para tu consulta.</p>
        </div>

        <form onSubmit={manejarReserva} className="p-8 space-y-6" noValidate>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <label className="text-sm font-bold text-gray-700">Nombre Completo</label>
              <input
                type="text"
                value={nombre}
                onChange={(e) => {
                  setNombre(e.target.value);
                  if (errorNombre) setErrorNombre(validarNombre(e.target.value));
                }}
                onBlur={() => setErrorNombre(validarNombre(nombre))}
                className={`w-full p-3 bg-gray-50 border rounded-xl outline-none text-black transition-colors ${
                  errorNombre
                    ? "border-red-400 bg-red-50 focus:ring-2 focus:ring-red-300"
                    : "border-gray-200 focus:ring-2 focus:ring-[#10B981]"
                }`}
                placeholder="Ej. Juan Pérez"
                aria-invalid={!!errorNombre}
                aria-describedby={errorNombre ? "err-nombre" : undefined}
              />
              {errorNombre && (
                <p id="err-nombre" className="text-xs text-red-600 font-medium flex items-center gap-1 mt-1">
                  <span aria-hidden>⚠</span> {errorNombre}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <label className="text-sm font-bold text-gray-700">Correo Electrónico</label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorEmail) setErrorEmail(validarEmail(e.target.value));
                }}
                onBlur={() => setErrorEmail(validarEmail(email))}
                className={`w-full p-3 bg-gray-50 border rounded-xl outline-none text-black transition-colors ${
                  errorEmail
                    ? "border-red-400 bg-red-50 focus:ring-2 focus:ring-red-300"
                    : "border-gray-200 focus:ring-2 focus:ring-[#10B981]"
                }`}
                placeholder="tu@email.com"
                aria-invalid={!!errorEmail}
                aria-describedby={errorEmail ? "err-email" : undefined}
              />
              {errorEmail && (
                <p id="err-email" className="text-xs text-red-600 font-medium flex items-center gap-1 mt-1">
                  <span aria-hidden>⚠</span> {errorEmail}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">Selecciona el Día</label>
            <input
              type="date"
              required
              value={fecha}
              min={new Date().toISOString().split("T")[0]}
              onChange={(e) => setFecha(e.target.value)}
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#10B981] outline-none text-black"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">Horarios Disponibles</label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {["09:00", "10:00", "11:00", "12:00", "16:00", "17:00", "18:00", "19:00"].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHora(h)}
                  className={`p-2 rounded-lg text-sm font-medium transition-all border ${
                    hora === h
                      ? "bg-[#10B981] text-white border-[#10B981]"
                      : "bg-white text-gray-600 border-gray-200 hover:border-[#10B981]"
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 bg-yellow-50 rounded-xl border border-yellow-100">
            <p className="text-xs text-yellow-700 leading-relaxed">
              <strong>Nota:</strong> La consulta presencial tiene un costo base. Al agendar, se bloquea el espacio en el consultorio. Si necesitas cancelar, por favor hazlo con 24h de anticipación.
            </p>
          </div>

          <button
            type="submit"
            disabled={enviando}
            className="w-full py-4 bg-[#10B981] hover:bg-[#059669] disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold rounded-2xl shadow-lg transition-transform active:scale-95"
          >
            {enviando ? "Agendando..." : "Confirmar Cita"}
          </button>

          {mensaje && (
            <p
              className={`text-center font-bold ${
                exitoso ? "text-[#059669]" : procesando ? "text-[#1E293B] animate-pulse" : "text-red-600"
              }`}
            >
              {mensaje}
            </p>
          )}
        </form>
      </div>
    </main>
  );
}
