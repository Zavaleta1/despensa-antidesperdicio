function ExpirationTrafficLight({
  estadisticas,
  onVerDespensa,
}) {
  return (
    <section className="dashboard-section">
      <div className="dashboard-section-heading">
        <div>
          <span className="dashboard-eyebrow">
            SEMÁFORO DE CADUCIDAD
          </span>

          <h2>
            Estado de tus alimentos
          </h2>

          <p>
            Identifica mediante colores cuánto tiempo
            falta para que caduquen tus alimentos y
            cuáles necesitan atención prioritaria.
            Esta clasificación te ayuda a organizar
            su consumo y prevenir el desperdicio.
          </p>
        </div>

        <button
          type="button"
          className="dashboard-link-button"
          onClick={onVerDespensa}
        >
          Ver despensa →
        </button>
      </div>

      <div className="traffic-light-grid">

        {/* PRODUCTOS URGENTES */}

        <article className="traffic-card traffic-red">
          <span className="traffic-circle">
            🔴
          </span>

          <div>
            <strong>
              {estadisticas.caducados +
                estadisticas.criticos}
            </strong>

            <span>Urgentes</span>

            <small>
              {estadisticas.caducados} caducados
              {" · "}
              {estadisticas.criticos} críticos
            </small>

            <p className="traffic-description">
              Revisa los productos caducados y
              prioriza el aprovechamiento de los
              críticos que aún sean aptos para
              el consumo.
            </p>
          </div>
        </article>

        {/* PRODUCTOS PRÓXIMOS A CADUCAR */}

        <article className="traffic-card traffic-orange">
          <span className="traffic-circle">
            🟠
          </span>

          <div>
            <strong>
              {estadisticas.proximos}
            </strong>

            <span>Próximos a caducar</span>

            <small>4 a 7 días</small>

            <p className="traffic-description">
              Planea consumir estos alimentos
              durante los próximos días para
              evitar desperdiciarlos.
            </p>
          </div>
        </article>

        {/* PRODUCTOS EN ATENCIÓN */}

        <article className="traffic-card traffic-yellow">
          <span className="traffic-circle">
            🟡
          </span>

          <div>
            <strong>
              {estadisticas.atencion}
            </strong>

            <span>En atención</span>

            <small>8 a 14 días</small>

            <p className="traffic-description">
              Incluye estos alimentos en tu
              planificación de comidas y vigila
              su fecha de caducidad.
            </p>
          </div>
        </article>

        {/* PRODUCTOS VIGENTES */}

        <article className="traffic-card traffic-green">
          <span className="traffic-circle">
            🟢
          </span>

          <div>
            <strong>
              {estadisticas.vigentes}
            </strong>

            <span>Vigentes</span>

            <small>Más de 14 días</small>

            <p className="traffic-description">
              Tienen mayor tiempo antes de su
              caducidad. Consérvalos adecuadamente
              y revisa su estado.
            </p>
          </div>
        </article>

      </div>

      <p className="traffic-general-note">
        La clasificación se basa en la fecha de
        caducidad registrada y no garantiza que
        un alimento sea apto para el consumo.
        Los productos agotados no se incluyen
        en este semáforo.
      </p>
    </section>
  );
}

export default ExpirationTrafficLight;