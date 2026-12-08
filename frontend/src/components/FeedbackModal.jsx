import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import "../styles/feedback-modal.css";

export default function FeedbackModal({ titulo, mensaje, producto, aviso, tipo = "success", onCerrar, onOtro }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);
  return createPortal(
    <dialog ref={ref} className="feedback-dialog" aria-labelledby="feedback-title" aria-describedby="feedback-message" onCancel={e => { e.preventDefault(); onCerrar(); }}>
      <div className={`feedback-symbol ${tipo}`} aria-hidden="true">{tipo === "error" ? "!" : "✓"}</div>
      <h2 id="feedback-title">{titulo}</h2>
      <p id="feedback-message">{mensaje}</p>
      {producto && <div className="feedback-product">
        <strong>{producto.name}</strong>
        <span>Cantidad: {producto.quantity} {producto.unit}</span>
        {producto.expiration_date && <span>Caducidad: {String(producto.expiration_date).slice(0,10).split('-').reverse().join('/')}</span>}
      </div>}
      {aviso && <p className="feedback-warning" role="status">{aviso}</p>}
      <button type="button" className="feedback-primary" onClick={onCerrar} autoFocus>Aceptar</button>
      {onOtro && <button type="button" className="feedback-secondary" onClick={onOtro}>Agregar otro producto</button>}
    </dialog>, document.body
  );
}
