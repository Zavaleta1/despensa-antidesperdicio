
import { useState } from "react";
import { registrarUsuario } from "../services/authService";

import PasswordRequirements, {
  passwordEsValida,
} from "../components/PasswordRequirements";

import "../styles/auth.css";

function Register({ onRegistroExitoso, onIrALogin }) {
  // ==========================================
  // ESTADOS
  // ==========================================

  const [formulario, setFormulario] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState("");
  const [mostrarPassword, setMostrarPassword] =
    useState(false);

  const passwordValida = passwordEsValida(
    formulario.password
  );

  // ==========================================
  // ACTUALIZAR CAMPOS
  // ==========================================

  const cambiarCampo = (evento) => {
    const { name, value } = evento.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value,
    }));

    setError("");
  };

  // ==========================================
  // REGISTRAR USUARIO
  // ==========================================

  const enviarFormulario = async (evento) => {
    evento.preventDefault();

    setError("");

    if (procesando) {
      return;
    }

    if (!passwordValida) {
      setError(
        "Tu contraseña debe cumplir todos los requisitos de seguridad."
      );

      return;
    }

    setProcesando(true);

    try {
      await registrarUsuario(formulario);

      onRegistroExitoso();
    } catch (error) {
      console.error("Error al registrar usuario:", error);

      setError(
        error.message ||
          "No fue posible crear tu cuenta. Inténtalo nuevamente."
      );
    } finally {
      setProcesando(false);
    }
  };

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">🥫</div>

        <h1>Despensa Antidesperdicio</h1>

        <p className="auth-description">
          Crea tu cuenta para organizar tus alimentos,
          controlar sus fechas de caducidad y reducir
          el desperdicio en casa.
        </p>

        <h2>Crear cuenta</h2>

        <form onSubmit={enviarFormulario}>
          {/* NOMBRE */}

          <div className="auth-field">
            <label htmlFor="name">
              Nombre
            </label>

            <input
              id="name"
              type="text"
              name="name"
              value={formulario.name}
              onChange={cambiarCampo}
              placeholder="Escribe tu nombre"
              autoComplete="name"
              required
            />

            <small className="auth-field-help">
              Es el nombre que aparecerá en tu perfil
              y dentro de la aplicación.
            </small>
          </div>

          {/* CORREO ELECTRÓNICO */}

          <div className="auth-field">
            <label htmlFor="email">
              Correo electrónico
            </label>

            <input
              id="email"
              type="email"
              name="email"
              value={formulario.email}
              onChange={cambiarCampo}
              placeholder="correo@ejemplo.com"
              autoComplete="email"
              required
            />

            <small className="auth-field-help">
              Lo utilizarás para iniciar sesión,
              recuperar tu contraseña y recibir
              avisos de vencimiento si los habilitas.
            </small>
          </div>

          {/* CONTRASEÑA */}

          <div className="auth-field">
            <label htmlFor="password">
              Contraseña
            </label>

            <div className="auth-password-wrapper">
              <input
                id="password"
                type={
                  mostrarPassword
                    ? "text"
                    : "password"
                }
                name="password"
                value={formulario.password}
                onChange={cambiarCampo}
                placeholder="Crea una contraseña segura"
                autoComplete="new-password"
                aria-describedby="register-password-help"
                required
              />

              <button
                type="button"
                className="auth-password-toggle"
                onClick={() =>
                  setMostrarPassword((anterior) => !anterior)
                }
                aria-label={
                  mostrarPassword
                    ? "Ocultar contraseña"
                    : "Mostrar contraseña"
                }
                aria-controls="password"
                title={
                  mostrarPassword
                    ? "Ocultar contraseña"
                    : "Mostrar contraseña"
                }
              >
                {mostrarPassword ? (
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M3 3l18 18" />

                    <path d="M10.6 10.7a2 2 0 0 0 2.7 2.7" />

                    <path d="M9.9 5.2A11 11 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.8" />

                    <path d="M6.2 6.2C3.5 8.1 2 12 2 12s4 7 10 7a10 10 0 0 0 5-1.4" />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" />

                    <circle
                      cx="12"
                      cy="12"
                      r="3"
                    />
                  </svg>
                )}
              </button>
            </div>

            <small
              id="register-password-help"
              className="auth-field-help"
            >
              Utiliza una contraseña única que no
              hayas utilizado en otras aplicaciones.
            </small>

            <PasswordRequirements
              password={formulario.password}
            />
          </div>

          {/* MENSAJE DE ERROR */}

          {error && (
            <div
              className="auth-error"
              role="alert"
            >
              ❌ {error}
            </div>
          )}

          {/* BOTÓN DE REGISTRO */}

          <button
            className="auth-primary-button"
            type="submit"
            disabled={
              procesando || !passwordValida
            }
          >
            {procesando
              ? "Creando cuenta..."
              : "Crear cuenta"}
          </button>

          {!passwordValida && (
            <p className="auth-submit-help">
              El botón se habilitará cuando tu
              contraseña cumpla todos los requisitos.
            </p>
          )}
        </form>

        <p className="auth-change">
          ¿Ya tienes una cuenta?{" "}

          <button
            type="button"
            className="auth-link"
            onClick={onIrALogin}
          >
            Iniciar sesión
          </button>
        </p>
      </div>
    </div>
  );
}

export default Register;
