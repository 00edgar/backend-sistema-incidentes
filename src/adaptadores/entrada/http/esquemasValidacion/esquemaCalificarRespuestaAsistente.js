/**
 * ESQUEMA DE VALIDACION (DTO) para calificar una respuesta (1 a 5).
 *
 * Responsable: Dev2 | Historia ClickUp: 2.6.2 | RF08
 */

import { z } from 'zod';
import { PUNTUACION_MINIMA, PUNTUACION_MAXIMA } from '../../../../dominio/reglas/reglaPuntuacionCalificacion.js';

export const esquemaCalificarRespuestaAsistente = {
  params: z.object({ idRespuestaAsistente: z.coerce.number().int().positive() }),
  body: z.object({
    puntuacion: z.number({
      invalid_type_error: 'puntuacion debe ser un numero entero entre 1 y 5.',
      required_error: 'puntuacion es obligatoria y debe ser un numero entero entre 1 y 5.',
    }).int('puntuacion debe ser un numero entero entre 1 y 5.')
      .min(PUNTUACION_MINIMA, 'puntuacion debe estar entre 1 y 5.')
      .max(PUNTUACION_MAXIMA, 'puntuacion debe estar entre 1 y 5.'),
    comentario: z.string().trim().max(500, 'comentario no puede superar 500 caracteres.').optional(),
  }),
};
