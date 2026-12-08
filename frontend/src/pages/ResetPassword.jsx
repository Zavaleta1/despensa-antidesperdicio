import { useState } from "react";
import PasswordRequirements, {
  passwordEsValida,
} from "../components/PasswordRequirements";
import "../styles/resetPassword.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

function PasswordField({ id, label, value, onChange, disabled, describedBy }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="reset-password-field">
      <label htmlFor={id}>{label}</label>
      <div className="reset-password-input-row">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete="new-password"
          aria-describedby={describedBy}
          required
          disabled={disabled}
        />
        <button
          type="button"
          className="reset-password-toggle"
          aria-label={`${visible ? "Ocultar" : "Mostrar"} ${label.toLowerCase()}`}
          aria-controls={id}
          onClick={() => setVisible(!visible)}
          disabled={disabled}
        >
          {visible ? "Ocultar" : "Mostrar"}
        </button>
      </div>
    </div>
  );
}

function ResetPassword({ onVolverLogin }) {
  const [token] = useState(() => new URLSearchParams(window.location.search).get("token") || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState(false);

  const tokenValido = /^[a-f0-9]{64}$/i.test(token);
  const coinciden = password === confirmPassword;
  const puedeEnviar = tokenValido && passwordEsValida(password) && coinciden && !cargando;

  async function manejarSubmit(event) {
    event.preventDefault();
    if (cargando) return;
    setError("");

    if (!tokenValido) {
      setError("El enlace de recuperación no es válido.");
      return;
    }
    if (!password || !confirmPassword) {
      setError("Completa ambos campos.");
      return;
    }
    if (!passwordEsValida(password)) {
      setError("La contraseña debe cumplir todos los requisitos de seguridad.");
      return;
    }
    if (!coinciden) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setCargando(true);
    try {
      const respuesta = await fetch(`${API_URL}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const datos = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) {
        throw new Error(datos.message || "No se pudo restablecer la contraseña. Solicita un nuevo enlace si el anterior caducó.");
      }
      setExito(true);
      setPassword("");
      setConfirmPassword("");
      window.history.replaceState({}, "", "/reset-password");
    } catch (error) {
      setError(error instanceof TypeError
        ? "No se pudo conectar con el servidor. Comprueba tu conexión e inténtalo nuevamente."
        : error.message || "Ocurrió un error al restablecer la contraseña.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="reset-password-page">
      <section className="reset-password-card">
        <div className="reset-password-logo" aria-hidden="true">🌿</div>
        <h1>Despensa Antidesperdicio</h1>
        <p className="reset-password-subtitle">Recuperación de contraseña</p>

        {exito ? (
          <div className="reset-password-success" role="status">
            <div className="reset-password-icon" aria-hidden="true">✓</div>
            <h2>¡Contraseña actualizada!</h2>
            <p>Tu contraseña se restableció correctamente. Ya puedes iniciar sesión con tu nueva contraseña.</p>
            <button type="button" className="reset-password-button" onClick={onVolverLogin}>Ir a iniciar sesión</button>
          </div>
        ) : !tokenValido ? (
          <div className="reset-password-invalid">
            <h2>Enlace no válido</h2>
            <p>El enlace está incompleto o no tiene un formato válido. Solicita un nuevo correo de recuperación.</p>
            <button type="button" className="reset-password-button" onClick={onVolverLogin}>Volver al inicio de sesión</button>
          </div>
        ) : (
          <>
            <h2>Crear nueva contraseña</h2>
            <p className="reset-password-description">Elige una nueva contraseña que cumpla los requisitos de seguridad para recuperar el acceso a tu cuenta.</p>
            <form onSubmit={manejarSubmit} aria-busy={cargando}>
              <PasswordField id="password" label="Nueva contraseña" value={password} disabled={cargando} describedBy="reset-password-requirements" onChange={(value) => { setPassword(value); setError(""); }} />
              <div id="reset-password-requirements" className="reset-password-requirements">
                <PasswordRequirements password={password} />
              </div>
              <PasswordField id="confirmPassword" label="Confirmar nueva contraseña" value={confirmPassword} disabled={cargando} describedBy="reset-password-match" onChange={(value) => { setConfirmPassword(value); setError(""); }} />
              <div id="reset-password-match" role="status">
                {confirmPassword && (
                  <p className={`reset-password-match ${coinciden ? "valid" : "invalid"}`}>
                    {coinciden ? "✓ Las contraseñas coinciden." : "Las contraseñas no coinciden."}
                  </p>
                )}
              </div>
              {error && <div className="reset-password-error" role="alert">{error}</div>}
              <button type="submit" className="reset-password-button" disabled={!puedeEnviar}>
                {cargando ? "Actualizando contraseña..." : "Restablecer contraseña"}
              </button>
            </form>
            <p className="reset-password-footer">El enlace caduca en 30 minutos y solo puede utilizarse una vez.</p>
            <button type="button" className="reset-password-back" onClick={onVolverLogin} disabled={cargando}>Volver al inicio de sesión</button>
          </>
        )}
      </section>
    </main>
  );
}

export default ResetPassword;
