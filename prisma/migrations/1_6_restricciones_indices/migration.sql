-- CreateEnum
CREATE TYPE "EstadoIncidente" AS ENUM ('Abierto', 'En progreso', 'Resuelto', 'Cerrado');

-- CreateEnum
CREATE TYPE "PrioridadIncidente" AS ENUM ('Baja', 'Media', 'Alta', 'Critica');

-- CreateEnum
CREATE TYPE "EstadoArticulo" AS ENUM ('Activo', 'Inactivo');

-- CreateEnum
CREATE TYPE "EstadoConsultaIA" AS ENUM ('Pendiente', 'Respondida', 'Sin resultados', 'Error');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "correo" TEXT NOT NULL,
    "area" TEXT NOT NULL,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Categoria" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,

    CONSTRAINT "Categoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Incidente" (
    "id" SERIAL NOT NULL,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "idCategoria" INTEGER NOT NULL,
    "prioridad" "PrioridadIncidente" NOT NULL,
    "estado" "EstadoIncidente" NOT NULL DEFAULT 'Abierto',
    "fechaCreacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaCierre" TIMESTAMP(3),
    "idUsuarioResponsable" INTEGER NOT NULL,

    CONSTRAINT "Incidente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArticuloConocimiento" (
    "id" SERIAL NOT NULL,
    "titulo" TEXT NOT NULL,
    "problema" TEXT NOT NULL,
    "sintomas" TEXT NOT NULL,
    "causa" TEXT NOT NULL,
    "solucion" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "estado" "EstadoArticulo" NOT NULL DEFAULT 'Activo',
    "verificado" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ArticuloConocimiento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsultaIA" (
    "id" SERIAL NOT NULL,
    "idIncidente" INTEGER NOT NULL,
    "pregunta" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "estado" "EstadoConsultaIA" NOT NULL DEFAULT 'Pendiente',

    CONSTRAINT "ConsultaIA_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RespuestaIA" (
    "id" SERIAL NOT NULL,
    "idConsulta" INTEGER NOT NULL,
    "respuesta" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RespuestaIA_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FuenteRespuesta" (
    "id" SERIAL NOT NULL,
    "idRespuesta" INTEGER NOT NULL,
    "idArticulo" INTEGER NOT NULL,
    "similitud" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "FuenteRespuesta_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Calificacion" (
    "id" SERIAL NOT NULL,
    "idRespuesta" INTEGER NOT NULL,
    "puntuacion" INTEGER NOT NULL,
    "comentario" TEXT,

    CONSTRAINT "Calificacion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_correo_key" ON "Usuario"("correo");

-- CreateIndex
CREATE INDEX "Usuario_area_idx" ON "Usuario"("area");

-- CreateIndex
CREATE UNIQUE INDEX "Categoria_nombre_key" ON "Categoria"("nombre");

-- CreateIndex
CREATE INDEX "Incidente_idCategoria_idx" ON "Incidente"("idCategoria");

-- CreateIndex
CREATE INDEX "Incidente_idUsuarioResponsable_idx" ON "Incidente"("idUsuarioResponsable");

-- CreateIndex
CREATE INDEX "Incidente_estado_idx" ON "Incidente"("estado");

-- CreateIndex
CREATE INDEX "Incidente_prioridad_idx" ON "Incidente"("prioridad");

-- CreateIndex
CREATE INDEX "Incidente_fechaCreacion_idx" ON "Incidente"("fechaCreacion");

-- CreateIndex
CREATE INDEX "Incidente_fechaCierre_idx" ON "Incidente"("fechaCierre");

-- CreateIndex
CREATE INDEX "Incidente_idCategoria_estado_fechaCreacion_idx" ON "Incidente"("idCategoria", "estado", "fechaCreacion");

-- CreateIndex
CREATE INDEX "Incidente_prioridad_fechaCreacion_idx" ON "Incidente"("prioridad", "fechaCreacion");

-- CreateIndex
CREATE UNIQUE INDEX "ArticuloConocimiento_titulo_key" ON "ArticuloConocimiento"("titulo");

-- CreateIndex
CREATE INDEX "ArticuloConocimiento_estado_verificado_idx" ON "ArticuloConocimiento"("estado", "verificado");

-- CreateIndex
CREATE INDEX "ArticuloConocimiento_fecha_idx" ON "ArticuloConocimiento"("fecha");

-- CreateIndex
CREATE INDEX "ConsultaIA_idIncidente_idx" ON "ConsultaIA"("idIncidente");

-- CreateIndex
CREATE INDEX "ConsultaIA_estado_idx" ON "ConsultaIA"("estado");

-- CreateIndex
CREATE INDEX "ConsultaIA_idIncidente_fecha_idx" ON "ConsultaIA"("idIncidente", "fecha");

-- CreateIndex
CREATE INDEX "RespuestaIA_idConsulta_idx" ON "RespuestaIA"("idConsulta");

-- CreateIndex
CREATE INDEX "RespuestaIA_fecha_idx" ON "RespuestaIA"("fecha");

-- CreateIndex
CREATE INDEX "FuenteRespuesta_idRespuesta_idx" ON "FuenteRespuesta"("idRespuesta");

-- CreateIndex
CREATE INDEX "FuenteRespuesta_idArticulo_idx" ON "FuenteRespuesta"("idArticulo");

-- CreateIndex
CREATE UNIQUE INDEX "FuenteRespuesta_idRespuesta_idArticulo_key" ON "FuenteRespuesta"("idRespuesta", "idArticulo");

-- CreateIndex
CREATE UNIQUE INDEX "Calificacion_idRespuesta_key" ON "Calificacion"("idRespuesta");

-- AddForeignKey
ALTER TABLE "Incidente" ADD CONSTRAINT "Incidente_idCategoria_fkey" FOREIGN KEY ("idCategoria") REFERENCES "Categoria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Incidente" ADD CONSTRAINT "Incidente_idUsuarioResponsable_fkey" FOREIGN KEY ("idUsuarioResponsable") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsultaIA" ADD CONSTRAINT "ConsultaIA_idIncidente_fkey" FOREIGN KEY ("idIncidente") REFERENCES "Incidente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RespuestaIA" ADD CONSTRAINT "RespuestaIA_idConsulta_fkey" FOREIGN KEY ("idConsulta") REFERENCES "ConsultaIA"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FuenteRespuesta" ADD CONSTRAINT "FuenteRespuesta_idRespuesta_fkey" FOREIGN KEY ("idRespuesta") REFERENCES "RespuestaIA"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FuenteRespuesta" ADD CONSTRAINT "FuenteRespuesta_idArticulo_fkey" FOREIGN KEY ("idArticulo") REFERENCES "ArticuloConocimiento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Calificacion" ADD CONSTRAINT "Calificacion_idRespuesta_fkey" FOREIGN KEY ("idRespuesta") REFERENCES "RespuestaIA"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- CHECKS 1.6
ALTER TABLE "Calificacion" ADD CONSTRAINT "chk_puntuacion_1_5" CHECK (puntuacion >= 1 AND puntuacion <= 5);
ALTER TABLE "FuenteRespuesta" ADD CONSTRAINT "chk_similitud_0_1" CHECK (similitud >= 0 AND similitud <= 1);
ALTER TABLE "Incidente" ADD CONSTRAINT "chk_fechaCierre" CHECK ("fechaCierre" IS NULL OR "fechaCierre" >= "fechaCreacion");
