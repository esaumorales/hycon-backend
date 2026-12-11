import { describe, expect, it } from 'vitest';
import { DIAS_HABILES_RESPUESTA, sumarDiasHabiles, vencimiento } from './reclamos.plazo';

describe('plazo en dias habiles', () => {
  it('el viernes mas un dia habil es el lunes', () => {
    // 2026-12-11 es viernes
    expect(sumarDiasHabiles(new Date('2026-12-11T10:00:00Z'), 1)).toEqual(
      new Date('2026-12-14T10:00:00Z')
    );
  });

  it('no cuenta sabados ni domingos', () => {
    // Del lunes 7, cinco dias habiles son el lunes 14, no el sabado 12
    expect(sumarDiasHabiles(new Date('2026-12-07T10:00:00Z'), 5)).toEqual(
      new Date('2026-12-14T10:00:00Z')
    );
  });

  it('sumar cero dias deja la fecha igual', () => {
    const fecha = new Date('2026-12-10T10:00:00Z');
    expect(sumarDiasHabiles(fecha, 0)).toEqual(fecha);
  });

  it('no modifica la fecha que recibe', () => {
    const fecha = new Date('2026-12-10T10:00:00Z');
    sumarDiasHabiles(fecha, 15);
    expect(fecha.toISOString()).toBe('2026-12-10T10:00:00.000Z');
  });

  it('el plazo legal es de quince dias habiles', () => {
    expect(DIAS_HABILES_RESPUESTA).toBe(15);
    // Jueves 10 de diciembre mas 15 habiles cae el jueves 31
    expect(vencimiento(new Date('2026-12-10T10:00:00Z')).toISOString().slice(0, 10)).toBe(
      '2026-12-31'
    );
  });
});
