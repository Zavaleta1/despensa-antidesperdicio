import { useEffect, useRef, useState } from "react";
import "../styles/movement-modal.css";

function MovementModal({
  producto,
  tipo,
  onCerrar,
  onConfirmar,
}) {
  const dialogRef = useRef(null);
  const disponible = Number(producto.quantity);
  const esConsumo = tipo === "consumed";

  const [cantidad, setCantidad] = useState(
    String(disponible)
  );

  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const valor = Number(cantidad);

  const cantidadValida =
    cantidad.trim() !== "" &&
    Number.isFinite(valor) &&
    valor > 0 &&
    valor <= disponible;

  const restante = cantidadValida
    ? Number((disponible - valor).toFixed(6))
    : disponible;

  const porcentajeRestante =
    disponible > 0
      ? (restante / disponible) * 100
      : 0;

  const formatearCantidad = (numero) =>
    Number(numero.toFixed(6));

  useEffect(() => {
    const dialogo = dialogRef.current;

    dialogo.showModal();

    const overflowAnterior =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      dialogo.close();
      document.body.style.overflow =
        overflowAnterior;
    };
  }, []);

  const seleccionarCantidad = (porcentaje) => {
    setCantidad(
      String(
        formatearCantidad(disponible * porcentaje)
      )
    );
    setError("");
  };

  const ajustarCantidad = (direccion) => {
    const paso = disponible >= 1 ? 0.25 : 0.01;

    const actual = Number.isFinite(valor)
      ? valor
      : 0;

    const nuevaCantidad = Math.min(
      disponible,
      Math.max(0, actual + paso * direccion)
    );

    setCantidad(
      String(formatearCantidad(nuevaCantidad))
    );

    setError("");
  };

  const confirmarMovimiento = async (evento) => {
    evento.preventDefault();

    if (guardando) return;

    if (!cantidadValida) {
      setError(
        "Introduce una cantidad válida que no supere la disponible."
      );
      return;
    }

    try {
      setGuardando(true);
      setError("");

      await onConfirmar(valor);
    } catch (error) {
      setError(
        error.message ||
          "No se pudo registrar el movimiento."
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={`movement-modal ${
        esConsumo
          ? "movement-consume"
          : "movement-waste"
      }`}
      aria-labelledby="movement-title"
      onCancel={(evento) => {
        evento.preventDefault();

        if (!guardando) {
          onCerrar();
        }
      }}
      onClick={(evento) => {
        if (
          evento.target === evento.currentTarget &&
          !guardando
        ) {
          onCerrar();
        }
      }}
    >
      <form
        className="movement-modal-content"
        onSubmit={confirmarMovimiento}
      >
        {/* ENCABEZADO */}

        <div className="movement-modal-header">
          <div className="movement-modal-icon">
            {esConsumo ? "🍽️" : "🗑️"}
          </div>

          <div className="movement-modal-heading">
            <h2 id="movement-title">
              {esConsumo
                ? "Registrar consumo"
                : "Registrar desperdicio"}
            </h2>

            <p>
              Actualiza las existencias de tu despensa.
            </p>
          </div>

          <button
            type="button"
            className="movement-close-button"
            onClick={onCerrar}
            disabled={guardando}
            aria-label="Cerrar ventana"
          >
            ×
          </button>
        </div>

        {/* INFORMACIÓN DEL PRODUCTO */}

        <div className="movement-product">
          <div className="movement-product-icon">
            {producto.category_icon || "📦"}
          </div>

          <div className="movement-product-info">
            <strong>{producto.name}</strong>

            <span>
              {producto.category_name ||
                "Sin categoría"}
            </span>

            <small>
              {producto.location ||
                "Sin ubicación"}
            </small>
          </div>

          <div className="movement-available">
            <span>Disponible</span>

            <strong>
              {disponible} {producto.unit}
            </strong>
          </div>
        </div>

        {/* EXPLICACIÓN DE LA ACCIÓN */}

        <div className="movement-description">
          {esConsumo
            ? "Registra la cantidad de alimento que ya utilizaste. Esta cantidad se descontará de tu inventario."
            : "Registra la cantidad de alimento que desechaste. Esta información ayudará a conocer cuánto desperdicias."}
        </div>

        {/* ADVERTENCIA DE CADUCIDAD */}

        {esConsumo &&
          producto.expiration_level ===
            "caducado" && (
            <div
              className="movement-warning"
              role="note"
            >
              <strong>
                ⚠️ Producto caducado
              </strong>

              <p>
                No se recomienda consumir alimentos
                caducados. Registra el consumo
                únicamente si ya ocurrió.
              </p>
            </div>
          )}

        {/* CANTIDAD */}

        <div className="movement-quantity">
          <label htmlFor="movement-quantity-input">
            ¿Qué cantidad deseas registrar?
          </label>

          <div className="movement-quantity-control">
            <button
              type="button"
              onClick={() => ajustarCantidad(-1)}
              disabled={
                guardando || valor <= 0
              }
              aria-label="Disminuir cantidad"
            >
              −
            </button>

            <input
              id="movement-quantity-input"
              type="number"
              min="0"
              max={disponible}
              step="any"
              value={cantidad}
              disabled={guardando}
              onChange={(evento) => {
                setCantidad(evento.target.value);
                setError("");
              }}
              required
            />

            <span>{producto.unit}</span>

            <button
              type="button"
              onClick={() => ajustarCantidad(1)}
              disabled={
                guardando ||
                valor >= disponible
              }
              aria-label="Aumentar cantidad"
            >
              +
            </button>
          </div>
        </div>

        {/* CANTIDADES RÁPIDAS */}

        <div className="movement-quick-options">
          {[
            { texto: "25 %", porcentaje: 0.25 },
            { texto: "Mitad", porcentaje: 0.5 },
            { texto: "75 %", porcentaje: 0.75 },
            { texto: "Todo", porcentaje: 1 },
          ].map((opcion) => (
            <button
              key={opcion.porcentaje}
              type="button"
              disabled={guardando}
              className={
                valor ===
                formatearCantidad(
                  disponible * opcion.porcentaje
                )
                  ? "selected"
                  : ""
              }
              onClick={() =>
                seleccionarCantidad(
                  opcion.porcentaje
                )
              }
            >
              {opcion.texto}
            </button>
          ))}
        </div>

        {/* RESUMEN DEL MOVIMIENTO */}

        <div className="movement-preview">
          <h3>Resumen del movimiento</h3>

          <div className="movement-preview-row">
            <span>Cantidad actual</span>

            <strong>
              {disponible} {producto.unit}
            </strong>
          </div>

          <div className="movement-preview-row">
            <span>Cantidad a descontar</span>

            <strong className="movement-discount">
              − {cantidadValida ? valor : 0}{" "}
              {producto.unit}
            </strong>
          </div>

          <div className="movement-preview-row movement-remaining">
            <span>Cantidad restante</span>

            <strong>
              {restante} {producto.unit}
            </strong>
          </div>

          <div
            className="movement-progress"
            role="progressbar"
            aria-label="Existencias restantes"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={porcentajeRestante}
          >
            <div
              className="movement-progress-fill"
              style={{
                width: `${porcentajeRestante}%`,
              }}
            />
          </div>

          <small>
            Quedará el{" "}
            {porcentajeRestante.toFixed(1)} %
            de las existencias actuales.
          </small>

          {cantidadValida && restante === 0 && (
            <p className="movement-empty-message">
              El producto quedará agotado.
            </p>
          )}
        </div>

        {/* MENSAJES DE ERROR */}

        {error && (
          <div
            className="movement-error"
            role="alert"
          >
            {error}
          </div>
        )}

        {/* BOTONES */}

        <div className="movement-modal-actions">
          <button
            type="button"
            className="movement-cancel"
            onClick={onCerrar}
            disabled={guardando}
          >
            Cancelar
          </button>

          <button
            type="submit"
            className="movement-confirm"
            disabled={
              guardando || !cantidadValida
            }
          >
            {guardando
              ? "Registrando..."
              : esConsumo
                ? "Confirmar consumo"
                : "Confirmar desperdicio"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default MovementModal;