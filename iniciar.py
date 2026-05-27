"""
Inicializa el entorno de desarrollo de nutri-app:
  1. Verifica que node_modules exista (si no, corre npm install).
  2. Avisa si falta .env.local.
  3. Lanza `npm run dev`.
  4. Cuando Next.js imprime "Ready", abre el navegador en el puerto correcto.
  5. Al hacer Ctrl+C, mata el proceso de Node de forma limpia.

Uso: doble-click en iniciar.bat, o `python iniciar.py` desde la terminal.
"""

import os
import re
import subprocess
import sys
import webbrowser
from pathlib import Path

# Forzar UTF-8 en stdout — Next.js imprime caracteres unicode (▲, ⚠) que rompen cp1252 en Windows.
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

PROYECTO = Path(__file__).parent.resolve()


def cerrar_proceso(proceso: subprocess.Popen) -> None:
    """En Windows hay que matar el árbol completo (cmd.exe -> npm -> node)."""
    if proceso.poll() is not None:
        return
    try:
        if sys.platform == "win32":
            subprocess.run(
                ["taskkill", "/F", "/T", "/PID", str(proceso.pid)],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=False,
            )
        else:
            proceso.terminate()
            try:
                proceso.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proceso.kill()
    except Exception as e:
        print(f"[WARN] No se pudo cerrar el proceso limpiamente: {e}")


def main() -> int:
    os.chdir(PROYECTO)

    if not (PROYECTO / "package.json").exists():
        print("[ERROR] No se encontró package.json. ¿Estás corriendo esto desde la raíz del proyecto?")
        return 1

    if not (PROYECTO / "node_modules").exists():
        print("[INFO] node_modules no existe. Instalando dependencias (puede tardar 1-3 min)...")
        resultado = subprocess.run("npm install", shell=True)
        if resultado.returncode != 0:
            print("[ERROR] npm install falló. Revisa que Node.js esté instalado.")
            return 1

    if not (PROYECTO / ".env.local").exists():
        print("[WARN] No se encontró .env.local. El chatbot y Supabase no funcionarán hasta que lo crees.")

    print("[INFO] Iniciando servidor de desarrollo de Next.js...\n")

    proceso = subprocess.Popen(
        "npm run dev",
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        encoding="utf-8",
        errors="replace",
        shell=True,
        bufsize=1,
    )

    url: str | None = None
    abierto = False

    try:
        assert proceso.stdout is not None
        for linea in proceso.stdout:
            print(linea, end="")

            if url is None:
                m = re.search(r"http://localhost:(\d+)", linea)
                if m:
                    url = f"http://localhost:{m.group(1)}"

            if not abierto and url and "Ready" in linea:
                print(f"\n[INFO] Servidor listo. Abriendo {url} en tu navegador...\n")
                webbrowser.open(url)
                abierto = True

        return proceso.wait()

    except KeyboardInterrupt:
        print("\n[INFO] Ctrl+C detectado. Deteniendo el servidor...")
        return 0
    finally:
        cerrar_proceso(proceso)
        print("[INFO] Servidor detenido.")


if __name__ == "__main__":
    sys.exit(main())
