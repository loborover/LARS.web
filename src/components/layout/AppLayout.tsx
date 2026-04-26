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
  Home
} from 'lucide-react';

export function AppLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [isAutoReportOpen, setIsAutoReportOpen] = useState(true);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleAutoReport = () => setIsAutoReportOpen(!isAutoReportOpen);

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-gray-900 text-white">
        <div className="p-4 text-xl font-bold border-b border-gray-800">LARS Platform</div>
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <Link to="/dashboard" className="flex items-center space-x-2 p-2 rounded hover:bg-gray-800">
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </Link>
          
          <div>
            <button 
              onClick={toggleAutoReport}
              className="flex items-center justify-between w-full p-2 rounded hover:bg-gray-800"
            >
              <div className="flex items-center space-x-2">
                <FileText size={18} />
                <span>AutoReport</span>
              </div>
              {isAutoReportOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
            
            {isAutoReportOpen && (
              <div className="pl-6 mt-1 space-y-1">
                <Link to="/bom" className="block p-2 rounded hover:bg-gray-800 text-sm">BOM (자재명세서)</Link>
                <Link to="/dp" className="block p-2 rounded hover:bg-gray-800 text-sm">Daily Plan (일일생산계획)</Link>
                <Link to="/pl" className="block p-2 rounded hover:bg-gray-800 text-sm">Part List (소요자재목록)</Link>
                <Link to="/items" className="block p-2 rounded hover:bg-gray-800 text-sm">Item Master (품목마스터)</Link>
                <Link to="/psi" className="block p-2 rounded hover:bg-gray-800 text-sm">PSI (수급현황)</Link>
              </div>
            )}
          </div>

          <Link to="/efficiency" className="flex items-center space-x-2 p-2 rounded hover:bg-gray-800">
            <BarChart3 size={18} />
            <span>물류효율표</span>
          </Link>
          <Link to="/wip" className="flex items-center space-x-2 p-2 rounded hover:bg-gray-800">
            <Layers size={18} />
            <span>표준재공표</span>
          </Link>
          <Link to="/import" className="flex items-center space-x-2 p-2 rounded hover:bg-gray-800">
            <Upload size={18} />
            <span>Import</span>
          </Link>
          <Link to="/ai" className="flex items-center space-x-2 p-2 rounded hover:bg-gray-800">
            <Bot size={18} />
            <span>AI 어시스턴트</span>
          </Link>
          <Link to="/tickets" className="flex items-center space-x-2 p-2 rounded hover:bg-gray-800">
            <Ticket size={18} />
            <span>티켓 관리</span>
          </Link>
          {user?.role === 'admin' && (
            <Link to="/admin" className="flex items-center space-x-2 p-2 rounded hover:bg-gray-800">
              <Settings size={18} />
              <span>관리자</span>
            </Link>
          )}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="bg-white shadow-sm h-16 flex items-center justify-between px-6 shrink-0">
          <div className="md:hidden font-bold">LARS</div>
          <div className="flex-1"></div>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600">
              {user?.display_name} ({user?.role})
            </span>
            <button 
              onClick={handleLogout}
              className="text-sm px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded text-gray-700"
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