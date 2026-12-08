
import {
  useEffect,
  useMemo,
  useState,
} from "react";

import AppLayout from "../components/layout/AppLayout";

import DashboardHero from "../components/dashboard/DashboardHero";
import PantryOverview from "../components/dashboard/PantryOverview";
import ExpirationTrafficLight from "../components/dashboard/ExpirationTrafficLight";
import PriorityProducts from "../components/dashboard/PriorityProducts";
import AntiWasteBanner from "../components/dashboard/AntiWasteBanner";

import {
  obtenerProductos,
} from "../services/productService";

import "../styles/dashboard.css";

function Dashboard({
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
  const [productos, setProductos] =
    useState([]);

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState("");

  // ==========================================
  // CARGAR PRODUCTOS
  // ==========================================

  useEffect(() => {
    const cargarProductos = async () => {
      try {
        setCargando(true);
        setError("");

        const datos =
          await obtenerProductos(token);

        setProductos(datos);
      } catch (error) {
        console.error(
          "Error al cargar el Dashboard:",
          error
        );

        if (error.status === 401) {
          onLogout();
          return;
        }

        setError(
          error.message ||
            "No se pudo cargar la información."
        );
      } finally {
        setCargando(false);
      }
    };

    cargarProductos();
  }, [token, onLogout]);

    // ==========================================
  // ESTADÍSTICAS
  // ==========================================

  const estadisticas = useMemo(() => {
    // Productos con existencias disponibles
    const productosActivos = productos.filter(
      (producto) =>
        Number(producto.quantity) > 0
    );

    // Productos sin existencias
    const productosAgotados = productos.filter(
      (producto) =>
        Number(producto.quantity) <= 0
    );

    const categorias = new Set(
      productosActivos.map(
        (producto) => producto.category_id
      )
    );

    const ubicaciones = new Set(
      productosActivos
        .map((producto) => producto.location)
        .filter(Boolean)
    );

    // Contabilizar únicamente productos disponibles
    const contarNivel = (nivel) =>
      productosActivos.filter(
        (producto) =>
          producto.expiration_level === nivel
      ).length;

    const caducados = contarNivel("caducado");
    const criticos = contarNivel("critico");
    const proximos = contarNivel("proximo");
    const atencion = contarNivel("atencion");
    const vigentes = contarNivel("vigente");

    const agotados = productosAgotados.length;

    return {
      total: productosActivos.length,
      categorias: categorias.size,
      ubicaciones: ubicaciones.size,

      caducados,
      criticos,
      proximos,
      atencion,
      vigentes,
      agotados,

      urgentes: caducados + criticos,
    };
  }, [productos]);

  // ==========================================
  // PRODUCTOS PRIORITARIOS
  // ==========================================

  const productosPrioritarios = useMemo(() => {
    const prioridad = {
      caducado: 0,
      critico: 1,
      proximo: 2,
      atencion: 3,
    };

    return productos
      .filter((producto) => {
        const estadosPrioritarios = [
          "caducado",
          "critico",
          "proximo",
          "atencion",
        ];

        const tienePrioridad =
          estadosPrioritarios.includes(
            producto.expiration_level
          );

        const tieneExistencias =
          Number(producto.quantity) > 0;

        return (
          tienePrioridad &&
          tieneExistencias
        );
      })
      .sort((a, b) => {
        const prioridadA =
          prioridad[a.expiration_level];

        const prioridadB =
          prioridad[b.expiration_level];

        if (prioridadA !== prioridadB) {
          return prioridadA - prioridadB;
        }

        return (
          (a.days_remaining ?? 99999) -
          (b.days_remaining ?? 99999)
        );
      });
  }, [productos]);

  // ==========================================
  // NAVEGACIÓN
  // ==========================================

  const irADespensa = () => {
    onCambiarPagina("pantry");
  };

  const irAProducto = (producto) => {
    onCambiarPagina("pantry", producto.id);
  };

  const irARecetas = () => {
    onCambiarPagina("recipes");
  };

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <AppLayout
      usuario={usuario}
      fotoPerfilUrl={fotoPerfilUrl}
      paginaActual="dashboard"
      titulo="Inicio"

      onCambiarPagina={onCambiarPagina}
      onLogout={onLogout}

      notificaciones={notificaciones}
      cargandoNotificaciones={
        cargandoNotificaciones
      }
      onRecargarNotificaciones={
        onRecargarNotificaciones
      }
      onNotificacionLeida={
        onNotificacionLeida
      }
      onMarcarTodasLeidas={
        onMarcarTodasLeidas
      }
    >
      <DashboardHero
        usuario={usuario}
        onAgregarProducto={irADespensa}
      />

      {/* CARGANDO */}

      {cargando && (
        <div className="dashboard-state">
          <span>⏳</span>

          <p>
            Cargando tu despensa...
          </p>
        </div>
      )}

      {/* ERROR */}

      {!cargando && error && (
        <div className="dashboard-state dashboard-error">
          <span>!</span>

          <h3>
            No pudimos cargar el resumen
          </h3>

          <p>{error}</p>
        </div>
      )}

      {/* CONTENIDO */}

      {!cargando && !error && (
        <>
          <PantryOverview
            estadisticas={estadisticas}
          />

          <ExpirationTrafficLight
            estadisticas={estadisticas}
            onVerDespensa={irADespensa}
          />

          <PriorityProducts
            productos={productosPrioritarios}
            onVerDespensa={irAProducto}
          />

          <AntiWasteBanner
            onVerRecetas={irARecetas}
          />
        </>
      )}
    </AppLayout>
  );
}

export default Dashboard;
