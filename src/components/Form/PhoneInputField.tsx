"use client";

import PhoneInput from "react-phone-number-input";

import FormFieldProps from "@/types/FormFieldProps";

import "@/styles/PhoneInputField.scss";

const PhoneInputField: React.FC<FormFieldProps> = ({
  field,
  label,
  className = "",
}) => {
  return (
    <label className="label">
      {label}
      <PhoneInput
        defaultCountry="RU"
        countries={["RU"]}
        addInternationalOption={false}
        international
        withCountryCallingCode
        className={className}
        value={field.value || undefined}
        onChange={(value) => field.onChange(value || "")}
        onBlur={field.onBlur}
        name={field.name}
      />
    </label>
  );
};

export default PhoneInputField;
