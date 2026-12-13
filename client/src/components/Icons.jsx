// Small inline SVG icon set (stroke icons, 24px grid).
const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

export const SearchIcon = (p) => <svg {...base} {...p}><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>;
export const BagIcon = (p) => <svg {...base} {...p}><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6a3 3 0 016 0v2" /></svg>;
export const ChatIcon = (p) => <svg {...base} {...p}><path d="M4 5h16v11H9l-5 4z" /></svg>;
export const CloseIcon = (p) => <svg {...base} {...p}><path d="M6 6l12 12M18 6L6 18" /></svg>;
export const SendIcon = (p) => <svg {...base} {...p}><path d="M4 12l16-8-6 16-2-7z" /></svg>;
export const BellIcon = (p) => <svg {...base} {...p}><path d="M6 16V11a6 6 0 0112 0v5l2 2H4z" /><path d="M10 20a2 2 0 004 0" /></svg>;
export const TrashIcon = (p) => <svg {...base} {...p}><path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13" /></svg>;
export const EditIcon = (p) => <svg {...base} {...p}><path d="M4 20h4L19 9l-4-4L4 16z" /></svg>;
export const PlusIcon = (p) => <svg {...base} {...p}><path d="M12 5v14M5 12h14" /></svg>;
export const MinusIcon = (p) => <svg {...base} {...p}><path d="M5 12h14" /></svg>;
export const MenuIcon = (p) => <svg {...base} {...p}><path d="M4 7h16M4 12h16M4 17h16" /></svg>;
export const TruckIcon = (p) => <svg {...base} {...p}><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="18" r="1.8" /><circle cx="17" cy="18" r="1.8" /></svg>;
export const LeafIcon = (p) => <svg {...base} {...p}><path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15" /><path d="M5 19l8-8" /></svg>;
export const CheckIcon = (p) => <svg {...base} {...p}><path d="M5 12l5 5L20 7" /></svg>;
export const FilterIcon = (p) => <svg {...base} {...p}><path d="M4 6h16M7 12h10M10 18h4" /></svg>;

export function Stars({ value }) {
  if (!value) return <span className="stars stars--none">New</span>;
  return (
    <span className="stars" aria-label={`Rated ${value} out of 5`}>
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z" fill="currentColor" /></svg>
      {value.toFixed(1)}
    </span>
  );
}
export const UserIcon = (p) => <svg {...base} {...p}><circle cx="12" cy="8" r="4" /><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" /></svg>;
export const ShieldIcon = (p) => <svg {...base} {...p}><path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z" /><path d="M9 12l2 2 4-4" /></svg>;
export const CashIcon = (p) => <svg {...base} {...p}><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6.5 9.5v5M17.5 9.5v5" /></svg>;
export const ReturnIcon = (p) => <svg {...base} {...p}><path d="M4 9h11a5 5 0 010 10H9" /><path d="M8 5L4 9l4 4" /></svg>;
export const ArrowIcon = (p) => <svg {...base} {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
export const HeartIcon = ({ filled, ...p }) => <svg {...base} {...p}><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" fill={filled ? 'currentColor' : 'none'} /></svg>;
export const CompareIcon = (p) => <svg {...base} {...p}><path d="M8 4v16M16 4v16M4 8h4M16 16h4M4 16h4M16 8h4" /></svg>;
export const SunIcon = (p) => <svg {...base} {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>;
export const MoonIcon = (p) => <svg {...base} {...p}><path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z" /></svg>;
export const ClockIcon = (p) => <svg {...base} {...p}><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></svg>;
export const BoxIcon = (p) => <svg {...base} {...p}><path d="M4 8l8-4 8 4v8l-8 4-8-4z" /><path d="M4 8l8 4 8-4M12 12v8" /></svg>;
export const EyeIcon = (p) => <svg {...base} {...p}><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>;
export const RefreshIcon = (p) => <svg {...base} {...p}><path d="M20 11a8 8 0 10-2.3 5.7" /><path d="M20 4v7h-7" /></svg>;
export const ChevronIcon = ({ dir = 'right', ...p }) => <svg {...base} {...p} style={{ transform: dir === 'left' ? 'scaleX(-1)' : undefined }}><path d="M9 6l6 6-6 6" /></svg>;
export const HistoryIcon = (p) => <svg {...base} {...p}><path d="M4 12a8 8 0 102.3-5.7L4 8.6" /><path d="M4 4v4.6h4.6M12 8v4l3 2" /></svg>;
