import { ButtonHTMLAttributes } from 'react';

export default function PrimaryButton({
    className = '',
    disabled,
    children,
    ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
    return (
        <button
            {...props}
            className={
                `inline-flex items-center rounded-full border border-transparent bg-[#0E4735] px-5 py-2.5 text-xs font-semibold tracking-wide text-white transition duration-150 ease-in-out hover:bg-emerald-950 focus:bg-emerald-950 focus:outline-none focus:ring-2 focus:ring-[#0E4735] focus:ring-offset-2 active:bg-emerald-950 ${
                    disabled && 'opacity-25'
                } ` + className
            }
            disabled={disabled}
        >
            {children}
        </button>
    );
}
