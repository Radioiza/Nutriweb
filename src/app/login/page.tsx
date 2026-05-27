"use client";

import { useState } from "react";
import { supabase } from ".././lib/supabase";
import { useRouter } from "next/navigation";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMensaje, setErrorMensaje] = useState("");
  const router = useRouter();

  const iniciarSesion = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMensaje(""); // Limpiamos errores previos

    // Le pedimos a Supabase que verifique la contraseña
    const { error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    });

    if (error) {
      setErrorMensaje("Correo o contraseña incorrectos.");
    } else {
      // Si todo sale bien, la mandamos directo al dashboard
      router.push("/dashboard");
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] p-4">
      <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-lg border-t-4 border-[#10B981]">
        <h1 className="text-3xl font-bold text-[#1E293B] mb-2 text-center">
          Acceso Nutrióloga
        </h1>
        <p className="text-[#14B8A6] text-center mb-6">
          Inicia sesión para ver a tus pacientes
        </p>

        <form onSubmit={iniciarSesion} className="flex flex-col gap-4">
          <input
            type="email"
            placeholder="Correo electrónico"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#10B981] text-black"
          />
          <input
            type="password"
            placeholder="Contraseña"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="p-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#10B981] text-black"
          />

          <button
            type="submit"
            className="mt-4 p-3 bg-[#10B981] hover:bg-[#059669] text-white font-bold rounded-lg transition-colors"
          >
            Entrar al Dashboard
          </button>
        </form>

        {errorMensaje && (
          <p className="mt-4 text-center font-medium text-red-500">
            {errorMensaje}
          </p>
        )}
      </div>
    </main>
  );
}