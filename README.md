# NutriApp

Landing page + chatbot de pre-consulta para una clínica de nutrición. Proyecto personal de portafolio.

El paciente entra a la web pública, conversa con un asistente virtual que arma su expediente clínico paso a paso (datos personales + antropometría + medidas corporales con instrucciones ilustradas), y al terminar el expediente queda guardado en la base de datos para que la nutrióloga lo revise desde un dashboard privado. También puede agendar cita presencial directamente.

## Stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript**
- **Tailwind CSS v4**
- **Supabase** — Postgres + Auth + RLS para multi-rol (paciente anónimo / nutrióloga autenticada)
- **Google Gemini API** (`gemini-2.5-flash-lite`) — chatbot conversacional + extracción estructurada con JSON Schema

## Características

- **Chatbot guiado de 14 pasos** que recopila nombre, contacto (con confirmación de teléfono), datos demográficos, motivo de consulta, antropometría y 5 medidas corporales.
- **Tarjeta visual interactiva** con diagrama corporal SVG señalando dónde tomar cada medida, más link a video tutorial.
- **Extracción estructurada** post-conversación: el bot termina, una segunda llamada al modelo extrae los datos en JSON validado y los persiste en Supabase.
- **Validación cliente** del formulario de agendado: nombre realista (sin números, sin lista negra de palabras), email válido, fecha futura.
- **Dashboard privado** con pestañas Pacientes / Citas, IMC calculado en vivo, panel lateral con detalle completo del paciente, y acciones de Confirmar / Cancelar cita.
- **Auto-focus**, indicador animado de "escribiendo...", botón de Reintentar con detección específica de errores (rate-limit, safety, red).
- **Lanzador en un solo click** vía `iniciar.bat` (Python + npm) que arranca el dev server y abre el navegador.

## Correr localmente

Requisitos: Node.js 20+, una cuenta gratis en Supabase y otra en Google AI Studio.

```bash
git clone https://github.com/<usuario>/nutri-app.git
cd nutri-app
npm install
```

Crea un archivo `.env.local` en la raíz con:

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=ey...
GEMINI_API_KEY=AIzaSy...
```

Crea las tablas y políticas RLS en Supabase corriendo el SQL de [`docs/schema.sql`](docs/schema.sql) en el SQL Editor.

Levanta el servidor:

```bash
npm run dev
```

O en Windows, doble-click en `iniciar.bat`.

## Estructura

```
src/app/
  page.tsx              # Landing + modal del chatbot
  agendar/page.tsx      # Formulario de cita presencial (público)
  dashboard/page.tsx    # Panel privado de la nutrióloga
  login/page.tsx        # Auth con Supabase
  api/chat/route.ts     # Backend del chatbot (Gemini + Supabase)
  lib/supabase.ts       # Cliente Supabase
public/
  nutriologa.svg        # Foto/placeholder de la nutrióloga
  medidas-corporales.svg# Diagrama del cuerpo con los 5 puntos de medida
iniciar.py / .bat       # Lanzador con auto-apertura del navegador
```
