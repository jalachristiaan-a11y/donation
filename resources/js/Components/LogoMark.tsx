import logoSrc from '../../images/threadshare-logo.png';

interface LogoMarkProps {
    className?: string;
}

export default function LogoMark({ className = '' }: LogoMarkProps) {
    return (
        <img
            src={logoSrc}
            alt=""
            aria-hidden="true"
            className={`object-contain ${className}`}
        />
    );
}
