'use client'

import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, CircleMarker, Popup, ZoomControl } from 'react-leaflet'
import { Layers, Map as MapIcon, Maximize2, X } from 'lucide-react'
import 'leaflet/dist/leaflet.css'
import type { MapMarker } from '@/lib/api'

const SEVERITY_COLORS_MAP = {
  low: '#10b981',
  medium: '#f59e0b',
  high: '#f97316',
  critical: '#ef4444',
}

interface LeafletMapInnerProps {
  markers?: MapMarker[]
  center?: [number, number]
  zoom?: number
  height?: number
  className?: string
  isFullscreen?: boolean
  onCloseFullscreen?: () => void
}

export default function LeafletMapInner({
  markers = [],
  center = [20, 80],
  zoom = 3,
  height = 300,
  className,
  isFullscreen = false,
  onCloseFullscreen,
}: LeafletMapInnerProps) {
  const [mapType, setMapType] = useState<'satellite' | 'street'>('satellite')

  // Listen for Escape key to exit fullscreen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen && onCloseFullscreen) {
        onCloseFullscreen()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isFullscreen, onCloseFullscreen])

  return (
    <div
      style={!isFullscreen ? { height } : undefined}
      className={`relative rounded-2xl overflow-hidden ${
        isFullscreen ? 'fixed top-0 left-0 w-[100vw] h-[100vh] z-[9999] m-0 p-0 rounded-none bg-black' : className || ''
      }`}
    >
      {/* Map Action Buttons */}
      <div className={`absolute z-[400] flex gap-2 ${isFullscreen ? 'top-4 left-4' : 'top-4 right-4'}`}>
        <button
          onClick={() => setMapType(prev => prev === 'satellite' ? 'street' : 'satellite')}
          className="bg-surface text-text p-2 rounded-lg shadow-md hover:bg-surface-2 transition-colors border border-border flex items-center gap-2 text-xs font-medium"
        >
          {mapType === 'satellite' ? (
            <><MapIcon className="w-4 h-4" /> Street</>
          ) : (
            <><Layers className="w-4 h-4" /> Satellite</>
          )}
        </button>
      </div>

      {isFullscreen && onCloseFullscreen && (
        <button
          onClick={onCloseFullscreen}
          className="fixed top-4 right-4 z-[9999] bg-black/50 text-white w-10 h-10 rounded-full flex items-center justify-center hover:bg-black/70 transition-colors"
          title="Exit Fullscreen (Esc)"
        >
          <X className="w-5 h-5" />
        </button>
      )}

      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
        attributionControl={false}
      >
        {mapType === 'satellite' || isFullscreen ? (
          <>
            <TileLayer
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              attribution="Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics"
            />
            <TileLayer
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
            />
          </>
        ) : (
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; OpenStreetMap'
          />
        )}
        <ZoomControl position="bottomright" />

        {markers.map((marker, i) => (
          <CircleMarker
            key={i}
            center={[marker.lat, marker.lng]}
            radius={marker.value ? Math.min(20, Math.max(6, marker.value / 8)) : 10}
            pathOptions={{
              color: SEVERITY_COLORS_MAP[marker.severity],
              fillColor: SEVERITY_COLORS_MAP[marker.severity],
              fillOpacity: 0.5,
              weight: 2,
            }}
          >
            <Popup>
              <div style={{ fontFamily: 'Inter, sans-serif', fontSize: '12px', color: '#f1f5f9' }}>
                <strong>{marker.label}</strong>
                {marker.value && <div>{marker.metric_label || 'Value'}: {marker.value}</div>}
                <div>Severity: <span style={{ color: SEVERITY_COLORS_MAP[marker.severity] }}>{marker.severity}</span></div>
                {marker.recommended_action && <div style={{ marginTop: '4px', fontStyle: 'italic', color: '#8B93AB' }}>Action: {marker.recommended_action}</div>}
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  )
}
