export class ControladorIndexacion {
  constructor({ solicitarIndexacionArticulos }) {
    this.casosDeUso = { solicitarIndexacionArticulos };
  }

  solicitarIndexacion = async (req, res, next) => {
    try {
      const resultado = await this.casosDeUso.solicitarIndexacionArticulos.ejecutar(req.body);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  };
}
