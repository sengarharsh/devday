import { useEffect, useId, useRef } from "react";

const Modal = ({
  isOpen,
  onClose,
  title,
  size = "md",
  disabled = false,
  children,
  footer,
}) => {
  const titleId = useId();
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const disabledRef = useRef(disabled);

  useEffect(() => {
    onCloseRef.current = onClose;
    disabledRef.current = disabled;
  });

  useEffect(() => {
    if (!isOpen) return undefined;

    previousFocusRef.current = document.activeElement;

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !disabledRef.current && onCloseRef.current) {
        onCloseRef.current();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (
        previousFocusRef.current &&
        typeof previousFocusRef.current.focus === "function"
      ) {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const sizeClass =
    size === "xl"
      ? "is-xl"
      : size === "lg"
      ? "is-lg"
      : size === "sm"
      ? "is-sm"
      : "";

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && !disabled && onClose) {
      onClose();
    }
  };

  return (
    <div
      className="dd-modal-backdrop"
      role="presentation"
      onClick={handleBackdropClick}
    >
      <div
        className={`dd-modal-dialog ${sizeClass}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="dd-modal-header">
          <h2 id={titleId} className="dd-modal-title">
            {title}
          </h2>
          <button
            type="button"
            className="btn-close"
            aria-label="Close dialog"
            onClick={onClose}
            disabled={disabled}
          />
        </div>
        {footer !== undefined ? (
          <>
            <div className="dd-modal-body">{children}</div>
            <div className="dd-modal-footer">{footer}</div>
          </>
        ) : (
          children
        )}
      </div>
    </div>
  );
};

export default Modal;
