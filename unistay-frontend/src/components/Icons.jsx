import {
  ArrowRight,
  Bookmark,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Mail,
  MapPin,
  Maximize2,
  Menu,
  MessageSquare,
  Scale,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  User,
  X,
} from "lucide-react";

export function BrandMark({ className = "h-7 w-7" }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="28" height="28" rx="8" fill="#0F766E" />
      <path
        d="M7 13.5L14 7.5L21 13.5V20.5H16.5V15.5H11.5V20.5H7V13.5Z"
        stroke="#FFFFFF"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <circle cx="20.5" cy="8" r="2" fill="#F4694C" />
    </svg>
  );
}

export function RobotIcon({ className = "h-10 w-10" }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <line x1="24" y1="5" x2="24" y2="11" stroke="#0F766E" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="24" cy="4.5" r="2.5" fill="#F4694C" />
      <rect x="9" y="11" width="30" height="22" rx="6" fill="#0F766E" />
      <rect x="13" y="15.5" width="22" height="11" rx="3" fill="#E6F4F1" />
      <circle cx="19" cy="21" r="2.2" fill="#1F2937" />
      <circle cx="29" cy="21" r="2.2" fill="#1F2937" />
      <path d="M19.5 29.5H28.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="5" y="18" width="4" height="8" rx="2" fill="#E6F4F1" stroke="#0F766E" strokeWidth="1.5" />
      <rect x="39" y="18" width="4" height="8" rx="2" fill="#E6F4F1" stroke="#0F766E" strokeWidth="1.5" />
      <path d="M15 33V39.5C15 40.6 15.9 41.5 17 41.5H31C32.1 41.5 33 40.6 33 39.5V33" fill="#E6F4F1" stroke="#0F766E" strokeWidth="1.75" strokeLinejoin="round" />
      <rect x="20" y="35.5" width="8" height="3" rx="1" fill="#F4694C" />
    </svg>
  );
}

export function PinIcon({ className = "h-4 w-4" }) {
  return <MapPin className={className} aria-hidden="true" />;
}

export function ShieldCheckIcon({ className = "h-4 w-4" }) {
  return <ShieldCheck className={className} aria-hidden="true" />;
}

export function BuildingIcon({ className = "h-4 w-4" }) {
  return <Building2 className={className} aria-hidden="true" />;
}

export function SearchIcon({ className = "h-4 w-4" }) {
  return <Search className={className} aria-hidden="true" />;
}

export function ArrowRightIcon({ className = "h-4 w-4" }) {
  return <ArrowRight className={className} aria-hidden="true" />;
}

export function CheckIcon({ className = "h-4 w-4" }) {
  return <Check className={className} aria-hidden="true" />;
}

export function UserIcon({ className = "h-4 w-4" }) {
  return <User className={className} aria-hidden="true" />;
}

export function BookmarkIcon({ className = "h-4 w-4", filled = false }) {
  return (
    <Bookmark
      className={className}
      fill={filled ? "currentColor" : "none"}
      aria-hidden="true"
    />
  );
}

export function MailIcon({ className = "h-4 w-4" }) {
  return <Mail className={className} aria-hidden="true" />;
}

export function StarIcon({ className = "h-4 w-4", filled = false }) {
  return (
    <Star
      className={className}
      fill={filled ? "currentColor" : "none"}
      aria-hidden="true"
    />
  );
}

export function ChatIcon({ className = "h-4 w-4" }) {
  return <MessageSquare className={className} aria-hidden="true" />;
}

export function FilterIcon({ className = "h-4 w-4" }) {
  return <SlidersHorizontal className={className} aria-hidden="true" />;
}

export function EyeIcon({ className = "h-4 w-4" }) {
  return <Eye className={className} aria-hidden="true" />;
}

export function EyeOffIcon({ className = "h-4 w-4" }) {
  return <EyeOff className={className} aria-hidden="true" />;
}

export function MenuIcon({ className = "h-5 w-5" }) {
  return <Menu className={className} aria-hidden="true" />;
}

export function CloseIcon({ className = "h-5 w-5" }) {
  return <X className={className} aria-hidden="true" />;
}

export function ExpandIcon({ className = "h-4 w-4" }) {
  return <Maximize2 className={className} aria-hidden="true" />;
}

export function ChevronLeftIcon({ className = "h-5 w-5" }) {
  return <ChevronLeft className={className} aria-hidden="true" />;
}

export function ChevronRightIcon({ className = "h-5 w-5" }) {
  return <ChevronRight className={className} aria-hidden="true" />;
}

export function ScaleIcon({ className = "h-4 w-4" }) {
  return <Scale className={className} aria-hidden="true" />;
}
