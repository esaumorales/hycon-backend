import { describe, expect, it } from 'vitest';

/**
 * Se reimplementa la regla aqui porque env.ts se evalua al importarse y fijaria
 * las variables del momento. Lo que se prueba es la decision, no el modulo.
 */
const resolverSitio = (configurada: string | undefined, origenes: string | undefined): string => {
  if (configurada) return configurada.replace(/\/+$/, '');
  const lista = (origenes || '')
    .split(',')
    .map((origen) => origen.trim())
    .filter(Boolean);
  const publico = lista.find((origen) => !/localhost|127\.0\.0\.1/.test(origen));
  return (publico || lista[0] || 'http://localhost:5173').replace(/\/+$/, '');
};

describe('direccion de la tienda para los correos', () => {
  it('manda lo que se configure', () => {
    expect(resolverSitio('https://hycon.lat/', 'http://localhost:5173')).toBe('https://hycon.lat');
  });

  it('sin configurar, salta los origenes locales', () => {
    // Un enlace a localhost en el correo de un cliente no le sirve de nada
    expect(resolverSitio(undefined, 'http://localhost:5173,http://127.0.0.1:4173,https://hycon.lat')).toBe(
      'https://hycon.lat'
    );
  });

  it('si todos son locales usa el primero, que es desarrollo', () => {
    expect(resolverSitio(undefined, 'http://localhost:5173,http://localhost:4173')).toBe(
      'http://localhost:5173'
    );
  });

  it('sin nada cae al desarrollo de siempre', () => {
    expect(resolverSitio(undefined, undefined)).toBe('http://localhost:5173');
  });
});
