
// prisma/seed.js
// Carga datos iniciales para poder calcular los indicadores (RF06)
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// Función auxiliar: devuelve un elemento al azar de una lista
function elegir(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

async function main() {
  // 1. Usuarios
  const usuarios = [];
  const nombres = ["Ana Pérez", "Luis Gómez", "María López", "Carlos Ruiz", "Sofía Díaz"];
  for (let i = 0; i < nombres.length; i++) {
    const usuario = await prisma.usuario.create({
      data: {
        nombre: nombres[i],
        correo: `usuario${i + 1}@empresa.com`,
        area: "Soporte",
      },
    });
    usuarios.push(usuario);
  }

  // 2. Categorías
  const nombresCategorias = ["Software", "Hardware", "Conectividad", "Aplicaciones", "Servicios"];
  const categorias = [];
  for (const nombre of nombresCategorias) {
    const categoria = await prisma.categoria.create({
      data: { nombre, descripcion: `Incidentes de ${nombre}` },
    });
    categorias.push(categoria);
  }

  // 3. Incidentes históricos (150)
  const prioridades = ["BAJA", "MEDIA", "ALTA", "CRITICA"];
  const estados = ["ABIERTO", "EN_PROGRESO", "RESUELTO", "CERRADO"];

  for (let i = 1; i <= 150; i++) {
    // Fecha de creación: algún día de los últimos 90 días
    const diasAtras = Math.floor(Math.random() * 90);
    const fechaCreacion = new Date();
    fechaCreacion.setDate(fechaCreacion.getDate() - diasAtras);

    const estado = elegir(estados);

    // Solo los resueltos o cerrados tienen fechaCierre, y siempre DESPUÉS de la creación
    let fechaCierre = null;
    if (estado === "RESUELTO" || estado === "CERRADO") {
      fechaCierre = new Date(fechaCreacion);
      fechaCierre.setHours(fechaCierre.getHours() + 1 + Math.floor(Math.random() * 72));
    }

    await prisma.incidente.create({
      data: {
        titulo: `Incidente de prueba ${i}`,
        descripcion: `Descripción del incidente número ${i}`,
        idCategoria: elegir(categorias).id,
        prioridad: elegir(prioridades),
        estado,
        fechaCreacion,
        fechaCierre,
        idUsuarioResponsable: elegir(usuarios).id,
      },
    });
  }

  console.log("Datos iniciales cargados correctamente");
}

main()
  .catch((error) => console.error("Error en el seed:", error))
  .finally(() => prisma.$disconnect());