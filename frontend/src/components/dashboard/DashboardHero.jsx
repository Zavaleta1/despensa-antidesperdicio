function DashboardHero({
  usuario,
  onAgregarProducto,
}) {
  const primerNombre =
    usuario?.name?.split(" ")[0] || "Usuario";

  return (
    <section className="dashboard-heading">
      <div>
        <span className="dashboard-eyebrow">
          PANEL DE INICIO
        </span>

        <h1>
          Hola, {primerNombre} 👋
        </h1>

        <p>
          Consulta el estado general de tu despensa,
          identifica los alimentos próximos a caducar
          y descubre cuáles necesitan atención
          prioritaria para prevenir el desperdicio.
        </p>
      </div>

      <button
        type="button"
        className="dashboard-primary-button"
        onClick={onAgregarProducto}
      >
        ＋ Agregar producto
      </button>
    </section>
  );
}

export default DashboardHero;