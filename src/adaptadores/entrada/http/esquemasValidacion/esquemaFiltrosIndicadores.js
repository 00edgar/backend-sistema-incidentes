/**
 * ESQUEMA DE VALIDACION (DTO) de filtros para los indicadores (fechas, categoria y prioridad).
 *
 * Responsable: Dev2 | Historia ClickUp: 2.5.1 | RF06, RF07
 */

import { z } from 'zod';
import { LISTA_PRIORIDADES_INCIDENTE } from '../../../../dominio/constantes/prioridadesIncidente.js';

const esquemaFecha = (nombreCampo) => z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, `${nombreCampo} debe tener formato YYYY-MM-DD.`)
  .refine((valor) => {
    const [anio, mes, dia] = valor.split('-').map(Number);
    const fecha = new Date(Date.UTC(anio, mes - 1, dia));
    return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
  }, `${nombreCampo} no es una fecha valida.`);

const esquemaFiltrosConsulta = z.object({
  fechaInicio: esquemaFecha('fechaInicio').optional(),
  fechaFin: esquemaFecha('fechaFin').optional(),
  categoriaId: z.coerce.number({
    invalid_type_error: 'categoriaId debe ser un entero positivo.',
    required_error: 'categoriaId debe ser un entero positivo.',
  }).int('categoriaId debe ser un entero positivo.').positive('categoriaId debe ser un entero positivo.').optional(),
  prioridad: z.string()
    .refine(
      (valor) => LISTA_PRIORIDADES_INCIDENTE.some((prioridad) => prioridad.toLowerCase() === valor.toLowerCase()),
      'prioridad no pertenece a los valores validos del dominio.',
    )
    .transform((valor) => LISTA_PRIORIDADES_INCIDENTE.find((prioridad) => prioridad.toLowerCase() === valor.toLowerCase()))
    .optional(),
  agrupacion: z.enum(['dia', 'semana'], {
    errorMap: () => ({ message: 'agrupacion debe ser dia o semana.' }),
  }).optional(),
});

export const esquemaFiltrosIndicadores = {
  query: esquemaFiltrosConsulta.superRefine((filtros, contexto) => {
    if (filtros.fechaInicio && filtros.fechaFin && filtros.fechaInicio > filtros.fechaFin) {
      contexto.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fechaInicio'],
        message: 'fechaInicio no puede ser posterior a fechaFin.',
      });
    }
  }),
};
