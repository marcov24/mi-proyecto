import React from "react";

interface NumberInputProps {
  title?: string;
  value: number;
  onChange: (newValue: number) => void;
  min?: number;
  max?: number;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  unit?: string;
}

export const NumberInput: React.FC<NumberInputProps> = ({
  title,
  value,
  onChange,
  min = 0,
  max = 99999,
  placeholder = `${min}-${max}`,
  disabled = false,
  className = "",
  unit = "",
}) => {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] text-left leading-none text-zinc-500 select-none">
        {title}
      </span>
      <div className={`h-7 relative ${className}`}>
        <b className="absolute top-1/2 right-2 -translate-y-1/2 text-[11px] text-zinc-400 select-none">{unit}</b>
        <input
          type="number"
          defaultValue={value}
          placeholder={placeholder}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              const val = parseFloat((e.target as HTMLInputElement).value);
              if (!isNaN(val) && val >= min && val <= max) {
                onChange(val);
              } else {
                (e.target as HTMLInputElement).value = value.toString();
              }
            }
          }}
          disabled={disabled}
          className="w-full h-7 px-2 py-0.5 bg-white border border-zinc-300 rounded-lg text-[11px] font-medium focus:border-blue-500 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed pr-8 appearance-none [-moz-appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-inner-spin-button]:m-0"
        />
      </div>
    </div>
  );
};
