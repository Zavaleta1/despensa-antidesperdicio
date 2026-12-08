
import "../styles/passwordRequirements.css";

// ==========================================
// CONFIGURACIÓN
// ==========================================

const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_BYTES = 72;

// ==========================================
// VALIDAR LONGITUD INTERNA
// ==========================================

function passwordSuperaLimite(password = "") {
  const bytes = new TextEncoder().encode(password).length;

  return bytes > MAX_PASSWORD_BYTES;
}

// ==========================================
// REQUISITOS VISIBLES DE CONTRASEÑA
// ==========================================

export function obtenerRequisitosPassword(password = "") {
  const longitud = Array.from(password).length;

  return [
    {
      id: "length",
      texto: "Al menos 12 caracteres",
      cumplido: longitud >= MIN_PASSWORD_LENGTH,
    },
    {
      id: "uppercase",
      texto: "Al menos una letra mayúscula (A-Z)",
      cumplido: /\p{Lu}/u.test(password),
    },
    {
      id: "lowercase",
      texto: "Al menos una letra minúscula (a-z)",
      cumplido: /\p{Ll}/u.test(password),
    },
    {
      id: "number",
      texto: "Al menos un número (0-9)",
      cumplido: /[0-9]/.test(password),
    },
    {
      id: "special",
      texto: "Al menos un carácter especial (@, #, $, !)",
      cumplido: /[\p{P}\p{S}]/u.test(password),
    },
  ];
}

// ==========================================
// COMPROBAR TODOS LOS REQUISITOS
// ==========================================

export function passwordEsValida(password = "") {
  const requisitosCumplidos =
    obtenerRequisitosPassword(password).every(
      (requisito) => requisito.cumplido
    );

  return (
    requisitosCumplidos &&
    !passwordSuperaLimite(password)
  );
}

// ==========================================
// COMPONENTE VISUAL
// ==========================================

function PasswordRequirements({ password = "" }) {
  const requisitos = obtenerRequisitosPassword(password);

  const cumplidos = requisitos.filter(
    (requisito) => requisito.cumplido
  ).length;

  const total = requisitos.length;

  const porcentaje = (cumplidos / total) * 100;

  const superaLimite = passwordSuperaLimite(password);

  const completa = passwordEsValida(password);

  // ==========================================
  // NIVEL DE PROGRESO
  // ==========================================

  const obtenerNivel = () => {
    if (cumplidos === 0) return "empty";
    if (cumplidos <= 2) return "weak";
    if (cumplidos <= 3) return "medium";
    if (!completa) return "almost";

    return "complete";
  };

  // ==========================================
  // MENSAJE DE VALIDACIÓN
  // ==========================================

  const obtenerMensaje = () => {
    if (superaLimite) {
      return "La contraseña es demasiado larga. Introduce una más corta.";
    }

    if (completa) {
      return "✓ Tu contraseña cumple todos los requisitos.";
    }

    return "Completa todos los requisitos para continuar.";
  };

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <div className="password-requirements">
      <div className="password-requirements-header">
        <strong>Requisitos de seguridad</strong>

        <span>
          {cumplidos} de {total}
        </span>
      </div>

      <div
        className="password-progress"
        role="progressbar"
        aria-label="Requisitos de contraseña cumplidos"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={cumplidos}
      >
        <div
          className={`password-progress-fill ${obtenerNivel()}`}
          style={{ width: `${porcentaje}%` }}
        />
      </div>

      <p className="password-requirements-description">
        Para proteger tu cuenta, tu contraseña debe
        cumplir las siguientes características:
      </p>

      <ul className="password-requirements-list">
        {requisitos.map((requisito) => (
          <li
            key={requisito.id}
            className={`password-requirement ${
              requisito.cumplido ? "fulfilled" : "pending"
            }`}
          >
            <span
              className="password-requirement-icon"
              aria-hidden="true"
            >
              {requisito.cumplido ? "✓" : "○"}
            </span>

            <span>
              {requisito.texto}

              <span className="password-sr-only">
                {requisito.cumplido
                  ? ": cumplido"
                  : ": pendiente"}
              </span>
            </span>
          </li>
        ))}
      </ul>

      <p
        role="status"
        className={`password-validation-message ${
          completa ? "valid" : "invalid"
        }`}
      >
        {obtenerMensaje()}
      </p>
    </div>
  );
}

export default PasswordRequirements;
