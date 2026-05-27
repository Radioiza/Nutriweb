"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";



const NUTRIOLOGA = {
  nombre: "Analilia Escalona Zuñiga",
  titulo: "Licenciada en Nutrición",
  foto: "/nutriologa.svg",
};

/* Link del video tutorial que se muestra dentro de la tarjeta de medidas.
   Puedes reemplazarlo por un video específico que tu hermana recomiende. */
const VIDEO_TUTORIAL_MEDIDAS =
  "https://www.youtube.com/results?search_query=como+tomar+medidas+corporales+nutricion";

const MARCADOR_MEDIDAS = "[CARD:MEDIDAS]";

const PUNTOS_MEDIDA = [
  { num: 1, nombre: "Cuello", desc: "Debajo de la manzana de Adán (hombres) o en la parte más angosta (mujeres). Sin apretar." },
  { num: 2, nombre: "Brazo", desc: "A la mitad entre hombro y codo, brazo relajado colgando." },
  { num: 3, nombre: "Cintura", desc: "A la altura del ombligo. NO metas la panza. Cinta horizontal." },
  { num: 4, nombre: "Cadera", desc: "En la parte más ancha de los glúteos. De pie, pies juntos." },
  { num: 5, nombre: "Muslo", desc: "En la parte más ancha del muslo, justo debajo del glúteo." },
];

// Definimos el molde para los mensajes
interface Mensaje {
  id: number;
  texto: string;
  remitente: "bot" | "usuario";
}

export default function Home() {
  const [chatAbierto, setChatAbierto] = useState(false);
  const [inputUsuario, setInputUsuario] = useState("");
  const [expedienteGuardado, setExpedienteGuardado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState(false);

  const [mensajes, setMensajes] = useState<Mensaje[]>([
    {
      id: 1,
      texto: "¡Hola! Soy el asistente virtual clínico. Te haré unas breves preguntas para armar tu expediente antes de pasarte con la nutrióloga. ¿Cuál es tu nombre completo?",
      remitente: "bot"
    }
  ]);

  const finalDelChatRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (finalDelChatRef.current) {
      finalDelChatRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [mensajes, chatAbierto, cargando]);

  // Auto-focus en el input: al abrir el chat y después de que el bot responde.
  useEffect(() => {
    if (chatAbierto && !cargando && !expedienteGuardado) {
      inputRef.current?.focus();
    }
  }, [chatAbierto, cargando, expedienteGuardado]);

  const enviarMensaje = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputUsuario.trim() || cargando) return;

    const nuevoMensajeUsuario: Mensaje = {
      id: Date.now(),
      texto: inputUsuario,
      remitente: "usuario",
    };

    const nuevoHistorial = [...mensajes, nuevoMensajeUsuario];
    setMensajes(nuevoHistorial);
    setInputUsuario("");
    await llamarAlBot(nuevoHistorial);
  };

  const llamarAlBot = async (historial: Mensaje[]) => {
    setErrorEnvio(false);
    setCargando(true);
    try {
      const respuesta = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mensajes: historial }),
      });

      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);

      const datos = await respuesta.json();

      setMensajes((prev) => [
        ...prev,
        { id: Date.now() + 1, texto: datos.respuesta, remitente: "bot" },
      ]);

      if (datos.expedienteGuardado) {
        setExpedienteGuardado(true);
      }
    } catch (error) {
      console.error(error);
      setErrorEnvio(true);
    } finally {
      setCargando(false);
    }
  };

  const reintentar = async () => {
    if (mensajes.length === 0) return;
    const ultimo = mensajes[mensajes.length - 1];
    if (ultimo.remitente !== "usuario") return;
    await llamarAlBot(mensajes);
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] text-[#1E293B] font-sans selection:bg-[#10B981] selection:text-white">
      {/* HEADER / NAVBAR */}
      <header className="w-full p-6 flex justify-between items-center bg-white shadow-sm sticky top-0 z-50">
        <div className="font-bold text-2xl tracking-tighter text-[#10B981]">
          Nutri<span className="text-[#1E293B]">App</span>
        </div>
        <nav className="flex gap-4 items-center">
          <Link href="/login" className="text-sm font-medium bg-gray-100 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors">
            Acceso Médico
          </Link>
        </nav>
      </header>

      {/* HERO SECTION */}
      <section className="max-w-6xl mx-auto px-6 py-16 md:py-24 flex flex-col md:flex-row items-center gap-12">
        <div className="flex-1 space-y-6 text-center md:text-left">
          <div className="inline-block bg-[#D1FAE5] text-[#059669] px-4 py-1.5 rounded-full text-sm font-semibold tracking-wide">
            Nutrición Clínica y Deportiva
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold leading-tight text-[#1E293B]">
            Transforma tu salud con un plan <span className="text-[#10B981]">diseñado para ti.</span>
          </h1>
          <p className="text-lg text-gray-600 md:pr-10 leading-relaxed">
            Hola, soy {NUTRIOLOGA.nombre}, {NUTRIOLOGA.titulo}. Te ayudo a alcanzar tus objetivos físicos y de salud sin dietas restrictivas extremas.
          </p>
          <div className="pt-4 flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
            <button 
              onClick={() => setChatAbierto(true)}
              className="bg-[#10B981] hover:bg-[#059669] text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg shadow-[#10B981]/30 transition-all hover:-translate-y-1"
            >
              Iniciar Pre-consulta Gratis
            </button>
            <Link
              href="/agendar"
              className="bg-white border-2 border-gray-200 hover:border-[#10B981] hover:text-[#10B981] text-gray-700 px-8 py-4 rounded-xl font-bold text-lg transition-all text-center"
            >
              Agendar Presencial
            </Link>
          </div>
        </div>

        <div className="flex-1 relative w-full max-w-md mx-auto">
          <div className="absolute inset-0 bg-linear-to-tr from-[#10B981] to-[#34D399] rounded-full blur-3xl opacity-20 transform -translate-y-10"></div>
          <div className="relative aspect-4/5 bg-gray-200 rounded-3xl overflow-hidden shadow-2xl border-8 border-white">
            <Image
              src={NUTRIOLOGA.foto}
              alt={`Foto de ${NUTRIOLOGA.nombre}`}
              fill
              className="object-cover"
              priority
              sizes="(max-width: 768px) 100vw, 448px"
            />
          </div>
        </div>
      </section>

      {/* MODAL DEL CHATBOT */}
      {chatAbierto && (
        <div className="fixed inset-0 bg-black/50 z-100 flex justify-end">
          {/* Contenedor principal del chat */}
          <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
            
            {/* Cabecera del chat */}
            <div className="p-4 bg-[#10B981] text-white flex justify-between items-center shadow-md z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-2xl shadow-sm">
                  🤖
                </div>
                <div>
                  <h3 className="font-bold leading-tight">Asistente de Nutrición</h3>
                  <span className="text-xs text-[#D1FAE5] font-medium flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-green-300 animate-pulse"></span> En línea
                  </span>
                </div>
              </div>
              <button onClick={() => setChatAbierto(false)} className="hover:bg-black/10 p-2 rounded-full transition-colors text-xl font-bold">
                ✕
              </button>
            </div>

            {/* Área de mensajes (scrollable) */}
            <div className="flex-1 p-4 overflow-y-auto bg-gray-50 flex flex-col gap-4">
              {mensajes.map((msg) => {
                if (msg.remitente === "bot" && msg.texto.includes(MARCADOR_MEDIDAS)) {
                  const restoDelTexto = msg.texto.split(MARCADOR_MEDIDAS)[1]?.trim() ?? "";
                  return (
                    <div key={msg.id} className="flex flex-col gap-3">
                      <TarjetaMedidas />
                      {restoDelTexto && (
                        <div className="flex justify-start">
                          <div className="max-w-[80%] p-3 rounded-2xl text-sm bg-white text-gray-700 border border-gray-100 shadow-sm rounded-tl-none whitespace-pre-line">
                            {restoDelTexto}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }
                return (
                  <div
                    key={msg.id}
                    className={`flex ${msg.remitente === "usuario" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[80%] p-3 rounded-2xl text-sm whitespace-pre-line ${
                        msg.remitente === "usuario"
                          ? "bg-[#10B981] text-white rounded-tr-none shadow-md"
                          : "bg-white text-gray-700 border border-gray-100 shadow-sm rounded-tl-none"
                      }`}
                    >
                      {msg.texto}
                    </div>
                  </div>
                );
              })}
              {cargando && (
                <div className="flex justify-start" aria-live="polite" aria-label="El asistente está escribiendo">
                  <div className="bg-white text-gray-700 border border-gray-100 shadow-sm rounded-2xl rounded-tl-none p-3 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce [animation-delay:-0.3s]"></span>
                    <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce [animation-delay:-0.15s]"></span>
                    <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce"></span>
                  </div>
                </div>
              )}
              {errorEnvio && (
                <div className="flex justify-center">
                  <div className="bg-red-50 text-red-700 text-xs font-medium px-4 py-2 rounded-full border border-red-200 flex items-center gap-3">
                    <span>No se pudo enviar el mensaje.</span>
                    <button
                      type="button"
                      onClick={reintentar}
                      disabled={cargando}
                      className="underline font-semibold hover:text-red-900 disabled:opacity-50"
                    >
                      Reintentar
                    </button>
                    <button
                      type="button"
                      onClick={() => setErrorEnvio(false)}
                      className="text-red-500 hover:text-red-900"
                      aria-label="Cerrar"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}
              {expedienteGuardado && (
                <div className="flex justify-center">
                  <div className="bg-[#D1FAE5] text-[#059669] text-xs font-semibold px-4 py-2 rounded-full border border-[#10B981]/30 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#10B981]"></span>
                    Expediente enviado a la nutrióloga
                  </div>
                </div>
              )}
              <div ref={finalDelChatRef} />
            </div>

            {expedienteGuardado ? (
              <div className="p-4 bg-white border-t border-gray-100 text-center text-sm text-gray-500">
                La conversación ha finalizado. La nutrióloga te contactará pronto.
              </div>
            ) : (
              <form onSubmit={enviarMensaje} className="p-4 bg-white border-t border-gray-100 flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputUsuario}
                  onChange={(e) => setInputUsuario(e.target.value)}
                  placeholder={cargando ? "Esperando respuesta..." : "Escribe tu mensaje aquí..."}
                  disabled={cargando}
                  autoFocus
                  className="flex-1 p-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:bg-white text-black transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                />
                <button
                  type="submit"
                  disabled={!inputUsuario.trim() || cargando}
                  className="bg-[#10B981] hover:bg-[#059669] disabled:bg-gray-300 disabled:cursor-not-allowed text-white p-3 rounded-xl transition-colors font-bold flex items-center justify-center min-w-[80px]"
                >
                  {cargando ? (
                    <span className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-bounce [animation-delay:-0.3s]"></span>
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-bounce [animation-delay:-0.15s]"></span>
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-bounce"></span>
                    </span>
                  ) : (
                    "Enviar"
                  )}
                </button>
              </form>
            )}

          </div>
        </div>
      )}
    </main>
  );
}

function TarjetaMedidas() {
  return (
    <div className="bg-white border border-[#10B981]/30 rounded-2xl shadow-md overflow-hidden">
      <div className="bg-[#D1FAE5] px-4 py-3 border-b border-[#10B981]/20">
        <h4 className="font-bold text-[#065F46] text-sm">📏 Cómo tomar tus 5 medidas</h4>
        <p className="text-xs text-[#059669] mt-0.5">
          De pie, relajado, con ropa ligera. Cinta pegada a la piel pero sin apretar.
        </p>
      </div>

      <div className="p-4 flex flex-col sm:flex-row gap-4 items-center">
        <Image
          src="/medidas-corporales.svg"
          alt="Diagrama corporal con las 5 medidas señaladas"
          width={140}
          height={210}
          className="shrink-0"
        />
        <ol className="flex-1 space-y-2 text-xs text-gray-700">
          {PUNTOS_MEDIDA.map((p) => (
            <li key={p.num} className="flex gap-2">
              <span className="shrink-0 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                {p.num}
              </span>
              <div>
                <span className="font-semibold text-[#1E293B]">{p.nombre}:</span>{" "}
                <span>{p.desc}</span>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <a
        href={VIDEO_TUTORIAL_MEDIDAS}
        target="_blank"
        rel="noopener noreferrer"
        className="block bg-gray-50 hover:bg-[#D1FAE5] border-t border-gray-100 px-4 py-3 text-sm font-semibold text-[#059669] text-center transition-colors"
      >
        🎥 Ver video tutorial completo
      </a>
    </div>
  );
}