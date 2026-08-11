import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Sidebar, DashboardTab } from './components/Sidebar';
import { GisMap } from './components/GisMap';
import { FileUploadPanel } from './components/FileUploadPanel';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { AttributeTable } from './components/AttributeTable';
import { QgisGuideTab } from './components/QgisGuideTab';
import { FieldDetailModal } from './components/FieldDetailModal';
import { QgisImporterModal } from './components/QgisImporterModal';
import { QgisPrintLayoutModal } from './components/QgisPrintLayoutModal';
import { AdminLoginModal, AdminUser } from './components/AdminLoginModal';
import { VisitorLoginModal } from './components/VisitorLoginModal';
import { VisitorLogModal } from './components/VisitorLogModal';
import { GoogleSheetsModal } from './components/GoogleSheetsModal';
import { GitHubExportModal } from './components/GitHubExportModal';
import { initialLayers } from './data/sampleCetakSawah';
import { BasemapType, GeoJSONFeature, LayerConfig, AttributeSymbologyConfig, LabelConfig } from './types/gis';
import { VisitorUser } from './types/visitor';
import { getActiveVisitor } from './utils/visitorStorage';
import { loadSavedLayers, saveLayersToStorage, resetLayersStorage, loadDashboardConfig, saveDashboardConfig, DEFAULT_DASHBOARD_CONFIG } from './utils/storage';

export default function App() {
  const [layers, setLayers] = useState<LayerConfig[]>(initialLayers);
  const [isStorageLoaded, setIsStorageLoaded] = useState<boolean>(false);
  const [dashboardTitle, setDashboardTitle] = useState<string>(DEFAULT_DASHBOARD_CONFIG.title);
  const [dashboardSubtitle, setDashboardSubtitle] = useState<string>(DEFAULT_DASHBOARD_CONFIG.subtitle);
  const [activeTab, setActiveTab] = useState<DashboardTab>('map');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [activeBasemap, setActiveBasemap] = useState<BasemapType>('satellite');
  const [basemapOpacity, setBasemapOpacity] = useState<number>(1);
  const [selectedFeature, setSelectedFeature] = useState<GeoJSONFeature | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Load persisted spatial layers and dashboard config from IndexedDB on startup
  useEffect(() => {
    loadSavedLayers().then((savedData) => {
      if (savedData && savedData.length > 0) {
        setLayers(savedData);
      }
      setIsStorageLoaded(true);
    });

    loadDashboardConfig().then((cfg) => {
      if (cfg) {
        setDashboardTitle(cfg.title);
        setDashboardSubtitle(cfg.subtitle);
      }
    });
  }, []);

  // Update dashboard title (Admin feature)
  const handleUpdateDashboardTitle = (newTitle: string, newSubtitle: string) => {
    setDashboardTitle(newTitle);
    setDashboardSubtitle(newSubtitle);
    saveDashboardConfig({ title: newTitle, subtitle: newSubtitle });
  };

  // Automatically persist layers to IndexedDB whenever layers change
  useEffect(() => {
    if (isStorageLoaded) {
      saveLayersToStorage(layers);
    }
  }, [layers, isStorageLoaded]);

  // Admin & User Authentication State
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState<boolean>(false);

  // Visitor Authentication State
  const [visitorUser, setVisitorUser] = useState<VisitorUser | null>(null);
  const [isVisitorGateOpen, setIsVisitorGateOpen] = useState<boolean>(false);
  const [isVisitorLogsOpen, setIsVisitorLogsOpen] = useState<boolean>(false);

  // Check visitor session on startup
  useEffect(() => {
    const active = getActiveVisitor();
    if (active) {
      setVisitorUser(active);
    } else {
      setIsVisitorGateOpen(true);
    }
  }, []);

  // Visitor login / registration success
  const handleVisitorSuccess = (visitor: VisitorUser) => {
    setVisitorUser(visitor);
    setIsVisitorGateOpen(false);
  };

  // Modals
  const [isQgisImporterOpen, setIsQgisImporterOpen] = useState<boolean>(false);
  const [isPrintLayoutOpen, setIsPrintLayoutOpen] = useState<boolean>(false);
  const [isGoogleSheetsOpen, setIsGoogleSheetsOpen] = useState<boolean>(false);
  const [isGitHubModalOpen, setIsGitHubModalOpen] = useState<boolean>(false);

  // Admin login success
  const handleAdminLoginSuccess = (user: AdminUser) => {
    setAdminUser(user);
    setIsAdmin(true);
    setIsAdminLoginOpen(false);
    setIsVisitorGateOpen(false);
  };

  // Logout Admin
  const handleLogoutAdmin = () => {
    setIsAdmin(false);
    setAdminUser(null);
  };

  // Add new imported/uploaded layer
  const handleAddLayer = (newLayer: LayerConfig) => {
    setLayers((prev) => [newLayer, ...prev]);
  };

  // Delete layer
  const handleDeleteLayer = (layerId: string) => {
    setLayers((prev) => prev.filter((l) => l.id !== layerId));
    if (selectedFeature && selectedFeature.properties?.layerId === layerId) {
      setSelectedFeature(null);
    }
  };

  // Reset all layers back to initial sample layers
  const handleResetLayers = async () => {
    const resetted = await resetLayersStorage();
    setLayers(resetted);
  };

  // Replace layer
  const handleReplaceLayer = (layerId: string, newLayer: LayerConfig) => {
    setLayers((prev) => prev.map((l) => (l.id === layerId ? newLayer : l)));
  };

  // Update Layer Color / Symbology
  const handleUpdateLayerColor = (layerId: string, color: string) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === layerId ? { ...l, color, fillColor: color } : l))
    );
  };

  // Update Layer Attribute Symbology
  const handleUpdateLayerSymbology = (layerId: string, symbology: AttributeSymbologyConfig | undefined) => {
    setLayers((prev) => {
      const updated = prev.map((l) => (l.id === layerId ? { ...l, attributeSymbology: symbology } : l));
      saveLayersToStorage(updated);
      return updated;
    });
  };

  // Update Layer Label Configuration
  const handleUpdateLayerLabelConfig = (layerId: string, labelConfig: LabelConfig | undefined) => {
    setLayers((prev) => {
      const updated = prev.map((l) => (l.id === layerId ? { ...l, labelConfig } : l));
      saveLayersToStorage(updated);
      return updated;
    });
  };

  // Update Layer Opacity
  const handleUpdateLayerOpacity = (layerId: string, opacity: number) => {
    setLayers((prev) => {
      const updated = prev.map((l) => (l.id === layerId ? { ...l, opacity } : l));
      saveLayersToStorage(updated);
      return updated;
    });
  };

  // Reorder Layers (Drag and Drop in Legend)
  const handleReorderLayers = (reordered: LayerConfig[]) => {
    setLayers(reordered);
    saveLayersToStorage(reordered);
  };

  // Update Feature Properties
  const handleUpdateFeatureProperties = (featureId: string, updatedProps: Record<string, any>) => {
    setLayers((prev) =>
      prev.map((layer) => ({
        ...layer,
        geoJsonData: {
          ...layer.geoJsonData,
          features: layer.geoJsonData.features.map((feat) => {
            if (feat.id === featureId || feat.properties.id === featureId || feat.properties.nib === featureId) {
              return {
                ...feat,
                properties: { ...feat.properties, ...updatedProps }
              };
            }
            return feat;
          })
        }
      }))
    );

    if (selectedFeature) {
      setSelectedFeature((prev) =>
        prev
          ? {
              ...prev,
              properties: { ...prev.properties, ...updatedProps }
            }
          : null
      );
    }
  };

  // Safe Select Feature (only if parent layer is currently visible)
  const handleSelectFeature = (feature: GeoJSONFeature | null) => {
    if (!feature) {
      setSelectedFeature(null);
      return;
    }
    const isParentVisible = layers.some(
      (layer) =>
        layer.visible &&
        layer.geoJsonData?.features?.some(
          (f) => f.id === feature.id || f.properties?.id === feature.properties?.id
        )
    );
    if (isParentVisible) {
      setSelectedFeature(feature);
    } else {
      setSelectedFeature(null);
    }
  };

  // Toggle all sample layers show/hide
  const handleToggleAllSampleLayers = (show: boolean) => {
    setLayers((prev) =>
      prev.map((l) =>
        l.isSample || ['layer-cetak-sawah', 'layer-saluran-irigasi', 'layer-pompanisasi'].includes(l.id)
          ? { ...l, visible: show }
          : l
      )
    );
  };

  // Toggle layer visibility
  const handleToggleLayer = (layerId: string) => {
    setLayers((prev) => {
      const nextLayers = prev.map((l) => (l.id === layerId ? { ...l, visible: !l.visible } : l));
      const targetLayer = nextLayers.find((l) => l.id === layerId);
      if (targetLayer && !targetLayer.visible && selectedFeature) {
        const belongsToLayer = targetLayer.geoJsonData?.features?.some(
          (f) => f.id === selectedFeature.id || f.properties?.id === selectedFeature.properties?.id
        );
        if (belongsToLayer) {
          setSelectedFeature(null);
        }
      }
      return nextLayers;
    });
  };

  // Calculate totals across visible polygon layers
  const visibleLayers = layers.filter((l) => l.visible);
  const totalFeatureCount = visibleLayers.reduce((acc, l) => acc + l.featureCount, 0);
  const totalHa = visibleLayers.reduce((acc, l) => acc + l.totalAreaHa, 0);

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 font-sans overflow-hidden">
      {/* Top Navigation Header */}
      <Navbar
        onOpenQgisImporter={() => setIsQgisImporterOpen(true)}
        onOpenPrintLayout={() => setIsPrintLayoutOpen(true)}
        onOpenGoogleSheets={() => setIsGoogleSheetsOpen(true)}
        onOpenGitHubModal={() => setIsGitHubModalOpen(true)}
        onSearchField={setSearchQuery}
        searchQuery={searchQuery}
        totalHa={totalHa}
        featureCount={totalFeatureCount}
        isAdmin={isAdmin}
        adminUser={adminUser}
        visitorUser={visitorUser}
        onOpenAdminLogin={() => setIsAdminLoginOpen(true)}
        onLogoutAdmin={handleLogoutAdmin}
        onOpenVisitorGate={() => setIsVisitorGateOpen(true)}
        onOpenVisitorLogs={() => setIsVisitorLogsOpen(true)}
        dashboardTitle={dashboardTitle}
        dashboardSubtitle={dashboardSubtitle}
        onUpdateDashboardTitle={handleUpdateDashboardTitle}
      />

      {/* Main Layout Area */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Sidebar Navigation */}
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          visibleLayerCount={visibleLayers.length}
          isAdmin={isAdmin}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
        />

        {/* Dynamic Workspace Container */}
        <main className="flex-1 h-full w-full relative overflow-hidden bg-slate-950">
          {activeTab === 'map' && (
            <GisMap
              layers={layers}
              activeBasemap={activeBasemap}
              onSelectBasemap={setActiveBasemap}
              basemapOpacity={basemapOpacity}
              onUpdateBasemapOpacity={setBasemapOpacity}
              onSelectFeature={handleSelectFeature}
              selectedFeatureId={selectedFeature?.properties?.id || null}
              onToggleLayer={handleToggleLayer}
              onOpenUpload={() => setActiveTab('upload')}
              isAdmin={isAdmin}
              onDeleteLayer={handleDeleteLayer}
              onUpdateLayerColor={handleUpdateLayerColor}
              onUpdateLayerSymbology={handleUpdateLayerSymbology}
              onUpdateLayerLabelConfig={handleUpdateLayerLabelConfig}
              onUpdateLayerOpacity={handleUpdateLayerOpacity}
              onReorderLayers={handleReorderLayers}
            />
          )}

          {activeTab === 'upload' && (
            <div className="h-full overflow-y-auto bg-slate-950">
              <FileUploadPanel
                layers={layers}
                onAddLayer={handleAddLayer}
                onReplaceLayer={handleReplaceLayer}
                onDeleteLayer={handleDeleteLayer}
                onResetLayers={handleResetLayers}
                onToggleLayer={handleToggleLayer}
                onToggleAllSampleLayers={handleToggleAllSampleLayers}
                onNavigateToMap={() => setActiveTab('map')}
                isAdmin={isAdmin}
                onOpenAdminLogin={() => setIsAdminLoginOpen(true)}
              />
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="h-full overflow-y-auto bg-slate-950">
              <AnalyticsPanel layers={layers} />
            </div>
          )}

          {activeTab === 'table' && (
            <div className="h-full overflow-y-auto bg-slate-950">
              <AttributeTable
                layers={layers}
                onSelectFeature={(feat) => {
                  handleSelectFeature(feat);
                  setActiveTab('map');
                }}
                selectedFeatureId={selectedFeature?.properties?.id || null}
              />
            </div>
          )}

          {activeTab === 'qgis-guide' && (
            <div className="h-full overflow-y-auto bg-slate-950">
              <QgisGuideTab onOpenImporter={() => setIsQgisImporterOpen(true)} />
            </div>
          )}
        </main>
      </div>

      {/* Feature Detail Modal / Dossier */}
      {selectedFeature && (
        <FieldDetailModal
          feature={selectedFeature}
          onClose={() => setSelectedFeature(null)}
          isAdmin={isAdmin}
          onUpdateFeatureProperties={handleUpdateFeatureProperties}
        />
      )}

      {/* QGIS qgis2web Importer Modal */}
      <QgisImporterModal
        isOpen={isQgisImporterOpen}
        onClose={() => setIsQgisImporterOpen(false)}
        onAddLayer={handleAddLayer}
        isAdmin={isAdmin}
        onOpenAdminLogin={() => setIsAdminLoginOpen(true)}
      />

      {/* Admin Account Login Modal */}
      <AdminLoginModal
        isOpen={isAdminLoginOpen}
        onClose={() => setIsAdminLoginOpen(false)}
        onLoginSuccess={handleAdminLoginSuccess}
      />

      {/* QGIS Print Layout Export Modal */}
      <QgisPrintLayoutModal
        isOpen={isPrintLayoutOpen}
        onClose={() => setIsPrintLayoutOpen(false)}
        layers={layers}
        activeBasemap={activeBasemap}
        basemapOpacity={basemapOpacity}
        onUpdateBasemapOpacity={setBasemapOpacity}
        onUpdateLayerOpacity={handleUpdateLayerOpacity}
        totalHa={totalHa}
        featureCount={totalFeatureCount}
      />

      {/* Mandatory Visitor Registration Gate Modal */}
      <VisitorLoginModal
        isOpen={isVisitorGateOpen && !isAdmin}
        onSuccess={handleVisitorSuccess}
        onOpenAdminLogin={() => {
          setIsVisitorGateOpen(false);
          setIsAdminLoginOpen(true);
        }}
      />

      {/* Visitor Logs Viewer Modal */}
      <VisitorLogModal
        isOpen={isVisitorLogsOpen}
        onClose={() => setIsVisitorLogsOpen(false)}
        currentVisitor={visitorUser}
        isAdmin={isAdmin}
      />

      {/* Google Sheets Integration Modal */}
      <GoogleSheetsModal
        isOpen={isGoogleSheetsOpen}
        onClose={() => setIsGoogleSheetsOpen(false)}
        layers={layers}
        isAdmin={isAdmin}
        onOpenAdminLogin={() => setIsAdminLoginOpen(true)}
      />

      {/* GitHub GeoJSON Export & Import Modal */}
      <GitHubExportModal
        isOpen={isGitHubModalOpen}
        onClose={() => setIsGitHubModalOpen(false)}
        layers={layers}
        isAdmin={isAdmin}
        onImportFromGitHubUrl={(name, geojson) => {
          const totalHa = geojson.features.reduce((acc: number, f: any) => acc + (f.properties?.luas_ha || 0), 0);
          const newLayer: LayerConfig = {
            id: `github-${Date.now()}`,
            name,
            visible: true,
            color: '#10b981',
            fillColor: '#10b981',
            opacity: 0.9,
            fillOpacity: 0.6,
            type: 'polygon',
            qgisSource: 'Diimpor dari GitHub URL',
            featureCount: geojson.features.length,
            totalAreaHa: totalHa,
            geoJsonData: geojson
          };
          handleAddLayer(newLayer);
        }}
      />
    </div>
  );
}
