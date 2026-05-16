import { Link, useLocation } from 'react-router-dom';
import { LucideIcon } from 'lucide-react';

interface Props {
  to: string;
  icon: LucideIcon;
  label: string;
  collapsed: boolean;
  indent?: boolean; // AutoReport 하위 메뉴
}

export function SidebarLink({ to, icon: Icon, label, collapsed, indent = false }: Props) {
  const { pathname } = useLocation();
  const isActive = pathname === to || pathname.startsWith(to + '/');

  return (
    <Link
      to={to}
      title={collapsed ? label : undefined}
      className={`flex items-center rounded transition-colors group relative ${
        collapsed
          ? 'justify-center p-2.5'
          : `p-2 space-x-2 ${indent ? 'pl-8' : ''}`
      } ${
        isActive
          ? 'bg-blue-600 text-white'
          : 'text-gray-400 hover:bg-gray-800 hover:text-white'
      }`}
    >
      <Icon size={18} className="shrink-0" />
      {!collapsed && <span className="text-sm truncate">{label}</span>}
      
      {/* Tooltip (접힘 모드) */}
      {collapsed && (
        <div className="absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-xs rounded 
                        whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none shadow-lg border border-gray-700">
          {label}
        </div>
      )}
    </Link>
  );
}
