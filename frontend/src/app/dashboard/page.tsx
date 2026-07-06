'use client'

import { useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Sidebar from '@/components/layout/Sidebar'
import Navbar from '@/components/layout/Navbar'
import ChatInterface from '@/components/chat/ChatInterface'
import LeafletMap from '@/components/map/LeafletMap'
import { USE_CASE_META } from '@/lib/utils'
import type { UseCase } from '@/lib/api'
import { Map, MessageSquare, Maximize2 } from 'lucide-react'

const MAP_MARKERS_BY_USECASE: Record<string, Array<{ lat: number; lng: number; label: string; severity: 'low' | 'medium' | 'high' | 'critical'; value?: number; metric_label?: string; recommended_action?: string; }>> = {
  disaster_response: [
    { lat: 13.7563, lng: 100.5018, label: 'Bangkok - Flood Risk', severity: 'high', value: 78, metric_label: 'Water Level (cm)', recommended_action: 'Pre-position sandbags' },
    { lat: 14.5995, lng: 120.9842, label: 'Manila - Typhoon Track', severity: 'critical', value: 95, metric_label: 'Wind Speed (km/h)', recommended_action: 'Evacuate coastal areas' },
    { lat: 1.3521, lng: 103.8198, label: 'Singapore - Storm Watch', severity: 'medium', value: 45, metric_label: 'Precipitation (mm)', recommended_action: 'Monitor drainage systems' },
    { lat: 3.1390, lng: 101.6869, label: 'Kuala Lumpur - Flood Watch', severity: 'medium', value: 62, metric_label: 'Rainfall (mm/h)', recommended_action: 'Alert response teams' },
    { lat: -6.2088, lng: 106.8456, label: 'Jakarta - Coastal Flood', severity: 'high', value: 81, metric_label: 'Tide Height (cm)', recommended_action: 'Activate sea wall pumps' },
    { lat: 10.7626, lng: 106.6602, label: 'Ho Chi Minh City - Storm', severity: 'high', value: 88, metric_label: 'Wind Gusts (km/h)', recommended_action: 'Secure loose structures' },
    { lat: 21.0285, lng: 105.8542, label: 'Hanoi - Heavy Rain', severity: 'medium', value: 50, metric_label: 'Rainfall (mm/h)', recommended_action: 'Clear storm drains' },
  ],
  healthcare: [
    { lat: 28.6139, lng: 77.2090, label: 'Delhi - High Outbreak Risk', severity: 'high', value: 82, metric_label: 'New Cases (24h)', recommended_action: 'Dispatch mobile clinics' },
    { lat: 19.0760, lng: 72.8777, label: 'Mumbai - Moderate Risk', severity: 'medium', value: 54, metric_label: 'Hospital Bed Use %', recommended_action: 'Monitor ICU capacity' },
    { lat: 12.9716, lng: 77.5946, label: 'Bangalore - Low Risk', severity: 'low', value: 23, metric_label: 'Infection Rate', recommended_action: 'Continue standard surveillance' },
    { lat: -6.2088, lng: 106.8456, label: 'Jakarta - Dengue Alert', severity: 'high', value: 79, metric_label: 'Reported Cases', recommended_action: 'Initiate fogging operations' },
    { lat: 35.6762, lng: 139.6503, label: 'Tokyo - Well Managed', severity: 'low', value: 12, metric_label: 'Vaccination Rate', recommended_action: 'Maintain booster campaigns' },
    { lat: 14.5995, lng: 120.9842, label: 'Manila - Cholera Warning', severity: 'critical', value: 120, metric_label: 'Active Cases', recommended_action: 'Distribute clean water kits' },
  ],
  energy: [
    { lat: 13.7563, lng: 100.5018, label: 'Bangkok - Grid Strain', severity: 'high', value: 92, metric_label: 'Load Capacity %', recommended_action: 'Activate demand response' },
    { lat: 1.3521, lng: 103.8198, label: 'Singapore - Stable', severity: 'low', value: 65, metric_label: 'Load Capacity %', recommended_action: 'Normal operations' },
    { lat: 14.5995, lng: 120.9842, label: 'Manila - Outage Risk', severity: 'critical', value: 98, metric_label: 'Substation Temp', recommended_action: 'Deploy repair crews' },
    { lat: 21.0285, lng: 105.8542, label: 'Hanoi - Peak Load', severity: 'medium', value: 85, metric_label: 'Demand (MW)', recommended_action: 'Prepare backup generators' },
    { lat: 3.1390, lng: 101.6869, label: 'Kuala Lumpur - Line Fault', severity: 'high', value: 3, metric_label: 'Active Faults', recommended_action: 'Isolate affected grid sector' },
    { lat: -6.2088, lng: 106.8456, label: 'Jakarta - Renewable Drop', severity: 'medium', value: 45, metric_label: 'Solar Output %', recommended_action: 'Ramp up gas peakers' },
  ],
  public_safety: [
    { lat: -6.2088, lng: 106.8456, label: 'Jakarta - Protest Zone', severity: 'high', value: 2000, metric_label: 'Crowd Size', recommended_action: 'Deploy crowd control units' },
    { lat: 14.5995, lng: 120.9842, label: 'Manila - Traffic Incident', severity: 'medium', value: 45, metric_label: 'Response Time (min)', recommended_action: 'Reroute traffic' },
    { lat: 13.7563, lng: 100.5018, label: 'Bangkok - High Crime Area', severity: 'high', value: 15, metric_label: 'Incidents (24h)', recommended_action: 'Increase police patrols' },
    { lat: 1.3521, lng: 103.8198, label: 'Singapore - Safe', severity: 'low', value: 2, metric_label: 'Active Reports', recommended_action: 'Standard monitoring' },
    { lat: 10.7626, lng: 106.6602, label: 'HCMC - Fire Alert', severity: 'critical', value: 3, metric_label: 'Alarms Triggered', recommended_action: 'Dispatch fire engines' },
    { lat: 3.1390, lng: 101.6869, label: 'KL - Theft Hotspot', severity: 'medium', value: 8, metric_label: 'Reports (48h)', recommended_action: 'Alert local security' },
  ],
  environment: [
    { lat: 28.6139, lng: 77.2090, label: 'Delhi - Severe Smog', severity: 'critical', value: 450, metric_label: 'AQI (PM2.5)', recommended_action: 'Issue stay-at-home order' },
    { lat: 39.9042, lng: 116.4074, label: 'Beijing - Poor Air', severity: 'high', value: 210, metric_label: 'AQI (PM2.5)', recommended_action: 'Restrict factory output' },
    { lat: -6.2088, lng: 106.8456, label: 'Jakarta - Moderate', severity: 'medium', value: 120, metric_label: 'AQI (PM10)', recommended_action: 'Advisory for sensitive groups' },
    { lat: 13.7563, lng: 100.5018, label: 'Bangkok - Haze Warning', severity: 'high', value: 165, metric_label: 'AQI', recommended_action: 'Distribute N95 masks' },
    { lat: 1.3521, lng: 103.8198, label: 'Singapore - Good', severity: 'low', value: 45, metric_label: 'PSI', recommended_action: 'No action required' },
    { lat: 21.0285, lng: 105.8542, label: 'Hanoi - Bad Air Quality', severity: 'high', value: 180, metric_label: 'AQI', recommended_action: 'Limit outdoor activities' },
  ],
  education: [
    { lat: 14.5995, lng: 120.9842, label: 'Manila - Low Attendance', severity: 'high', value: 65, metric_label: 'Attendance %', recommended_action: 'Initiate outreach programs' },
    { lat: -6.2088, lng: 106.8456, label: 'Jakarta - Resource Gap', severity: 'medium', value: 45, metric_label: 'Student/Teacher Ratio', recommended_action: 'Reallocate teaching staff' },
    { lat: 10.7626, lng: 106.6602, label: 'HCMC - Dropout Risk', severity: 'critical', value: 12, metric_label: 'Dropout Rate %', recommended_action: 'Deploy counselor interventions' },
    { lat: 1.3521, lng: 103.8198, label: 'Singapore - High Perf', severity: 'low', value: 92, metric_label: 'Avg Score', recommended_action: 'Share best practices' },
    { lat: 3.1390, lng: 101.6869, label: 'KL - Infrastructure Issue', severity: 'medium', value: 8, metric_label: 'Facilities Needing Repair', recommended_action: 'Schedule maintenance' },
    { lat: 13.7563, lng: 100.5018, label: 'Bangkok - Moderate Perf', severity: 'medium', value: 72, metric_label: 'Avg Score', recommended_action: 'Provide tutoring resources' },
  ],
  urban_mobility: [
    { lat: -6.2088, lng: 106.8456, label: 'Jakarta - Severe Jam', severity: 'critical', value: 15, metric_label: 'Avg Speed (km/h)', recommended_action: 'Adjust traffic light timing' },
    { lat: 14.5995, lng: 120.9842, label: 'Manila - Congestion', severity: 'high', value: 18, metric_label: 'Avg Speed (km/h)', recommended_action: 'Deploy traffic enforcers' },
    { lat: 13.7563, lng: 100.5018, label: 'Bangkok - Moderate Delay', severity: 'medium', value: 25, metric_label: 'Delay (min)', recommended_action: 'Update digital signboards' },
    { lat: 1.3521, lng: 103.8198, label: 'Singapore - Smooth', severity: 'low', value: 65, metric_label: 'Avg Speed (km/h)', recommended_action: 'Normal monitoring' },
    { lat: 21.0285, lng: 105.8542, label: 'Hanoi - Accident Blockage', severity: 'high', value: 45, metric_label: 'Delay (min)', recommended_action: 'Clear accident scene' },
    { lat: 3.1390, lng: 101.6869, label: 'KL - Public Transit Overcrowded', severity: 'medium', value: 120, metric_label: 'Capacity %', recommended_action: 'Dispatch extra trains' },
  ],
  food_security: [
    { lat: 14.5995, lng: 120.9842, label: 'Luzon - Crop Failure Risk', severity: 'critical', value: 45, metric_label: 'Yield Drop %', recommended_action: 'Release emergency food stocks' },
    { lat: 13.7563, lng: 100.5018, label: 'Central Plains - Drought', severity: 'high', value: 30, metric_label: 'Water Deficit %', recommended_action: 'Initiate irrigation support' },
    { lat: 10.7626, lng: 106.6602, label: 'Mekong Delta - Salinity', severity: 'high', value: 12, metric_label: 'Salinity (ppt)', recommended_action: 'Deploy freshwater pumps' },
    { lat: -6.2088, lng: 106.8456, label: 'Java - Price Spike', severity: 'medium', value: 25, metric_label: 'Price Increase %', recommended_action: 'Monitor market hoarding' },
    { lat: 3.1390, lng: 101.6869, label: 'KL - Supply Chain Delay', severity: 'medium', value: 4, metric_label: 'Delay (Days)', recommended_action: 'Reroute supply trucks' },
    { lat: 1.3521, lng: 103.8198, label: 'Singapore - Reserves OK', severity: 'low', value: 95, metric_label: 'Reserve Level %', recommended_action: 'Continue scheduled imports' },
  ],
  default: [
    { lat: 20.5937, lng: 78.9629, label: 'India - Overview', severity: 'medium', value: 60 },
    { lat: -0.7893, lng: 113.9213, label: 'Indonesia - Overview', severity: 'medium', value: 55 },
    { lat: 30.3753, lng: 69.3451, label: 'Pakistan - Overview', severity: 'high', value: 75 },
  ],
}

function DashboardContent() {
  const searchParams = useSearchParams()
  const initialUseCase = (searchParams.get('useCase') as UseCase) || 'disaster_response'
  const [activeUseCase, setActiveUseCase] = useState<UseCase>(initialUseCase)
  const [showMap, setShowMap] = useState(false)
  const [language, setLanguage] = useState('en')
  const [isFullscreen, setIsFullscreen] = useState(false)

  const useCaseMeta = USE_CASE_META[activeUseCase]
  const markers = MAP_MARKERS_BY_USECASE[activeUseCase] || MAP_MARKERS_BY_USECASE.default

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        activeUseCase={activeUseCase}
        onUseCaseChange={(id) => setActiveUseCase(id as UseCase)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar
          title={`${useCaseMeta?.icon} ${useCaseMeta?.name || 'Dashboard'}`}
          subtitle="AI-powered community intelligence"
          language={language}
          onLanguageChange={setLanguage}
          alertCount={3}
        />

        <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
          {/* Chat Panel */}
          <div className="w-full lg:flex-1 p-4 h-[60vh] lg:h-auto lg:overflow-hidden flex flex-col flex-shrink-0">
            <ChatInterface
              useCase={activeUseCase}
              language={language}
              className="flex-1"
            />
          </div>

          {/* Map Panel */}
          <div className="w-full lg:w-[380px] flex flex-col border-t lg:border-t-0 lg:border-l border-border p-4 gap-4 flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Map className="w-4 h-4 text-accent" />
                <span className="text-xs font-semibold text-text">Live Risk Map</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-muted">{markers.length} markers</span>
                <button
                  onClick={() => setIsFullscreen(true)}
                  className="w-7 h-7 flex items-center justify-center bg-surface hover:bg-surface-2 transition-colors rounded-md text-white"
                  title="Fullscreen"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <LeafletMap
              markers={markers}
              center={[15, 100]}
              zoom={3}
              height={280}
              isFullscreen={isFullscreen}
              onCloseFullscreen={() => setIsFullscreen(false)}
            />

            {/* Legend */}
            <div className="glass rounded-xl p-3 border border-border">
              <p className="text-[10px] font-semibold text-muted uppercase tracking-wider mb-2">Risk Legend</p>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { label: 'Low', color: '#10b981' },
                  { label: 'Medium', color: '#f59e0b' },
                  { label: 'High', color: '#f97316' },
                  { label: 'Critical', color: '#ef4444' },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full" style={{ background: item.color }} />
                    <span className="text-[10px] text-muted">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick use case switcher */}
            <div className="glass rounded-xl p-3 border border-border flex-1 flex flex-col min-h-0">
              <p className="text-[10px] font-semibold text-muted uppercase tracking-wider mb-2 shrink-0">Switch Context</p>
              <div className="space-y-1 overflow-y-auto flex-1 pr-1 scrollbar-thin">
                {Object.entries(USE_CASE_META).map(([id, meta]) => (
                  <button
                    key={id}
                    onClick={() => setActiveUseCase(id as UseCase)}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-all ${
                      activeUseCase === id
                        ? 'bg-accent/10 text-accent border border-accent/20'
                        : 'text-muted hover:text-muted hover:bg-white/5'
                    }`}
                  >
                    <span className="w-4 h-4 flex items-center justify-center text-[14px] flex-shrink-0 leading-none">{meta.icon}</span>
                    <span>{meta.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <Suspense>
      <DashboardContent />
    </Suspense>
  )
}
