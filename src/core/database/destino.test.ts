import { describe, expect, it } from 'vitest';
import { describirDestino } from './destino';

describe('destino de la base', () => {
  it('muestra host, puerto y nombre sin la clave', () => {
    const texto = describirDestino('postgresql://usuario:secreta@maglev.proxy.rlwy.net:21345/railway');

    expect(texto).toBe('maglev.proxy.rlwy.net:21345/railway');
    expect(texto).not.toContain('secreta');
    expect(texto).not.toContain('usuario');
  });

  it('avisa cuando es la base local, que es la confusión que se quiere evitar', () => {
    expect(describirDestino('postgresql://hycon:hycon@localhost:5432/hycon')).toBe(
      'localhost:5432/hycon (local)'
    );
  });

  it('no estalla si falta la variable o viene mal escrita', () => {
    expect(describirDestino(undefined)).toBe('sin DATABASE_URL');
    expect(describirDestino('esto-no-es-una-url')).toBe('DATABASE_URL ilegible');
  });
});
