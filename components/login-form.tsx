"use client";

import { FormEvent, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';

function getErrorMessage(code: string | null) {
  switch (code) {
    case 'invalid':
      return 'Credenciales inválidas.';
    case 'missing':
      return 'Debes ingresar tu RUT o usuario interno y la contraseña.';
    case 'config':
      return 'Falta configuración del sistema.';
    case 'inactive':
      return 'Tu acceso se encuentra desactivado.';
    default:
      return '';
  }
}

export function LoginForm() {
  const searchParams = useSearchParams();
  const initialError = useMemo(() => {
    if (searchParams.get('inactive')) return 'Tu acceso se encuentra desactivado.';
    return getErrorMessage(searchParams.get('error'));
  }, [searchParams]);

  const [errorMessage, setErrorMessage] = useState(initialError);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');

    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        body: formData,
        credentials: 'same-origin'
      });

      const data = await response.json().catch(() => ({ ok: false, error: 'invalid' }));

      if (!response.ok || !data?.ok) {
        setErrorMessage(getErrorMessage(data?.error ?? 'invalid'));
        setIsSubmitting(false);
        return;
      }

      window.location.assign(data.redirectTo ?? '/');
    } catch {
      setErrorMessage('No se pudo iniciar sesión. Intenta nuevamente.');
      setIsSubmitting(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="space-y-2">
        <label className="label" htmlFor="identifier">RUT o usuario interno</label>
        <input
          autoComplete="username"
          className="input"
          id="identifier"
          name="identifier"
          placeholder="Ejemplo: 12.345.678-5 o admin"
          required
        />
        <p className="muted text-xs">Si escribes tu RUT con puntos o guion, el sistema lo ajusta solo.</p>
      </div>

      <div className="space-y-2">
        <label className="label" htmlFor="password">Contraseña</label>
        <input
          autoComplete="current-password"
          className="input"
          id="password"
          name="password"
          placeholder="••••••••"
          type="password"
          required
        />
      </div>

      {errorMessage ? <p className="text-sm text-rose-300">{errorMessage}</p> : null}

      <button className="btn btn-primary w-full" disabled={isSubmitting} type="submit">
        {isSubmitting ? 'Ingresando...' : 'Ingresar'}
      </button>
    </form>
  );
}
