import { GraduationCap } from "lucide-react";
import { Link } from "react-router-dom";

const Logo = ({ to = "/", subtitle, size = "md", className = "" }) => {
  const isSmall = size === "sm";

  return (
    <Link to={to} className={`flex items-center gap-2.5 ${className}`}>
      <div
        className={`flex shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-on-primary)] ${
          isSmall ? "h-7 w-7" : "h-9 w-9"
        }`}
      >
        <GraduationCap className={isSmall ? "h-4 w-4" : "h-5 w-5"} />
      </div>

      <div>
        <span
          className={`font-semibold tracking-tight text-[var(--color-text)] ${
            isSmall ? "text-sm" : "text-base"
          }`}
        >
          LearnAI
        </span>

        {subtitle && (
          <p className="text-[10px] uppercase tracking-wider text-[var(--color-text-faint)]">
            {subtitle}
          </p>
        )}
      </div>
    </Link>
  );
};

export default Logo;
