import { getInitials } from "@/lib/utils";

interface AvatarProps {
  src?: string | null;
  name: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
  isVerified?: boolean;
}

const sizes = {
  xs: "w-7 h-7 text-xs",
  sm: "w-9 h-9 text-sm",
  md: "w-11 h-11 text-base",
  lg: "w-16 h-16 text-xl",
  xl: "w-24 h-24 text-3xl",
};

export function Avatar({ src, name, size = "md", className = "", isVerified }: AvatarProps) {
  return (
    <div className={`relative flex-shrink-0 ${className}`}>
      <div className={`${sizes[size]} rounded-full overflow-hidden bg-muted flex items-center justify-center font-semibold text-muted-foreground`}>
        {src ? (
          <img src={src} alt={name} className="w-full h-full object-cover" />
        ) : (
          <span className="gradient-text font-bold">{getInitials(name)}</span>
        )}
      </div>
      {isVerified && (
        <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center text-[8px] text-white font-bold"
          style={{ background: "linear-gradient(135deg, #ff2020, #00c8ff)", boxShadow: "0 0 6px rgba(0,200,255,0.5)" }}>✓</span>
      )}
    </div>
  );
}
