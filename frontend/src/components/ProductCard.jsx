
function ProductCard({
  producto,
  onEditar,
  onEliminar,
  onConsumir,
  onDesperdiciar,
}) {
  // ==========================================
  // DISPONIBILIDAD
  // ==========================================

  const estaAgotado =
    producto.expiration_level === "agotado" ||
    Number(producto.quantity) <= 0;

  const nivelCaducidad = estaAgotado
    ? "agotado"
    : producto.expiration_level || "sin-fecha";

  // ==========================================
  // FORMATEAR FECHA
  // ==========================================

  const formatearFecha = (fecha) => {
    if (!fecha) {
      return "Sin fecha";
    }

    const [anio, mes, dia] = fecha
      .substring(0, 10)
      .split("-");

    return `${dia}/${mes}/${anio}`;
  };

  // ==========================================
  // TEXTO DE CADUCIDAD
  // ==========================================

  const obtenerTextoCaducidad = () => {
    const dias = producto.days_remaining;

    if (estaAgotado) {
      return "Producto agotado";
    }

    if (dias === null || dias === undefined) {
      return "Sin información de caducidad";
    }

    if (dias < 0) {
      const diasCaducado = Math.abs(dias);

      return diasCaducado === 1
        ? "Caducó hace 1 día"
        : `Caducó hace ${diasCaducado} días`;
    }

    if (dias === 0) {
      return "Caduca hoy";
    }

    if (dias === 1) {
      return "Caduca mañana";
    }

    return `Faltan ${dias} días`;
  };

  // ==========================================
  // INDICADOR DEL SEMÁFORO
  // ==========================================

  const obtenerIndicador = () => {
    switch (nivelCaducidad) {
      case "caducado":
      case "critico":
        return "🔴";

      case "proximo":
        return "🟠";

      case "atencion":
        return "🟡";

      case "vigente":
        return "🟢";

      case "agotado":
        return "⚫";

      default:
        return "⚪";
    }
  };

  // ==========================================
  // RECOMENDACIÓN SEGÚN EL ESTADO
  // ==========================================

  const obtenerRecomendacion = () => {
    switch (nivelCaducidad) {
      case "caducado":
        return (
          "La fecha de caducidad ha pasado. " +
          "No consumas este alimento. " +
          "Si lo desechas, registra su desperdicio."
        );

      case "critico":
        return (
          "Este alimento está muy cerca de caducar. " +
          "Prioriza su aprovechamiento únicamente " +
          "si todavía es apto para el consumo."
        );

      case "proximo":
        return (
          "Planea aprovechar este alimento durante " +
          "los próximos días, siempre que sea apto " +
          "para el consumo, para evitar desperdiciarlo."
        );

      case "atencion":
        return (
          "Incluye este alimento en tu planificación " +
          "de comidas y mantente pendiente de su " +
          "fecha de caducidad."
        );

      case "vigente":
        return (
          "Este alimento tiene mayor tiempo antes " +
          "de su caducidad. Consérvalo adecuadamente " +
          "y revisa su estado antes de consumirlo."
        );

      case "agotado":
        return (
          "No quedan existencias de este producto. " +
          "No puedes registrar nuevos movimientos " +
          "hasta actualizar su cantidad."
        );

      default:
        return (
          "Revisa la información de caducidad " +
          "registrada para clasificar correctamente " +
          "este alimento."
        );
    }
  };

  // ==========================================
  // CATEGORÍA
  // ==========================================

  const iconoCategoria =
    producto.category_icon || "📦";

  const nombreCategoria =
    producto.category_name || "Sin categoría";

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <article
      className={`product-card product-card-${nivelCaducidad}`}
    >
      {/* ======================================
          CABECERA
      ======================================= */}

      <div className="product-card-header">
        <div className="product-identity">
          <div
            className="product-main-icon"
            title={nombreCategoria}
          >
            {iconoCategoria}
          </div>

          <div className="product-title-area">
            <span className="product-category-label">
              {nombreCategoria}
            </span>

            <h3 title={producto.name}>
              {producto.name}
            </h3>
          </div>
        </div>

        <div
          className={`expiration-badge expiration-${nivelCaducidad}`}
        >
          <span
            className="expiration-dot"
            aria-hidden="true"
          >
            {obtenerIndicador()}
          </span>

          <span>
            {estaAgotado
              ? "Agotado"
              : producto.expiration_status ||
                "Sin estado"}
          </span>
        </div>
      </div>

      {/* ======================================
          CADUCIDAD
      ======================================= */}

      <div className="product-expiration-panel">
        <div className="expiration-calendar-icon">
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <rect
              x="3"
              y="5"
              width="18"
              height="16"
              rx="2"
            />

            <path d="M16 3v4" />
            <path d="M8 3v4" />
            <path d="M3 10h18" />
          </svg>
        </div>

        <div className="product-expiration-text">
          <span>CADUCIDAD</span>

          <strong>
            {obtenerTextoCaducidad()}
          </strong>

          <small>
            Fecha registrada:{" "}
            {formatearFecha(
              producto.expiration_date
            )}
          </small>
        </div>
      </div>

      {/* ======================================
          INFORMACIÓN DEL PRODUCTO
      ======================================= */}

      <div className="product-details">
        {/* CANTIDAD */}

        <div className="product-detail">
          <span className="detail-icon">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M4 19h16" />
              <path d="M6 16l3-8 3 8" />
              <path d="M7 13h4" />
              <path d="M15 8h3" />
              <path d="M16.5 8v8" />
            </svg>
          </span>

          <div>
            <small>
              CANTIDAD DISPONIBLE
            </small>

            <strong>
              {producto.quantity}{" "}
              {producto.unit}
            </strong>
          </div>
        </div>

        {/* UBICACIÓN */}

        <div className="product-detail">
          <span className="detail-icon">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />

              <circle
                cx="12"
                cy="10"
                r="2.5"
              />
            </svg>
          </span>

          <div>
            <small>UBICACIÓN</small>

            <strong title={producto.location}>
              {producto.location ||
                "Sin ubicación"}
            </strong>
          </div>
        </div>
      </div>

      {/* ======================================
          NOTAS
      ======================================= */}

      {producto.notes && (
        <div className="product-notes">
          <span className="product-notes-icon">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />

              <path d="M14 2v6h6" />
              <path d="M8 13h8" />
              <path d="M8 17h5" />
            </svg>
          </span>

          <div>
            <strong className="product-notes-label">
              Notas del producto
            </strong>

            <p title={producto.notes}>
              {producto.notes}
            </p>
          </div>
        </div>
      )}

      {/* ======================================
          RECOMENDACIÓN
      ======================================= */}

      <div
        className={`product-recommendation recommendation-${nivelCaducidad}`}
      >
        <span
          className="product-recommendation-icon"
          aria-hidden="true"
        >
          {obtenerIndicador()}
        </span>

        <div className="product-recommendation-content">
          <strong>
            Recomendación
          </strong>

          <p>
            {obtenerRecomendacion()}
          </p>
        </div>
      </div>

      {/* ======================================
          CONSUMO Y DESPERDICIO
      ======================================= */}

      <div className="product-movement-actions">
        <button
          type="button"
          className="movement-button consume-button"
          disabled={estaAgotado}
          title={
            estaAgotado
              ? "No hay existencias disponibles"
              : "Registrar la cantidad de alimento que consumiste"
          }
          onClick={() => onConsumir(producto)}
        >
          🍽️ Consumir
        </button>

        <button
          type="button"
          className="movement-button waste-button"
          disabled={estaAgotado}
          title={
            estaAgotado
              ? "No hay existencias disponibles"
              : "Registrar la cantidad de alimento que desechaste"
          }
          onClick={() => onDesperdiciar(producto)}
        >
          🗑️ Desperdiciar
        </button>
      </div>

      {/* ======================================
          ACCIONES
      ======================================= */}

      <div className="product-actions">
        <button
          type="button"
          className="edit-button"
          title="Modificar la información del producto"
          onClick={() => onEditar(producto)}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12 20h9" />

            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>

          Editar
        </button>

        <button
          type="button"
          className="delete-button"
          title="Eliminar el registro del inventario sin registrar desperdicio"
          onClick={() => onEliminar(producto)}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M3 6h18" />
            <path d="M8 6V4h8v2" />
            <path d="M19 6l-1 15H6L5 6" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
          </svg>

          Eliminar
        </button>
      </div>
    </article>
  );
}

export default ProductCard;
