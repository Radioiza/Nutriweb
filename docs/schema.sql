-- Esquema completo de NutriApp para Supabase.
-- Cópialo y pégalo en el SQL Editor de Supabase (Dashboard > SQL > New query).
-- Es idempotente: puedes correrlo varias veces sin romper nada.

-- ============================================================================
-- TABLA: pacientes
-- ============================================================================
CREATE TABLE IF NOT EXISTS pacientes (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre           text NOT NULL,
  email            text NOT NULL,
  telefono         text,
  edad             integer,
  genero           text,
  tipo_consulta    text,
  peso_inicial_kg  numeric,
  estatura_cm      numeric,
  cintura_cm       numeric,
  cadera_cm        numeric,
  brazo_cm         numeric,
  muslo_cm         numeric,
  cuello_cm        numeric,
  estado_consulta  text DEFAULT 'Por analizar',
  estado_pago      text DEFAULT 'Pendiente',
  complejidad      text DEFAULT 'Pendiente',
  precio_asignado  numeric DEFAULT 0,
  foto_url         text,
  fecha_registro   timestamptz DEFAULT now()
);

-- Columnas extra por si la tabla ya existía sin ellas
ALTER TABLE pacientes ADD COLUMN IF NOT EXISTS telefono       text;
ALTER TABLE pacientes ADD COLUMN IF NOT EXISTS tipo_consulta  text;
ALTER TABLE pacientes ADD COLUMN IF NOT EXISTS cintura_cm     numeric;
ALTER TABLE pacientes ADD COLUMN IF NOT EXISTS cadera_cm      numeric;
ALTER TABLE pacientes ADD COLUMN IF NOT EXISTS brazo_cm       numeric;
ALTER TABLE pacientes ADD COLUMN IF NOT EXISTS muslo_cm       numeric;
ALTER TABLE pacientes ADD COLUMN IF NOT EXISTS cuello_cm      numeric;

-- ============================================================================
-- TABLA: citas
-- ============================================================================
CREATE TABLE IF NOT EXISTS citas (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre_paciente text NOT NULL,
  email_paciente  text NOT NULL,
  fecha           date NOT NULL,
  hora            time NOT NULL,
  tipo            text DEFAULT 'Presencial',
  estado          text DEFAULT 'Pendiente',
  notas           text,
  created_at      timestamptz DEFAULT now()
);

ALTER TABLE citas ADD COLUMN IF NOT EXISTS estado text DEFAULT 'Pendiente';
UPDATE citas SET estado = 'Pendiente' WHERE estado IS NULL;

-- ============================================================================
-- ROW LEVEL SECURITY
-- Patrón: anon puede CREAR (registrarse / agendar), authenticated puede LEER y MODIFICAR.
-- ============================================================================
ALTER TABLE pacientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE citas     ENABLE ROW LEVEL SECURITY;

-- pacientes: INSERT abierto (lo usa el chatbot server-side con anon key)
DROP POLICY IF EXISTS "nutri_allow_any_insert_pacientes" ON pacientes;
CREATE POLICY "nutri_allow_any_insert_pacientes" ON pacientes
  FOR INSERT WITH CHECK (true);

-- pacientes: SELECT solo para la nutrióloga (autenticada)
DROP POLICY IF EXISTS "nutri_allow_auth_select_pacientes" ON pacientes;
CREATE POLICY "nutri_allow_auth_select_pacientes" ON pacientes
  FOR SELECT TO authenticated USING (true);

-- pacientes: UPDATE solo para la nutrióloga
DROP POLICY IF EXISTS "nutri_allow_auth_update_pacientes" ON pacientes;
CREATE POLICY "nutri_allow_auth_update_pacientes" ON pacientes
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- citas: INSERT abierto (formulario público de agendado)
DROP POLICY IF EXISTS "nutri_allow_any_insert_citas" ON citas;
CREATE POLICY "nutri_allow_any_insert_citas" ON citas
  FOR INSERT WITH CHECK (true);

-- citas: SELECT solo para la nutrióloga
DROP POLICY IF EXISTS "nutri_allow_auth_select_citas" ON citas;
CREATE POLICY "nutri_allow_auth_select_citas" ON citas
  FOR SELECT TO authenticated USING (true);

-- citas: UPDATE solo para la nutrióloga (botones Confirmar / Cancelar)
DROP POLICY IF EXISTS "nutri_allow_auth_update_citas" ON citas;
CREATE POLICY "nutri_allow_auth_update_citas" ON citas
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
