'use client'

import dynamic from 'next/dynamic'
import type { MapMarker } from '@/lib/api'

// Dynamic import to avoid SSR issues with Leaflet
const LeafletMapInner = dynamic(() => import('./LeafletMapInner'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full rounded-2xl bg-surface-2 border border-border flex items-center justify-center">
      <div className="text-muted text-sm">Loading map...</div>
    </div>
  ),
})

interface LeafletMapProps {
  markers?: MapMarker[]
  center?: [number, number]
  zoom?: number
  className?: string
  height?: number
  isFullscreen?: boolean
  onCloseFullscreen?: () => void
}

export default function LeafletMap(props: LeafletMapProps) {
  return <LeafletMapInner {...props} />
}
