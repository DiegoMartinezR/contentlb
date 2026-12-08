import React, { useState, useMemo } from "react";

/**
 * Componente tipo tags / select2 multiple para atributos de tipo texto y número.
 * Permite agregar múltiples valores y los almacena como un string separado por guiones (" - ").
 */
const AttributeMultiValueInput = ({
    value = "",
    onChange,
    type = "text",
    placeholder = "Escribe un valor y presiona Enter...",
    unit = "",
    disabled = false,
}) => {
    const [inputValue, setInputValue] = useState("");

    // Obtener los valores individuales dividiendo por guión "-"
    const values = useMemo(() => {
        if (!value || typeof value !== "string") return [];
        return value
            .split("-")
            .map((v) => v.trim())
            .filter(Boolean);
    }, [value]);

    const addTag = (textToAdd) => {
        const raw = (textToAdd !== undefined ? textToAdd : inputValue).trim();
        if (!raw) return;

        // Validar número si el tipo es number
        if (type === "number" && isNaN(Number(raw))) {
            return;
        }

        // Si el texto pegado o escrito contiene guiones, separar cada uno
        const tokens = raw.includes("-")
            ? raw.split("-").map((t) => t.trim()).filter(Boolean)
            : [raw];

        const nextValues = [...values];
        tokens.forEach((tok) => {
            if (!nextValues.includes(tok)) {
                if (type !== "number" || !isNaN(Number(tok))) {
                    nextValues.push(tok);
                }
            }
        });

        onChange(nextValues.join(" - "));
        setInputValue("");
    };

    const removeTag = (indexToRemove) => {
        const nextValues = values.filter((_, idx) => idx !== indexToRemove);
        onChange(nextValues.join(" - "));
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" || e.key === "," || e.key === "-") {
            e.preventDefault();
            addTag();
        } else if (e.key === "Backspace" && !inputValue && values.length > 0) {
            e.preventDefault();
            removeTag(values.length - 1);
        }
    };

    const handlePaste = (e) => {
        const pasted = e.clipboardData.getData("text");
        if (pasted && (pasted.includes("-") || pasted.includes(",") || pasted.includes("\n"))) {
            e.preventDefault();
            const tokens = pasted
                .split(/[-,\n]/)
                .map((t) => t.trim())
                .filter(Boolean);
            const nextValues = [...values];
            tokens.forEach((tok) => {
                if (!nextValues.includes(tok)) {
                    if (type !== "number" || !isNaN(Number(tok))) {
                        nextValues.push(tok);
                    }
                }
            });
            onChange(nextValues.join(" - "));
        }
    };

    const isNumber = type === "number";

    return (
        <div>
            <div
                className="form-control d-flex flex-wrap align-items-center gap-1 p-1 bg-white"
                style={{
                    minHeight: "38px",
                    borderRadius: "8px",
                    borderColor: "#ced4da",
                    cursor: disabled ? "not-allowed" : "text",
                }}
                onClick={(e) => {
                    const input = e.currentTarget.querySelector("input");
                    if (input) input.focus();
                }}
            >
                {values.map((val, idx) => (
                    <span
                        key={idx}
                        className="badge d-inline-flex align-items-center gap-1 px-2 py-1 shadow-xs"
                        style={{
                            backgroundColor: isNumber ? "#ecfdf5" : "#eff6ff",
                            color: isNumber ? "#065f46" : "#1e40af",
                            border: `1px solid ${isNumber ? "#a7f3d0" : "#bfdbfe"}`,
                            borderRadius: "16px",
                            fontSize: "0.8rem",
                            fontWeight: "500",
                        }}
                    >
                        <span>
                            {val}
                            {unit ? ` ${unit}` : ""}
                        </span>
                        {!disabled && (
                            <button
                                type="button"
                                className="btn-close p-0 ms-1"
                                style={{
                                    fontSize: "0.55rem",
                                    cursor: "pointer",
                                }}
                                onClick={(ev) => {
                                    ev.stopPropagation();
                                    removeTag(idx);
                                }}
                                aria-label="Eliminar"
                            />
                        )}
                    </span>
                ))}
                <input
                    type={isNumber ? "number" : "text"}
                    className="border-0 bg-transparent flex-grow-1 p-0 px-1"
                    style={{
                        outline: "none",
                        minWidth: "130px",
                        fontSize: "0.88rem",
                        boxShadow: "none",
                    }}
                    placeholder={
                        values.length === 0
                            ? placeholder
                            : "Escribe otro valor y Enter..."
                    }
                    value={inputValue}
                    disabled={disabled}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onPaste={handlePaste}
                    onBlur={() => {
                        if (inputValue.trim()) {
                            addTag();
                        }
                    }}
                />
                {inputValue.trim() && (
                    <button
                        type="button"
                        className="btn btn-xs btn-primary rounded-circle d-flex align-items-center justify-content-center me-1"
                        style={{ width: "22px", height: "22px", padding: 0 }}
                        onClick={(ev) => {
                            ev.stopPropagation();
                            addTag();
                        }}
                        title="Agregar valor"
                    >
                        <i className="fas fa-plus" style={{ fontSize: "10px" }} />
                    </button>
                )}
            </div>
            <small
                className="text-muted d-block mt-1"
                style={{ fontSize: "0.72rem" }}
            >
                <i className="fas fa-info-circle me-1"></i>
                Puedes agregar múltiples valores escribiendo y presionando <b>Enter</b> o separando por <b>guion (-)</b>.
            </small>
        </div>
    );
};

export default AttributeMultiValueInput;

