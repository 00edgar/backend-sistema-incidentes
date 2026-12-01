import { z } from 'zod';
import {
  LISTA_MODOS_INDEXACION,
  MAXIMO_IDS_POR_SOLICITUD_INDEXACION,
  MODOS_INDEXACION,
} from '../../../../dominio/constantes/modosIndexacion.js';

export const esquemaSolicitarIndexacion = {
  body: z
    .object({
      modo: z.enum(LISTA_MODOS_INDEXACION),
      idsArticulos: z.array(z.coerce.number().int().positive()).max(MAXIMO_IDS_POR_SOLICITUD_INDEXACION).optional(),
    })
    .refine(
      ({ modo, idsArticulos }) => modo === MODOS_INDEXACION.TODOS || (idsArticulos?.length ?? 0) > 0,
      { message: 'idsArticulos es obligatorio para este modo', path: ['idsArticulos'] },
    ),
};
