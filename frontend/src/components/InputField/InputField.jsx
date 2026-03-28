// InputField/InputField.jsx
import React from "react";

const InputField = ({ label, type="text", value, onChange, placeholder="", disabled=false, name }) => (
  <div>
    {label && <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor={name}>{label}</label>}
    <input
      id={name}
      name={name}
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      disabled={disabled}
      className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition"
      autoComplete="off"
    />
  </div>
);

export default InputField;
