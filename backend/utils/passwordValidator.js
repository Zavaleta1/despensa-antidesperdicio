// ==========================================
// CONFIGURACIÓN DE CONTRASEÑAS
// ==========================================

const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_BYTES = 72;

// ==========================================
// VALIDAR CONTRASEÑA
// ==========================================

function validarPassword(password) {
  const errores = [];

  if (typeof password !== "string" || !password) {
    return {
      valida: false,
      errores: ["La contraseña es obligatoria"],
    };
  }

  // Longitud mínima
  if (Array.from(password).length < MIN_PASSWORD_LENGTH) {
    errores.push(
      `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`
    );
  }

  // Límite de bcrypt
 if (Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
  errores.push(
    "La contraseña es demasiado larga. Introduce una más corta."
  );
}

  // Letra mayúscula
  if (!/\p{Lu}/u.test(password)) {
    errores.push(
      "Debe incluir al menos una letra mayúscula"
    );
  }

  // Letra minúscula
  if (!/\p{Ll}/u.test(password)) {
    errores.push(
      "Debe incluir al menos una letra minúscula"
    );
  }

  // Número
  if (!/[0-9]/.test(password)) {
    errores.push(
      "Debe incluir al menos un número"
    );
  }

  // Carácter especial
  if (!/[\p{P}\p{S}]/u.test(password)) {
    errores.push(
      "Debe incluir al menos un carácter especial"
    );
  }

  return {
    valida: errores.length === 0,
    errores,
  };
}

// ==========================================
// EXPORTACIONES
// ==========================================

module.exports = {
  validarPassword,
  MIN_PASSWORD_LENGTH,
  MAX_PASSWORD_BYTES,
};