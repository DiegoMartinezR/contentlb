import React from "react"

const InputFormGroup = ({ col, label, eRef, type = 'text', placeholder, required = false, disabled = false, readOnly = false, value, defaultValue, min, max, step, onChange, hidden }) => {
  const isControlled = value !== undefined && typeof onChange === 'function';

  return (
    <div className={`form-group ${col || ''} mb-2`} hidden={hidden}>
      <label htmlFor='' className="mb-1 form-label">
        {label} {required && <b className="text-danger">*</b>}
      </label>
      <input
        ref={eRef}
        type={type}
        className='form-control'
        placeholder={placeholder}
        required={required && !hidden}
        disabled={disabled}
        readOnly={readOnly}
        step={step}
        min={min}
        max={max}
        onChange={onChange}
        {...(isControlled ? { value: value ?? '' } : { defaultValue: defaultValue ?? value ?? '' })}
      />
    </div>
  );
};

export default InputFormGroup
