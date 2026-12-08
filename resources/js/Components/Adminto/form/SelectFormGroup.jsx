import React, { useEffect, useRef } from "react";

const SelectFormGroup = ({
    id,
    col,
    className,
    value,
    label,
    eRef,
    required = false,
    children,
    dropdownParent,
    noMargin = false,
    multiple = false,
    disabled = false,
    onChange = () => {},
    templateResult,
    templateSelection,
    tags = false,
    minimumResultsForSearch,
    changeWith = [null],
    hidden,
    reinitOnUpdate = false,
}) => {
    if (!eRef) eRef = useRef();
    if (!id) id = `select-${crypto.randomUUID()}`;

    useEffect(() => {
        const $element = $(eRef.current);

        // If reinit is requested or changeWith has real dependencies, destroy existing instance so options re-render
        if ((reinitOnUpdate || (changeWith && changeWith.length > 0 && changeWith[0] !== null)) && $element.hasClass("select2-hidden-accessible")) {
            $element.select2("destroy");
        }

        // Always initialize/update Select2
        $element.select2({
            dropdownParent,
            templateResult,
            templateSelection,
            tags,
            minimumResultsForSearch,
        });

        // Prevent Select2 from capturing/blocking scroll in modal
        $element.off("select2:open.fixScroll").on("select2:open.fixScroll", function (e) {
            $(e.target).parents().off("scroll.select2");
            $(window).off("scroll.select2");
        });

        // Close dropdown on tag unselect to prevent dropdown from staying open and locking scroll
        $element.off("select2:unselect.fixClose").on("select2:unselect.fixClose", function () {
            setTimeout(() => {
                if ($element.data("select2")) {
                    $element.select2("close");
                }
            }, 10);
        });

        // Sync value if provided
        if (value !== undefined && value !== null) {
            if (JSON.stringify($element.val()) !== JSON.stringify(value)) {
                $element.off("change.react");
                $element.val(value).trigger("change.select2");
                $element.on("change.react", onChange);
            }
        }

        $element.off("change.react");
        $element.on("change.react", onChange);

        return () => {
            // Cleanup events if needed, but select2 might need to persist
        };
    }, [...changeWith, value, disabled, dropdownParent, children]);

    return (
        <div
            className={`form-group ${col} ${!noMargin && "mb-2"}`}
            hidden={hidden}
        >
            <label htmlFor={id} className="mb-1 form-label">
                {label} {label && required && <b className="text-danger">*</b>}
            </label>
            <select
                ref={eRef}
                id={id}
                required={required && !hidden}
                className={`form-control ${className}`}
                style={{ width: "100%" }}
                disabled={disabled}
                multiple={multiple}
                value={value}
            >
                {children}
            </select>
        </div>
    );
};

export default SelectFormGroup;
