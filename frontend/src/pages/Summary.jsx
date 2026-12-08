
import { Fragment, useEffect, useState } from "react";

import {
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

import AppLayout from "../components/layout/AppLayout";

import {
  obtenerProductos,
  obtenerHistorialMovimientos,
  obtenerHistorialAuditoria,
} from "../services/productService";

import "../styles/summary.css";

// ==========================================
// COLORES
// ==========================================

const COLORES = {
  consumed: "#16a34a",
  wasted: "#ef4444",
};

// ==========================================
// FUNCIONES DE FECHAS
// ==========================================

function obtenerClaveFecha(fecha) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");

  return `${anio}-${mes}-${dia}`;
}

function generarDatosPorPeriodo(movimientos, periodo) {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const fin = new Date(hoy);
  fin.setDate(fin.getDate() + 1);
  const mensual = periodo === "todos";
  const semanal = periodo === "90";
  const registros = movimientos.filter(m => m.created_at &&
    ["consumed", "wasted"].includes(m.movement_type))
    .map(m => ({ ...m, fechaMovimiento: new Date(m.created_at) }))
    .filter(m => !Number.isNaN(m.fechaMovimiento.getTime()) && m.fechaMovimiento < fin);
  if (mensual && !registros.length) return [];
  const inicio = new Date(hoy);
  if (mensual) {
    for (const m of registros) {
      if (m.fechaMovimiento < inicio) inicio.setTime(m.fechaMovimiento.getTime());
    }
    inicio.setDate(1);
  } else {
    inicio.setDate(inicio.getDate() - Number(periodo) + 1);
  }
  inicio.setHours(0, 0, 0, 0);
  const formatoDia = fecha => fecha.toLocaleDateString("es-MX", { day: "2-digit", month: "short" });
  const datos = [];
  let cursor = new Date(inicio);
  while (cursor < fin) {
    const siguiente = new Date(cursor);
    if (mensual) siguiente.setMonth(siguiente.getMonth() + 1);
    else siguiente.setDate(siguiente.getDate() + (semanal ? 7 : 1));
    const limite = new Date(Math.min(siguiente.getTime(), fin.getTime()));
    const ultimoDia = new Date(limite);
    ultimoDia.setDate(ultimoDia.getDate() - 1);
    const grupo = {
      clave: obtenerClaveFecha(cursor),
      fecha: mensual ? cursor.toLocaleDateString("es-MX", { month: "short", year: "numeric" })
        : semanal ? `${formatoDia(cursor)} – ${formatoDia(ultimoDia)}` : formatoDia(cursor),
      consumidos: 0,
      desperdiciados: 0,
    };
    for (const m of registros) {
      if (m.fechaMovimiento >= cursor && m.fechaMovimiento < limite) {
        if (m.movement_type === "consumed") grupo.consumidos++;
        else grupo.desperdiciados++;
      }
    }
    datos.push(grupo);
    cursor = siguiente;
  }
  return datos;
}

// ==========================================
// CAMPOS DEL HISTORIAL DE AUDITORÍA
// ==========================================

const CAMPOS_AUDITORIA = [
  { clave: "name", etiqueta: "Nombre" },
  { clave: "category_id", etiqueta: "Categoría (ID)" },
  { clave: "quantity", etiqueta: "Cantidad" },
  { clave: "unit", etiqueta: "Unidad" },
  { clave: "expiration_date", etiqueta: "Caducidad" },
  { clave: "location", etiqueta: "Ubicación" },
  { clave: "notes", etiqueta: "Notas" },
  { clave: "status", etiqueta: "Estado" },
];

// ==========================================
// FORMATEAR VALORES DE AUDITORÍA
// ==========================================

function formatearValorAuditoria(valor) {
  if (
    valor === null ||
    valor === undefined ||
    valor === ""
  ) {
    return "Sin información";
  }

  if (typeof valor === "object") {
    return JSON.stringify(valor);
  }

  return String(valor);
}

// ==========================================
// COMPARAR DATOS DE AUDITORÍA
// ==========================================

function obtenerCambiosAuditoria(registro) {
  const anterior = registro.previous_data || {};
  const nuevo = registro.new_data || {};

  return CAMPOS_AUDITORIA
    .filter(({ clave }) => {
      if (registro.action_type === "deleted") {
        return Object.prototype.hasOwnProperty.call(
          anterior,
          clave
        );
      }

      return (
        JSON.stringify(anterior[clave] ?? null) !==
        JSON.stringify(nuevo[clave] ?? null)
      );
    })
    .map(({ clave, etiqueta }) => ({
      clave,
      etiqueta,
      anterior: formatearValorAuditoria(anterior[clave]),
      nuevo: formatearValorAuditoria(nuevo[clave]),
    }));
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

function Summary({
  usuario,
  token,
  fotoPerfilUrl,
  onLogout,
  onCambiarPagina,
  notificaciones = [],
  cargandoNotificaciones = false,
  onRecargarNotificaciones,
  onNotificacionLeida,
  onMarcarTodasLeidas,
}) {
  // ==========================================
  // ESTADOS DEL HISTORIAL DE MOVIMIENTOS
  // ==========================================

  const [productos, setProductos] = useState([]);
  const [cargandoProductos, setCargandoProductos] = useState(true);
  const [errorProductos, setErrorProductos] = useState("");

  useEffect(() => {
    let activo = true;
    setCargandoProductos(true);
    setErrorProductos("");
    obtenerProductos(token)
      .then((datos) => {
        if (!Array.isArray(datos)) throw new Error("Respuesta de productos no válida.");
        if (activo) setProductos(datos);
      })
      .catch((err) => {
        if (!activo) return;
        if (err.status === 401) { onLogout(); return; }
        setErrorProductos(err.message || "No se pudo cargar la despensa.");
      })
      .finally(() => { if (activo) setCargandoProductos(false); });
    return () => { activo = false; };
  }, [token, onLogout]);

  const [movimientos, setMovimientos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [periodo, setPeriodo] = useState("30");

  // ==========================================
  // ESTADOS DEL HISTORIAL DE AUDITORÍA
  // ==========================================

  const [auditoria, setAuditoria] = useState([]);
  const [cargandoAuditoria, setCargandoAuditoria] =
    useState(true);
  const [errorAuditoria, setErrorAuditoria] = useState("");
  const [filtroAuditoria, setFiltroAuditoria] =
    useState("todos");

  // ==========================================
  // PASO 95 - DETALLES DE AUDITORÍA
  // ==========================================

  const [detalleAbierto, setDetalleAbierto] =
    useState(null);

  const alternarDetalle = (id) => {
    setDetalleAbierto((actual) =>
      actual === id ? null : id
    );
  };

  // ==========================================
  // CARGAR HISTORIAL DE MOVIMIENTOS
  // ==========================================

  useEffect(() => {
    let activo = true;

    const cargarHistorial = async () => {
      setCargando(true);
      setError("");

      try {
        const datos = await obtenerHistorialMovimientos(token);

        if (activo) {
          setMovimientos(
            Array.isArray(datos) ? datos : []
          );
        }
      } catch (err) {
        if (!activo) return;

        console.error(
          "Error al cargar historial:",
          err
        );

        if (err.status === 401) {
          onLogout();
          return;
        }

        setError(
          err.message ||
            "No se pudo cargar el historial."
        );
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    };

    cargarHistorial();

    return () => {
      activo = false;
    };
  }, [token, onLogout]);

  // ==========================================
  // CARGAR HISTORIAL DE AUDITORÍA
  // ==========================================

  useEffect(() => {
    let activo = true;

    const cargarAuditoria = async () => {
      setCargandoAuditoria(true);
      setErrorAuditoria("");

      try {
        const datos = await obtenerHistorialAuditoria(token);

        if (activo) {
          setAuditoria(
            Array.isArray(datos) ? datos : []
          );
        }
      } catch (err) {
        if (!activo) return;

        console.error(
          "Error al cargar auditoría:",
          err
        );

        if (err.status === 401) {
          onLogout();
          return;
        }

        setErrorAuditoria(
          err.message ||
            "No se pudo cargar el historial de actividad."
        );
      } finally {
        if (activo) {
          setCargandoAuditoria(false);
        }
      }
    };

    cargarAuditoria();

    return () => {
      activo = false;
    };
  }, [token, onLogout]);

  // ==========================================
  // FILTRAR POR PERÍODO
  // ==========================================

  const ahora = new Date();

  const inicioPeriodo = new Date(
    ahora.getFullYear(),
    ahora.getMonth(),
    ahora.getDate()
  );

  if (periodo !== "todos") {
    inicioPeriodo.setDate(
      inicioPeriodo.getDate() -
        Number(periodo) +
        1
    );
  }

  const estaEnPeriodo = (fechaValor) => {
    if (periodo === "todos") {
      return true;
    }

    const fecha = new Date(fechaValor);

    return (
      !Number.isNaN(fecha.getTime()) &&
      fecha >= inicioPeriodo
    );
  };

  const movimientosPeriodo = movimientos.filter(
    (movimiento) =>
      estaEnPeriodo(movimiento.created_at)
  );

  // ==========================================
  // ESTADÍSTICAS GENERALES
  // ==========================================

  const consumidos = movimientosPeriodo.filter(
    (movimiento) =>
      movimiento.movement_type === "consumed"
  );

  const desperdiciados = movimientosPeriodo.filter(
    (movimiento) =>
      movimiento.movement_type === "wasted"
  );

  const totalMovimientos =
    consumidos.length + desperdiciados.length;

  // ==========================================
  // INDICADORES DE APROVECHAMIENTO
  // ==========================================

  const porcentajeConsumo =
    totalMovimientos > 0
      ? (consumidos.length / totalMovimientos) * 100
      : 0;

  const porcentajeDesperdicio =
    totalMovimientos > 0
      ? (desperdiciados.length / totalMovimientos) * 100
      : 0;

  // ==========================================
  // PRODUCTOS CON MAYOR DESPERDICIO
  // ==========================================

  const frecuenciaDesperdicio = desperdiciados.reduce(
    (acumulado, movimiento) => {
      const nombre =
        String(
          movimiento.product_name || "Sin nombre"
        ).trim() || "Sin nombre";

      const clave = nombre.toLocaleLowerCase("es-MX");

      if (!acumulado[clave]) {
        acumulado[clave] = {
          nombre,
          registros: 0,
        };
      }

      acumulado[clave].registros += 1;

      return acumulado;
    },
    {}
  );

  const productosMasDesperdiciados =
    Object.values(frecuenciaDesperdicio)
      .sort(
        (a, b) =>
          b.registros - a.registros ||
          a.nombre.localeCompare(b.nombre, "es-MX")
      )
      .slice(0, 5);

  const maximoDesperdicios =
    productosMasDesperdiciados[0]?.registros || 0;
  // ==========================================
  // DATOS DE LAS GRÁFICAS
  // ==========================================

  // ==========================================
  // DETERMINAR EL ESTADO REAL DEL PRODUCTO
  // ==========================================

  const obtenerEstadoProducto = (producto) => {
    const cantidad = Number(producto.quantity);

    const cantidadValida =
      producto.quantity !== null &&
      producto.quantity !== undefined &&
      producto.quantity !== "" &&
      Number.isFinite(cantidad);

    // Los productos sin existencias tienen
    // prioridad sobre su fecha de caducidad.

    if (
      cantidadValida &&
      cantidad <= 0
    ) {
      return "agotado";
    }

    return producto.expiration_level;
  };

  // ==========================================
  // ESTADO ACTUAL DE LA DESPENSA
  // ==========================================

  const estadosCaducidad = [
    {
      nivel: "vigente",
      nombre: "Vigentes",
      color: "#16a34a",
    },
    {
      nivel: "atencion",
      nombre: "En atención",
      color: "#eab308",
    },
    {
      nivel: "proximo",
      nombre: "Próximos a caducar",
      color: "#f59e0b",
    },
    {
      nivel: "critico",
      nombre: "Críticos",
      color: "#ef4444",
    },
    {
      nivel: "caducado",
      nombre: "Caducados",
      color: "#991b1b",
    },
    {
      nivel: "agotado",
      nombre: "Agotados",
      color: "#9ca3af",
    },
  ].map((estado) => ({
    ...estado,

    cantidad: productos.filter(
      (producto) =>
        obtenerEstadoProducto(producto) ===
        estado.nivel
    ).length,
  }));

  // ==========================================
  // PRODUCTOS SIN CLASIFICAR
  // ==========================================

  const sinClasificar =
    productos.length -
    estadosCaducidad.reduce(
      (total, estado) =>
        total + estado.cantidad,
      0
    );

  if (sinClasificar > 0) {
    estadosCaducidad.push({
      nivel: "otro",
      nombre: "Sin clasificar",
      color: "#64748b",
      cantidad: sinClasificar,
    });
  }

  // ==========================================
  // ESCALA DE LAS BARRAS
  // ==========================================

  const maximoEstado = Math.max(
    1,
    ...estadosCaducidad.map(
      (estado) => estado.cantidad
    )
  );

  const datosGrafica = generarDatosPorPeriodo(movimientosPeriodo, periodo);
  const agrupacionGrafica = periodo === "todos" ? "mes" : periodo === "90" ? "semana" : "día";
  const descripcionGrafica = periodo === "todos"
    ? "Número de movimientos registrados durante todo el historial, agrupados por mes."
    : `Número de movimientos registrados durante los últimos ${periodo} días, incluido hoy, agrupados por ${agrupacionGrafica}.`;
  const hayMovimientosGrafica = datosGrafica.some((dia) => dia.consumidos + dia.desperdiciados > 0);

  // ==========================================
  // FILTROS DEL HISTORIAL DE MOVIMIENTOS
  // ==========================================

  const movimientosFiltrados =
    movimientosPeriodo.filter(
      (movimiento) =>
        filtro === "todos" ||
        movimiento.movement_type === filtro
    );

  // ==========================================
  // FILTROS DEL HISTORIAL DE AUDITORÍA
  // ==========================================

  const auditoriaFiltrada = auditoria.filter(
    (registro) =>
      (filtroAuditoria === "todos" ||
        registro.action_type === filtroAuditoria) &&
      estaEnPeriodo(registro.created_at)
  );

  // ==========================================
  // FORMATEAR FECHA
  // ==========================================

  const formatearFecha = (fecha) => {
    if (!fecha) {
      return "Sin fecha";
    }

    const fechaMovimiento = new Date(fecha);

    if (Number.isNaN(fechaMovimiento.getTime())) {
      return "Fecha no disponible";
    }

    return fechaMovimiento.toLocaleString("es-MX", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  // ==========================================
  // EXPORTAR HISTORIAL DE MOVIMIENTOS A CSV
  // ==========================================

  const exportarHistorialCSV = () => {
    if (movimientosFiltrados.length === 0) {
      return;
    }

    const escaparCSV = (valor) => {
      const texto = String(valor ?? "");

      const seguro = /^[\s]*[=+\-@\t\r]/.test(texto)
        ? `'${texto}`
        : texto;

      return `"${seguro.replace(/"/g, '""')}"`;
    };

    const encabezados = [
      "Fecha",
      "Producto",
      "Tipo",
      "Cantidad",
      "Unidad",
    ];

    const filas = movimientosFiltrados.map(
      (movimiento) => [
        formatearFecha(movimiento.created_at),
        movimiento.product_name,
        movimiento.movement_type === "consumed"
          ? "Consumido"
          : "Desperdiciado",
        movimiento.quantity,
        movimiento.unit,
      ]
    );

    const contenido = [encabezados, ...filas]
      .map((fila) =>
        fila.map(escaparCSV).join(";")
      )
      .join("\r\n");

    const blob = new Blob(
      ["\uFEFF", contenido],
      {
        type: "text/csv;charset=utf-8;",
      }
    );

    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");

    enlace.href = url;

    enlace.download = `historial-despensa-${periodo}-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();

    setTimeout(
      () => URL.revokeObjectURL(url),
      1000
    );
  };

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <AppLayout
      usuario={usuario}
      fotoPerfilUrl={fotoPerfilUrl}
      paginaActual="summary"
      titulo="Resumen"
      onCambiarPagina={onCambiarPagina}
      onLogout={onLogout}
      notificaciones={notificaciones}
      cargandoNotificaciones={cargandoNotificaciones}
      onRecargarNotificaciones={onRecargarNotificaciones}
      onNotificacionLeida={onNotificacionLeida}
      onMarcarTodasLeidas={onMarcarTodasLeidas}
    >
      <section className="summary-page">

        {/* ======================================
            ENCABEZADO
        ====================================== */}

        <h1>📊 Resumen de tu despensa</h1>

        <p>
          Consulta tus movimientos de consumo
          y desperdicio de alimentos.
        </p>

        {/* ======================================
            SELECTOR DE PERÍODO
        ====================================== */}

        <section
          className="summary-period"
          aria-label="Período de análisis"
        >
          <h2>📅 Período de análisis</h2>

          <div
            className="summary-period-options"
            role="group"
            aria-label="Seleccionar período"
          >
            {[
              { value: "7", label: "7 días" },
              { value: "30", label: "30 días" },
              { value: "90", label: "90 días" },
              {
                value: "todos",
                label: "Todo el historial",
              },
            ].map((opcion) => (
              <button
                key={opcion.value}
                type="button"
                className={
                  periodo === opcion.value
                    ? "active"
                    : ""
                }
                aria-pressed={
                  periodo === opcion.value
                }
                onClick={() =>
                  setPeriodo(opcion.value)
                }
              >
                {opcion.label}
              </button>
            ))}
          </div>

          <small>
            {periodo === "todos"
              ? "Mostrando todo el historial registrado."
              : `Mostrando los últimos ${periodo} días, incluido hoy.`}
          </small>
        </section>

        {/* ======================================
            TARJETAS DE ESTADÍSTICAS
        ====================================== */}

        {!cargando && !error && (
          <div className="summary-stats">
            <article>
              <h3>Movimientos registrados</h3>
              <strong>
                {movimientosPeriodo.length}
              </strong>
            </article>

            <article>
              <h3>Consumos registrados</h3>
              <strong>{consumidos.length}</strong>
            </article>

            <article>
              <h3>Desperdicios registrados</h3>
              <strong>
                {desperdiciados.length}
              </strong>
            </article>
          </div>
        )}

        {/* ======================================
            INDICADORES DE APROVECHAMIENTO
        ====================================== */}

        {!cargando && !error && (
          <section
            className="summary-efficiency"
            aria-label="Indicadores de aprovechamiento"
          >
            <h2>
              Indicadores de aprovechamiento
            </h2>

            <p>
              Porcentaje de registros de consumo
              y desperdicio en el período
              seleccionado.
            </p>

            {totalMovimientos === 0 ? (
              <p className="summary-empty">
                Aún no hay movimientos para
                calcular los porcentajes.
              </p>
            ) : (
              <>
                <div className="summary-efficiency-stats">
                  <div>
                    <span>
                      🍽️ Movimientos de consumo
                    </span>

                    <strong className="summary-efficiency-consumed">
                      {porcentajeConsumo.toFixed(1)}%
                    </strong>
                  </div>

                  <div>
                    <span>
                      🗑️ Movimientos de desperdicio
                    </span>

                    <strong className="summary-efficiency-wasted">
                      {porcentajeDesperdicio.toFixed(1)}%
                    </strong>
                  </div>
                </div>

                <div
                  className="summary-efficiency-bar"
                  role="img"
                  aria-label={`Consumo: ${porcentajeConsumo.toFixed(
                    1
                  )}%. Desperdicio: ${porcentajeDesperdicio.toFixed(
                    1
                  )}%.`}
                >
                  <div
                    className="summary-efficiency-bar-consumed"
                    style={{
                      width: `${porcentajeConsumo}%`,
                    }}
                  />

                  <div
                    className="summary-efficiency-bar-wasted"
                    style={{
                      width: `${porcentajeDesperdicio}%`,
                    }}
                  />
                </div>

                <small>
                  Estos porcentajes representan
                  movimientos, no cantidades de
                  alimentos.
                </small>
              </>
            )}
          </section>
        )}

        {/* ======================================
            GRÁFICAS
        ====================================== */}

        <div className="summary-charts">
            {/* GRÁFICA DE BARRAS */}

            <article className="summary-chart-card">
              <h2>Consumo y desperdicio por {agrupacionGrafica}</h2>

              <p>
                {descripcionGrafica}
              </p>

              {cargando ? (
                <div className="summary-chart-empty">Cargando movimientos...</div>
              ) : error ? (
                <div className="summary-error">{error}</div>
              ) : !hayMovimientosGrafica ? (
                <div className="summary-chart-empty">
                  No hay movimientos en el período seleccionado.
                </div>
              ) : (
                <div className="summary-chart-container">
                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >
                    <BarChart
                      data={datosGrafica}
                      margin={{
                        top: 15,
                        right: 15,
                        left: -15,
                        bottom: 5,
                      }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                      />

                      <XAxis
                        dataKey="fecha"
                        minTickGap={20}
                        tick={{
                          fontSize: 12,
                        }}
                      />

                      <YAxis
                        allowDecimals={false}
                        tick={{
                          fontSize: 12,
                        }}
                      />

                      <Tooltip formatter={(valor, nombre) => [`${valor} movimientos`, nombre]} />
                      <Legend />

                      <Bar
                        dataKey="consumidos"
                        name="Consumidos"
                        fill={COLORES.consumed}
                        radius={[5, 5, 0, 0]}
                        maxBarSize={45}
                      />

                      <Bar
                        dataKey="desperdiciados"
                        name="Desperdiciados"
                        fill={COLORES.wasted}
                        radius={[5, 5, 0, 0]}
                        maxBarSize={45}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              <small className="summary-chart-note">
                Eje horizontal: períodos agrupados por {agrupacionGrafica}. Eje vertical: número de movimientos.
                Las barras verdes indican consumo y las rojas desperdicio.
                Esta gráfica se ajusta al período seleccionado y cuenta movimientos, no cantidades de alimentos.
              </small>
            </article>
            <article className="summary-chart-card">
              <h2>Estado actual de tu despensa</h2>
              <p>Productos agrupados por su estado de caducidad y disponibilidad.</p>
              {cargandoProductos ? (
                <div className="summary-chart-empty">Cargando productos...</div>
              ) : errorProductos ? (
                <div className="summary-error">{errorProductos}</div>
              ) : productos.length === 0 ? (
                <div className="summary-chart-empty">No hay productos registrados.</div>
              ) : (
                <div className="summary-expiration-list">
                  {estadosCaducidad.map((estado) => (
                    <div key={estado.nivel}>
                      <div className="summary-expiration-row">
                        <strong>{estado.nombre}</strong>
                        <span>{estado.cantidad} {estado.cantidad === 1 ? "producto" : "productos"}</span>
                      </div>
                      <div className="summary-expiration-track" aria-hidden="true">
                        <div className="summary-expiration-fill" style={{ width: `${estado.cantidad / maximoEstado * 100}%`, backgroundColor: estado.color }} />
                      </div>
                    </div>
                  ))}
                  <div className="summary-expiration-row summary-expiration-total">
                    <strong>Total de productos registrados</strong><strong>{productos.length}</strong>
                  </div>
                </div>
              )}
              <small className="summary-chart-note">
                Las barras comparan el número de productos por estado; no suman sus cantidades.
                Revisa los productos próximos a caducar y críticos. Los caducados requieren revisión.
                Los agotados no tienen existencias. El filtro de período no afecta esta gráfica.
              </small>
            </article>
          </div>

        {/* ======================================
            PRODUCTOS CON MAYOR DESPERDICIO
        ====================================== */}

        {!cargando && !error && (
          <section
            className="summary-top-waste"
            aria-label="Productos con mayor desperdicio"
          >
            <h2>
              🗑️ Productos con mayor desperdicio
            </h2>

            <p>
              Productos ordenados por número de
              registros de desperdicio. Se
              muestran hasta cinco.
            </p>

            {productosMasDesperdiciados.length === 0 ? (
              <p className="summary-empty">
                Aún no hay desperdicios registrados
                en este período.
              </p>
            ) : (
              <div className="summary-top-waste-list">
                {productosMasDesperdiciados.map(
                  (producto) => (
                    <div
                      className="summary-top-waste-item"
                      key={producto.nombre.toLocaleLowerCase(
                        "es-MX"
                      )}
                    >
                      <div className="summary-top-waste-row">
                        <strong>
                          {producto.nombre}
                        </strong>

                        <span>
                          {producto.registros}{" "}
                          {producto.registros === 1
                            ? "registro"
                            : "registros"}
                        </span>
                      </div>

                      <div
                        className="summary-top-waste-track"
                        aria-hidden="true"
                      >
                        <div
                          className="summary-top-waste-fill"
                          style={{
                            width: `${
                              (producto.registros /
                                maximoDesperdicios) *
                              100
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  )
                )}
              </div>
            )}

            <small>
              La barra más larga corresponde al producto con más registros de desperdicio. Este ranking cuenta movimientos, no suma cantidades ni compara unidades.
            </small>
          </section>
        )}

        {/* ======================================
            HISTORIAL DE MOVIMIENTOS
        ====================================== */}

        <div className="summary-history">
          <h2>Historial de movimientos</h2>

          {/* EXPORTAR CSV */}

          <div className="summary-export">
            <button
              type="button"
              onClick={exportarHistorialCSV}
              disabled={
                cargando ||
                Boolean(error) ||
                movimientosFiltrados.length === 0
              }
            >
              📥 Exportar historial CSV
            </button>
          </div>

          {/* FILTROS */}

          <div
            className="summary-filters"
            role="group"
            aria-label="Filtrar movimientos"
          >
            <button
              type="button"
              className={
                filtro === "todos" ? "active" : ""
              }
              aria-pressed={filtro === "todos"}
              onClick={() => setFiltro("todos")}
            >
              Todos
            </button>

            <button
              type="button"
              className={
                filtro === "consumed"
                  ? "active"
                  : ""
              }
              aria-pressed={filtro === "consumed"}
              onClick={() => setFiltro("consumed")}
            >
              🍽️ Consumidos
            </button>

            <button
              type="button"
              className={
                filtro === "wasted" ? "active" : ""
              }
              aria-pressed={filtro === "wasted"}
              onClick={() => setFiltro("wasted")}
            >
              🗑️ Desperdiciados
            </button>
          </div>

          {/* ESTADO DE CARGA */}

          {cargando && (
            <p>Cargando historial...</p>
          )}

          {/* ERROR */}

          {!cargando && error && (
            <p
              role="alert"
              className="summary-error"
            >
              ❌ {error}
            </p>
          )}

          {/* SIN MOVIMIENTOS */}

          {!cargando &&
            !error &&
            movimientosPeriodo.length === 0 && (
              <p className="summary-empty">
                No hay movimientos registrados
                en el período seleccionado.
              </p>
            )}

          {/* FILTRO SIN RESULTADOS */}

          {!cargando &&
            !error &&
            movimientosPeriodo.length > 0 &&
            movimientosFiltrados.length === 0 && (
              <p className="summary-empty">
                No hay movimientos registrados
                para el filtro seleccionado.
              </p>
            )}

          {/* TABLA DE MOVIMIENTOS */}

          {!cargando &&
            !error &&
            movimientosFiltrados.length > 0 && (
              <div className="summary-table-container">
                <table className="summary-table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Producto</th>
                      <th>Tipo</th>
                      <th>Cantidad</th>
                      <th>Unidad</th>
                    </tr>
                  </thead>

                  <tbody>
                    {movimientosFiltrados.map(
                      (movimiento) => (
                        <tr key={movimiento.id}>
                          <td>
                            {formatearFecha(
                              movimiento.created_at
                            )}
                          </td>

                          <td>
                            {movimiento.product_name}
                          </td>

                          <td>
                            <span
                              className={
                                movimiento.movement_type ===
                                "consumed"
                                  ? "summary-type-consumed"
                                  : "summary-type-wasted"
                              }
                            >
                              {movimiento.movement_type ===
                              "consumed"
                                ? "🍽️ Consumido"
                                : "🗑️ Desperdiciado"}
                            </span>
                          </td>

                          <td>
                            {movimiento.quantity}
                          </td>

                          <td>
                            {movimiento.unit}
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            )}
        </div>

        {/* ======================================
            HISTORIAL DE ACTIVIDAD
        ====================================== */}

        <section
          className="summary-history summary-audit"
          aria-label="Historial de actividad"
        >
          <h2>📝 Historial de actividad</h2>

          <p>
            Consulta las ediciones y eliminaciones
            realizadas en tu despensa. Estas
            acciones no se cuentan como consumo
            ni desperdicio.
          </p>

          {/* FILTROS DE AUDITORÍA */}

          <div
            className="summary-filters"
            role="group"
            aria-label="Filtrar historial de actividad"
          >
            <button
              type="button"
              className={
                filtroAuditoria === "todos"
                  ? "active"
                  : ""
              }
              aria-pressed={
                filtroAuditoria === "todos"
              }
              onClick={() =>
                setFiltroAuditoria("todos")
              }
            >
              Todas
            </button>

            <button
              type="button"
              className={
                filtroAuditoria === "updated"
                  ? "active"
                  : ""
              }
              aria-pressed={
                filtroAuditoria === "updated"
              }
              onClick={() =>
                setFiltroAuditoria("updated")
              }
            >
              ✏️ Ediciones
            </button>

            <button
              type="button"
              className={
                filtroAuditoria === "deleted"
                  ? "active"
                  : ""
              }
              aria-pressed={
                filtroAuditoria === "deleted"
              }
              onClick={() =>
                setFiltroAuditoria("deleted")
              }
            >
              🗑️ Eliminaciones
            </button>
          </div>

          {/* ESTADO DE CARGA */}

          {cargandoAuditoria && (
            <p>
              Cargando historial de actividad...
            </p>
          )}

          {/* ERROR DE AUDITORÍA */}

          {!cargandoAuditoria && errorAuditoria && (
            <p
              role="alert"
              className="summary-error"
            >
              ❌ {errorAuditoria}
            </p>
          )}

          {/* SIN ACTIVIDADES */}

          {!cargandoAuditoria &&
            !errorAuditoria &&
            auditoriaFiltrada.length === 0 && (
              <p className="summary-empty">
                No hay actividades registradas
                para los filtros seleccionados.
              </p>
            )}

          {/* ======================================
              TABLA DE AUDITORÍA CON DETALLES
          ====================================== */}

          {!cargandoAuditoria &&
            !errorAuditoria &&
            auditoriaFiltrada.length > 0 && (
              <div className="summary-table-container">
                <table className="summary-table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Producto</th>
                      <th>Acción</th>
                      <th>Detalles</th>
                    </tr>
                  </thead>

                  <tbody>
                    {auditoriaFiltrada.map((registro) => {
                      const abierto =
                        detalleAbierto === registro.id;

                      const cambios =
                        obtenerCambiosAuditoria(registro);

                      return (
                        <Fragment key={registro.id}>
                          <tr>
                            <td>
                              {formatearFecha(
                                registro.created_at
                              )}
                            </td>

                            <td>
                              {registro.product_name ||
                                "Producto sin nombre"}
                            </td>

                            <td>
                              <span
                                className={
                                  registro.action_type ===
                                  "updated"
                                    ? "summary-audit-updated"
                                    : "summary-audit-deleted"
                                }
                              >
                                {registro.action_type ===
                                "updated"
                                  ? "✏️ Editado"
                                  : "🗑️ Eliminado"}
                              </span>
                            </td>

                            <td>
                              <button
                                type="button"
                                className="summary-audit-detail-button"
                                aria-expanded={abierto}
                                onClick={() =>
                                  alternarDetalle(
                                    registro.id
                                  )
                                }
                              >
                                {abierto
                                  ? "Ocultar detalles"
                                  : "Ver detalles"}
                              </button>
                            </td>
                          </tr>

                          {/* DETALLES EXPANDIBLES */}

                          {abierto && (
                            <tr className="summary-audit-detail-row">
                              <td colSpan={4}>
                                <div className="summary-audit-detail-content">
                                  <h3>
                                    {registro.action_type ===
                                    "updated"
                                      ? "Cambios realizados"
                                      : "Información del producto eliminado"}
                                  </h3>

                                  {cambios.length === 0 ? (
                                    <p>
                                      No se detectaron
                                      cambios en los
                                      campos mostrados.
                                    </p>
                                  ) : (
                                    <div className="summary-audit-detail-scroll">
                                      <table className="summary-audit-comparison">
                                        <thead>
                                          <tr>
                                            <th>Campo</th>

                                            <th>
                                              {registro.action_type ===
                                              "deleted"
                                                ? "Información anterior"
                                                : "Antes"}
                                            </th>

                                            {registro.action_type ===
                                              "updated" && (
                                              <th>
                                                Después
                                              </th>
                                            )}
                                          </tr>
                                        </thead>

                                        <tbody>
                                          {cambios.map(
                                            (cambio) => (
                                              <tr
                                                key={
                                                  cambio.clave
                                                }
                                              >
                                                <td>
                                                  {
                                                    cambio.etiqueta
                                                  }
                                                </td>

                                                <td>
                                                  {
                                                    cambio.anterior
                                                  }
                                                </td>

                                                {registro.action_type ===
                                                  "updated" && (
                                                  <td>
                                                    {
                                                      cambio.nuevo
                                                    }
                                                  </td>
                                                )}
                                              </tr>
                                            )
                                          )}
                                        </tbody>
                                      </table>
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
        </section>
      </section>
    </AppLayout>
  );
}

export default Summary;
