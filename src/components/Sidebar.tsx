import React from 'react';
import { Map, BarChart3, Table, HelpCircle, Layers, Upload, ChevronLeft, ChevronRight, PanelLeftClose, PanelLeftOpen } from 'lucide-react';

export type DashboardTab = 'map' | 'analytics' | 'table' | 'upload' | 'qgis-guide';

interface SidebarProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  visibleLayerCount: number;
  isAdmin?: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  visibleLayerCount,
  isAdmin = false,
  isCollapsed = false,
  onToggleCollapse
}) => {
  const tabs = [
    { id: 'map' as DashboardTab, label: 'Peta Spasial GIS', icon: Map, badge: `${visibleLayerCount} Layer` },
    { id: 'upload' as DashboardTab, label: 'Upload File Spatial', icon: Upload, badge: !isAdmin ? 'Admin' : undefined },
    { id: 'analytics' as DashboardTab, label: 'Analisis & Statistik', icon: BarChart3 },
    { id: 'table' as DashboardTab, label: 'Tabel Atribut Bidang', icon: Table },
    { id: 'qgis-guide' as DashboardTab, label: 'Panduan qgis2web', icon: HelpCircle }
  ];

  return (
    <aside
      className={`bg-slate-900 border-r border-slate-800 shrink-0 flex sm:flex-col justify-between p-2.5 gap-2 shadow-2xl z-20 transition-all duration-300 ${
        isCollapsed ? 'w-full sm:w-16' : 'w-full sm:w-64'
      }`}
    >
      <div className="flex sm:flex-col gap-2 w-full overflow-x-auto sm:overflow-visible">
        {/* Top Header with Collapse Toggle */}
        <div className={`hidden sm:flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'} pb-2 border-b border-slate-800/80`}>
          {!isCollapsed && (
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">
              Navigasi GIS
            </span>
          )}
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={isCollapsed ? "Buka Panel Samping (Expand Sidebar)" : "Ciutkan Panel Samping (Collapse Sidebar)"}
              className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                isCollapsed
                  ? 'bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Navigation Tabs */}
        <nav className="flex sm:flex-col gap-1.5 w-full">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                title={tab.label}
                className={`flex items-center transition-all shrink-0 cursor-pointer ${
                  isCollapsed
                    ? 'justify-center w-10 h-10 mx-auto rounded-xl relative'
                    : 'gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold'
                } ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/50'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />

                {!isCollapsed && (
                  <>
                    <span className="truncate">{tab.label}</span>
                    {tab.badge && (
                      <span
                        className={`ml-auto text-[10px] font-mono px-2 py-0.5 rounded-full ${
                          isActive ? 'bg-emerald-700 text-emerald-100' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </>
                )}

                {/* Badge indicator when collapsed */}
                {isCollapsed && tab.badge && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-slate-900" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom QGIS Info card */}
      {!isCollapsed ? (
        <div className="hidden sm:block bg-slate-950 border border-slate-800/80 p-3 rounded-xl text-xs space-y-1.5">
          <div className="flex items-center gap-2 text-emerald-400 font-bold">
            <Layers className="w-4 h-4 shrink-0" />
            <span className="truncate">Format QGIS qgis2web</span>
          </div>
          <p className="text-[10px] text-slate-400 leading-relaxed">
            Mendukung ekspor lapisan vector shapefile/GeoJSON dari QGIS 3.x.
          </p>
        </div>
      ) : (
        <div className="hidden sm:flex justify-center pt-2 border-t border-slate-800/80">
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Buka Panel Samping"
            className="p-2 text-slate-500 hover:text-emerald-400 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </aside>
  );
};

