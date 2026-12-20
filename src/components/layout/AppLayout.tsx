import { useState } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth';
import { 
  LayoutDashboard, 
  FileText, 
  ClipboardList, 
  Package, 
  RefreshCw, 
  BarChart3, 
  Layers, 
  Upload, 
  Bot, 
  Ticket, 
  Settings,
  ChevronDown,
  ChevronRight,
  Home,
  PanelLeftClose,
  PanelLeft,
  List,
  Truck,
  Factory,
  MapPin,
  Route,
} from 'lucide-react';
import { BackgroundMonitor } from '../BackgroundMonitor';
import { SidebarLink } from '../SidebarLink';
import { SystemStatusBar } from '../SystemStatusBar';
import React from 'react';

export function AppLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [isAutoReportOpen, setIsAutoReportOpen] = useState(true);
  const [isLogisticsOpen, setIsLogisticsOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('sidebar_collapsed') === 'true';
  });

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleSidebar = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem('sidebar_collapsed', String(next));
  };

  const toggleAutoReport = () => setIsAutoReportOpen(!isAutoReportOpen);

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar for Desktop */}
      <aside className={`hidden md:flex flex-col bg-gray-900 text-white transition-all duration-200 ${
        collapsed ? 'w-16' : 'w-64'
      }`}>
        {/* 사이드바 헤더 */}
        <div className={`flex items-center border-b border-gray-800 shrink-0 ${
          collapsed ? 'justify-center p-3' : 'justify-between p-4'
        }`}>
          {!collapsed && <span className="text-xl font-bold truncate tracking-tighter">LARS Platform</span>}
          <button
            onClick={toggleSidebar}
            className="p-1.5 rounded hover:bg-gray-700 text-gray-400 hover:text-white transition-colors shrink-0"
            title={collapsed ? '메뉴 펼치기' : '메뉴 접기'}
          >
            {collapsed ? <PanelLeft size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        <nav className="flex-1 p-2 space-y-1 overflow-y-auto overflow-x-hidden">
          <SidebarLink to="/dashboard" icon={LayoutDashboard} label="Dashboard" collapsed={collapsed} />
          
          {/* AutoReport 섹션 */}
          {!collapsed ? (
            <div>
              <button 
                onClick={toggleAutoReport}
                className="flex items-center justify-between w-full p-2 rounded hover:bg-gray-800 text-gray-400 hover:text-white transition-colors"
              >
                <div className="flex items-center space-x-2">
                  <FileText size={18} />
                  <span className="text-sm">AutoReport</span>
                </div>
                {isAutoReportOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>
              
              {isAutoReportOpen && (
                <div className="space-y-1 mt-1">
                  <SidebarLink to="/bom"        icon={FileText}      label="BOM"         collapsed={false} indent />
                  <SidebarLink to="/dp"         icon={ClipboardList} label="Daily Plan"  collapsed={false} indent />
                  <SidebarLink to="/pl"         icon={List}          label="Part List"   collapsed={false} indent />
                  <SidebarLink to="/items"      icon={Package}       label="Item Master" collapsed={false} indent />
                  <SidebarLink to="/psi"        icon={RefreshCw}     label="PSI"         collapsed={false} indent />
                  <SidebarLink to="/efficiency" icon={BarChart3}     label="물류효율표"  collapsed={false} indent />
                  <SidebarLink to="/wip"        icon={Layers}        label="표준재공표"  collapsed={false} indent />
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1">
              <div className="border-t border-gray-700 my-1" />
              <SidebarLink to="/bom"        icon={FileText}      label="BOM"         collapsed={true} />
              <SidebarLink to="/dp"         icon={ClipboardList} label="Daily Plan"  collapsed={true} />
              <SidebarLink to="/pl"         icon={List}          label="Part List"   collapsed={true} />
              <SidebarLink to="/items"      icon={Package}       label="Item Master" collapsed={true} />
              <SidebarLink to="/psi"        icon={RefreshCw}     label="PSI"         collapsed={true} />
              <SidebarLink to="/efficiency" icon={BarChart3}     label="물류효율표"  collapsed={true} />
              <SidebarLink to="/wip"        icon={Layers}        label="표준재공표"  collapsed={true} />
              <div className="border-t border-gray-700 my-1" />
            </div>
          )}

          {/* 물류 섹션 */}
          {!collapsed ? (
            <div>
              <button
                onClick={() => setIsLogisticsOpen(!isLogisticsOpen)}
                className="flex items-center justify-between w-full p-2 rounded hover:bg-gray-800 text-gray-400 hover:text-white transition-colors"
              >
                <div className="flex items-center space-x-2">
                  <Truck size={18} />
                  <span className="text-sm">물류</span>
                </div>
                {isLogisticsOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>
              {isLogisticsOpen && (
                <div className="space-y-1 mt-1">
                  <SidebarLink to="/logistics"           icon={Truck}    label="물류 현황"   collapsed={false} indent />
                  <SidebarLink to="/logistics/plant"     icon={Factory}  label="공장 지도"   collapsed={false} indent />
                  <SidebarLink to="/logistics/suppliers" icon={MapPin}   label="협력사 지도" collapsed={false} indent />
                  <SidebarLink to="/logistics/tracking"  icon={Route}    label="이동이력"    collapsed={false} indent />
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1">
              <div className="border-t border-gray-700 my-1" />
              <SidebarLink to="/logistics"           icon={Truck}   label="물류"        collapsed={true} />
              <SidebarLink to="/logistics/plant"     icon={Factory} label="공장 지도"   collapsed={true} />
              <SidebarLink to="/logistics/suppliers" icon={MapPin}  label="협력사 지도" collapsed={true} />
              <SidebarLink to="/logistics/tracking"  icon={Route}   label="이동이력"    collapsed={true} />
              <div className="border-t border-gray-700 my-1" />
            </div>
          )}

          <SidebarLink to="/import"     icon={Upload}    label="Import"     collapsed={collapsed} />
          <SidebarLink to="/ai"         icon={Bot}       label="AI 어시스턴트" collapsed={collapsed} />
          <SidebarLink to="/tickets"    icon={Ticket}    label="티켓 관리"  collapsed={collapsed} />
          
          {user?.role === 'admin' && (
            <SidebarLink to="/admin" icon={Settings} label="관리자" collapsed={collapsed} />
          )}
        </nav>
        <BackgroundMonitor />
        <SystemStatusBar collapsed={collapsed} />
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="bg-white shadow-sm h-16 flex items-center justify-between px-6 shrink-0">
          <div className="md:hidden font-bold text-gray-800">LARS</div>
          <div className="flex-1"></div>
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600 transition-colors group"
            >
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm group-hover:bg-blue-200 transition-colors">
                {user?.display_name?.[0]?.toUpperCase() ?? 'U'}
              </div>
              <div className="hidden md:flex flex-col items-start leading-tight">
                <span className="font-semibold text-gray-800 text-sm">{user?.display_name}</span>
                <span className="text-[10px] text-gray-400 uppercase font-bold tracking-tighter">{user?.role}</span>
              </div>
            </button>
            <div className="h-6 w-px bg-gray-200 mx-2"></div>
            <button 
              onClick={handleLogout}
              className="text-xs font-bold px-3 py-1.5 border border-gray-200 hover:border-gray-300 hover:bg-gray-50 rounded-md text-gray-600 transition-all"
            >
              로그아웃
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>

      {/* Bottom Tab Bar for Mobile */}
      <nav className="md:hidden bg-gray-900 text-white flex justify-around p-2 shrink-0">
        <Link to="/dashboard" className="flex flex-col items-center p-1">
          <Home size={20} />
          <span className="text-[10px]">홈</span>
        </Link>
        <Link to="/bom" className="flex flex-col items-center p-1">
          <FileText size={20} />
          <span className="text-[10px]">BOM</span>
        </Link>
        <Link to="/dp" className="flex flex-col items-center p-1">
          <ClipboardList size={20} />
          <span className="text-[10px]">생산계획</span>
        </Link>
        <Link to="/items" className="flex flex-col items-center p-1">
          <Package size={20} />
          <span className="text-[10px]">품목</span>
        </Link>
        <Link to="/psi" className="flex flex-col items-center p-1">
          <RefreshCw size={20} />
          <span className="text-[10px]">수급</span>
        </Link>
      </nav>
    </div>
  );
}
