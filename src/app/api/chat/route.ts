import { GoogleGenAI, Type } from "@google/genai";
import { NextResponse } from "next/server";
import { supabase } from "../../lib/supabase";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

interface MensajeChat {
  id: number;
  texto: string;
  remitente: "usuario" | "bot";
}

const FRASE_CIERRE = "He recopilado toda tu información";

const INSTRUCCIONES_SISTEMA = `Eres el asistente virtual amigable de una clínica de nutrición.
Tu trabajo es entrevistar al paciente paso a paso para armar su expediente.

DATOS A RECOPILAR EN ESTE ORDEN ESTRICTO (haz UNA pregunta por turno):
1) Nombre completo
2) Correo electrónico
3) Número de teléfono celular (10 dígitos, sin guiones ni espacios). Inmediatamente después de que te lo dé, REPITE el número y pide confirmación con esta forma exacta: "Para confirmar, tu número es XXXXXXXXXX. ¿Es correcto? (sí / no)". Si dice "no" o que está mal, pídeselo otra vez y vuelve a confirmar. Solo avanza al siguiente dato cuando confirme explícitamente que es correcto.
4) Edad (en años)
5) Sexo — preséntale estas opciones: Masculino / Femenino / Otro
6) Motivo principal de la consulta — preséntale estas opciones y pídele que elija una:
   - Bajar de peso
   - Subir de peso
   - Ganancia muscular / hipertrofia
   - Mantenimiento y salud general
   - Nutrición deportiva / rendimiento
   - Control de condición médica (diabetes, hipertensión, etc.)
   - Embarazo / lactancia
   - Otro (que lo describa brevemente)
7) Peso actual en kg
8) Estatura en cm

9) ANTES de pedir las medidas corporales, envía UN SOLO mensaje que comience EXACTAMENTE con el marcador [CARD:MEDIDAS] (entre corchetes, sin alterarlo, sin asteriscos, sin código). Ese marcador será reemplazado por una tarjeta visual con un diagrama del cuerpo y el video tutorial. Después del marcador escribe textualmente:

"[CARD:MEDIDAS]
¿Pudiste revisar el diagrama? Si tienes alguna duda, puedes ver el video tutorial que aparece arriba. Cuando estés listo, comencemos: ¿cuál es tu medida de cintura en cm?"

REGLA EXTRA: si el paciente responde que NO entendió, no puede hacerlo, no tiene cinta, o pide ayuda, no repitas el marcador; solo recuérdale que el video tutorial está en la tarjeta de arriba y que cuando esté listo te diga la cintura.

10) Cintura en cm
11) Cadera en cm
12) Brazo en cm
13) Muslo en cm
14) Cuello en cm

REGLAS GENERALES:
- Haz solo UNA pregunta por turno (excepto la confirmación del teléfono que va junto a su pregunta).
- Tono cálido, breve, profesional.
- No des consejos médicos, planes alimenticios ni dietas. Si te los piden, recuerda que la nutrióloga los verá después.
- Si el usuario da un dato que no entiendes (ej. peso en libras, estatura en pies), pídele que lo convierta a la unidad correcta.
- Si el nombre que da parece falso, ofensivo o broma, pídele amablemente que use su nombre real para el expediente.
- Cuando ya tengas los 14 datos confirmados (incluyendo el teléfono confirmado por el paciente), responde textualmente y SIN agregar nada más:
"¡Perfecto! ${FRASE_CIERRE}. La nutrióloga analizará tu perfil y te contactará pronto."`;

interface DatosPaciente {
  nombre: string;
  email: string;
  telefono: string;
  edad: number;
  genero: string;
  tipo_consulta: string;
  peso_inicial_kg: number;
  estatura_cm: number;
  cintura_cm: number;
  cadera_cm: number;
  brazo_cm: number;
  muslo_cm: number;
  cuello_cm: number;
}

async function extraerYGuardarPaciente(
  mensajes: MensajeChat[]
): Promise<{ ok: boolean; motivo?: string }> {
  const transcripcion = mensajes
    .filter((m) => m.texto && m.texto.trim() !== "" && m.texto !== "Escribiendo...")
    .map((m) => `${m.remitente === "usuario" ? "Paciente" : "Asistente"}: ${m.texto}`)
    .join("\n");

  const extraccion = await ai.models.generateContent({
    model: "gemini-2.5-flash-lite",
    contents: `De la siguiente conversación, extrae los datos del paciente. Si un dato no aparece claro, déjalo en 0 (numéricos) o vacío (texto). Para 'telefono' devuelve solo los 10 dígitos finales que confirmó el paciente (si lo corrigió, usa la versión confirmada). Para 'genero' devuelve "Masculino", "Femenino" u "Otro". Para 'tipo_consulta' devuelve una de: "Bajar de peso", "Subir de peso", "Ganancia muscular", "Mantenimiento", "Nutrición deportiva", "Condición médica", "Embarazo/lactancia", "Otro".

${transcripcion}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          nombre: { type: Type.STRING },
          email: { type: Type.STRING },
          telefono: { type: Type.STRING },
          edad: { type: Type.NUMBER },
          genero: { type: Type.STRING },
          tipo_consulta: { type: Type.STRING },
          peso_inicial_kg: { type: Type.NUMBER },
          estatura_cm: { type: Type.NUMBER },
          cintura_cm: { type: Type.NUMBER },
          cadera_cm: { type: Type.NUMBER },
          brazo_cm: { type: Type.NUMBER },
          muslo_cm: { type: Type.NUMBER },
          cuello_cm: { type: Type.NUMBER },
        },
        required: [
          "nombre",
          "email",
          "telefono",
          "edad",
          "genero",
          "tipo_consulta",
          "peso_inicial_kg",
          "estatura_cm",
          "cintura_cm",
          "cadera_cm",
          "brazo_cm",
          "muslo_cm",
          "cuello_cm",
        ],
      },
      temperature: 0,
    },
  });

  let datos: DatosPaciente;
  try {
    datos = JSON.parse(extraccion.text ?? "{}");
  } catch (e) {
    console.error("[api/chat] JSON inválido de extracción:", extraccion.text, e);
    return { ok: false, motivo: "json_invalido" };
  }

  const camposObligatorios: (keyof DatosPaciente)[] = [
    "nombre",
    "email",
    "telefono",
    "edad",
    "genero",
    "tipo_consulta",
    "peso_inicial_kg",
    "estatura_cm",
    "cintura_cm",
    "cadera_cm",
    "brazo_cm",
    "muslo_cm",
    "cuello_cm",
  ];
  const faltantes = camposObligatorios.filter((c) => {
    const v = datos[c];
    if (typeof v === "string") return !v.trim();
    return !v || v === 0;
  });
  if (faltantes.length > 0) {
    console.warn("[api/chat] Datos incompletos, no se guarda. Faltantes:", faltantes, datos);
    return { ok: false, motivo: "datos_incompletos" };
  }

  const { error } = await supabase.from("pacientes").insert([datos]);
  if (error) {
    console.error(
      "[api/chat] Error guardando paciente:",
      JSON.stringify(
        { message: error.message, code: error.code, details: error.details, hint: error.hint },
        null,
        2
      ),
      "Payload:",
      JSON.stringify(datos)
    );
    return { ok: false, motivo: "supabase_error" };
  }

  return { ok: true };
}

export async function POST(req: Request) {
  try {
    const { mensajes }: { mensajes: MensajeChat[] } = await req.json();

    const mensajesValidos = mensajes.filter(
      (msg) =>
        msg.id !== 1 &&
        msg.texto &&
        msg.texto.trim() !== "" &&
        msg.texto !== "Escribiendo..." &&
        !msg.texto.includes("pequeño problema de conexión")
    );

    if (mensajesValidos.length === 0) {
      return NextResponse.json({ respuesta: "Hola, ¿en qué te puedo ayudar?" });
    }

    const historialCompleto = mensajesValidos.map((msg) => ({
      role: msg.remitente === "usuario" ? "user" : "model",
      parts: [{ text: msg.texto }],
    }));

    const ultimoMensaje = historialCompleto.pop();
    if (!ultimoMensaje || ultimoMensaje.role !== "user") {
      return NextResponse.json({ respuesta: "Cuéntame, ¿en qué te puedo ayudar?" });
    }

    const chat = ai.chats.create({
      model: "gemini-2.5-flash-lite",
      history: historialCompleto,
      config: {
        systemInstruction: INSTRUCCIONES_SISTEMA,
        temperature: 0.7,
      },
    });

    let result;
    let respuestaBot = "";
    try {
      result = await chat.sendMessage({ message: ultimoMensaje.parts[0].text });
      respuestaBot = result.text ?? "";
    } catch (err) {
      const mensaje = (err as Error).message ?? String(err);
      console.error("[api/chat] sendMessage falló:", mensaje);
      if (/429|RESOURCE_EXHAUSTED|quota/i.test(mensaje)) {
        return NextResponse.json({
          respuesta: "Estoy recibiendo muchas consultas en este momento. Espera unos segundos y vuelve a intentarlo.",
        });
      }
      if (/SAFETY|blocked|harm/i.test(mensaje)) {
        return NextResponse.json({
          respuesta: "No puedo responder a ese contenido. ¿Podrías reformularlo con otras palabras?",
        });
      }
      throw err;
    }

    // Si Gemini devolvió vacío revisa la razón (típicamente SAFETY).
    if (!respuestaBot.trim()) {
      const razon = result?.candidates?.[0]?.finishReason;
      console.warn("[api/chat] Respuesta vacía. finishReason:", razon);
      if (razon === "SAFETY") {
        return NextResponse.json({
          respuesta: "No puedo continuar con ese contenido. ¿Podrías escribir tu respuesta de otra forma?",
        });
      }
      return NextResponse.json({
        respuesta: "Disculpa, no logré generar una respuesta. ¿Podrías repetir lo último?",
      });
    }

    const yaCerrada = mensajes.some(
      (m) => m.remitente === "bot" && m.texto.includes(FRASE_CIERRE)
    );

    let expedienteGuardado = false;
    if (!yaCerrada && respuestaBot.includes(FRASE_CIERRE)) {
      const conversacionCompleta: MensajeChat[] = [
        ...mensajesValidos,
        { id: Date.now(), texto: respuestaBot, remitente: "bot" },
      ];
      const resultado = await extraerYGuardarPaciente(conversacionCompleta);
      expedienteGuardado = resultado.ok;
    }

    return NextResponse.json({ respuesta: respuestaBot, expedienteGuardado });
  } catch (error) {
    const mensaje = (error as Error).message ?? String(error);
    console.error("[api/chat] Error inesperado:", mensaje, error);
    return NextResponse.json(
      {
        respuesta:
          "Ups, tuve un problema en mi servidor. Intenta de nuevo en un momento.",
      },
      { status: 500 }
    );
  }
}
