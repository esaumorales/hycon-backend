/**
 * A que base se va a escribir, sin la clave. Los guiones de despliegue lo
 * imprimen antes de tocar nada: se corren con DATABASE_URL apuntando a Railway
 * y confundirla con la local es el error facil de cometer.
 */
export const describirDestino = (url: string | undefined): string => {
  if (!url) return 'sin DATABASE_URL';

  try {
    const { hostname, port, pathname } = new URL(url);
    const base = pathname.replace(/^\//, '') || 'sin nombre';
    const lugar = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(hostname) ? ' (local)' : '';
    return `${hostname}${port ? `:${port}` : ''}/${base}${lugar}`;
  } catch {
    return 'DATABASE_URL ilegible';
  }
};

export const destinoActual = (): string => describirDestino(process.env.DATABASE_URL);
