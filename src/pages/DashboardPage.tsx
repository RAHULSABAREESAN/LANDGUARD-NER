import { useEffect, useState } from 'react'
import { Activity, AlertTriangle, ArrowUpRight, Bell, ChevronDown, CircleHelp, CloudRain, Command, Crosshair, Fuel, Gauge, Layers3, MapPin, Menu, Moon, Package, Radio, Route, Search, ShieldCheck, Sun, Truck, X } from 'lucide-react'
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import '../App.css'

type Role = 'driver' | 'transport_owner' | 'government_admin'
type RiskLevel = 'Low' | 'Moderate' | 'High' | 'Critical'

const routes = {
  safest: [[26.1445, 91.7362], [26.48, 92.55], [27.02, 92.72], [27.58, 91.86]] as [number, number][],
  alternate: [[26.1445, 91.7362], [26.35, 91.93], [26.8, 92.15], [27.58, 91.86]] as [number, number][],
}

const vehiclePoints = [
  { id: 'OR-2841', driver: 'A. Sharma', status: 'Moving', position: [26.31, 91.95] as [number, number], risk: 32, color: '#16a085' },
  { id: 'OR-1907', driver: 'P. Tamang', status: 'Delayed', position: [26.78, 92.2] as [number, number], risk: 68, color: '#e67e22' },
  { id: 'OR-4412', driver: 'N. Das', status: 'Critical', position: [27.2, 92.65] as [number, number], risk: 84, color: '#d64c4c' },
]

const navItems = {
  government_admin: ['Command Center', 'NER Live Map', 'District Accessibility', 'Road Intelligence', 'Disaster Monitoring', 'Logistics Network', 'Critical Supplies', 'Emergency Operations', 'Risk Intelligence'],
  transport_owner: ['Overview', 'Live Fleet', 'Shipments', 'Vehicles', 'Drivers', 'Route Intelligence', 'Alerts', 'Analytics'],
  driver: ['Dashboard', 'My Trip', 'Navigation', 'Shipment', 'Alerts', 'Report Road Issue', 'Trip History', 'Profile'],
}

const roleNames: Record<Role, string> = { government_admin: 'Government Command', transport_owner: 'Transport Operations', driver: 'Driver Operations' }

function MapResize() {
  const map = useMap()
  useEffect(() => { setTimeout(() => map.invalidateSize(), 50) }, [map])
  return null
}

function MapView({ role }: { role: Role }) {
  const mapCenter: [number, number] = [26.75, 92.35]
  const pin = (color: string) => L.divIcon({ className: 'map-pin', html: `<span style="background:${color}"></span>`, iconSize: [18, 18], iconAnchor: [9, 9] })
  return <div className="map-wrap">
    <MapContainer center={mapCenter} zoom={7} scrollWheelZoom={false} zoomControl={false}>
      <MapResize /><TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Polyline positions={routes.alternate} pathOptions={{ color: '#f0a44b', dashArray: '6 8', weight: 5 }} />
      <Polyline positions={routes.safest} pathOptions={{ color: '#159b80', weight: 6 }} />
      {vehiclePoints.map((vehicle) => <Marker key={vehicle.id} position={vehicle.position} icon={pin(vehicle.color)}><Popup><strong>{vehicle.id}</strong><br />{vehicle.driver}<br />Risk {vehicle.risk}/100</Popup></Marker>)}
      <Marker position={routes.safest[0]} icon={pin('#2463a5')}><Popup>Origin: Guwahati</Popup></Marker>
      <Marker position={routes.safest[routes.safest.length - 1]} icon={pin('#1f6b52')}><Popup>Destination: Tawang</Popup></Marker>
    </MapContainer>
    <div className="map-legend"><span><i className="legend-dot safe" />Safest route</span><span><i className="legend-line" />Alternate</span><span><i className="legend-dot danger" />Incident</span></div>
    <div className="map-controls"><button aria-label="Center map"><Crosshair size={16} /></button><button aria-label="Map layers"><Layers3 size={16} /></button></div>
    {role === 'government_admin' && <div className="map-label"><Radio size={14} /> LIVE REGIONAL FEED</div>}
  </div>
}

function RiskBadge({ score }: { score: number }) {
  const level: RiskLevel = score > 80 ? 'Critical' : score > 60 ? 'High' : score > 30 ? 'Moderate' : 'Low'
  return <span className={`risk-badge ${level.toLowerCase()}`}><span />{level} · {score}</span>
}

function Kpi({ label, value, detail, icon: Icon, tone = 'blue' }: { label: string; value: string; detail: string; icon: typeof Activity; tone?: string }) {
  return <div className="kpi"><div className={`kpi-icon ${tone}`}><Icon size={18} /></div><div><p>{label}</p><strong>{value}</strong><small>{detail}</small></div><ArrowUpRight className="kpi-arrow" size={16} /></div>
}

export default function DashboardPage() {
  const [role, setRole] = useState<Role>('government_admin')
  const [dark, setDark] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [risk, setRisk] = useState(61)
  const [activeNav, setActiveNav] = useState('Command Center')
  const nav = navItems[role]
  const title = role === 'government_admin' ? 'NER Logistics Command Center' : roleNames[role]
  const timestamp = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date())

  useEffect(() => { document.documentElement.classList.toggle('dark', dark) }, [dark])
  useEffect(() => { const timer = setInterval(() => setRisk((value) => value >= 64 ? 58 : value + 1), 8000); return () => clearInterval(timer) }, [])

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Command size={20} /></div><div><strong>ORION</strong><span>NER INTELLIGENCE</span></div><button className="close-mobile" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18} /></button></div>
      <div className="environment"><span className="pulse" /> DEMO ENVIRONMENT <span className="live-dot" /></div>
      <nav>{nav.map((item, index) => <button key={item} className={activeNav === item ? 'active' : ''} onClick={() => { setActiveNav(item); setMobileOpen(false) }}><span className="nav-icon">{index === 0 ? <Gauge size={17} /> : index === 1 ? <MapPin size={17} /> : index === 2 ? <Route size={17} /> : index === 3 ? <AlertTriangle size={17} /> : index === 4 ? <Package size={17} /> : <Activity size={17} />}</span>{item}{activeNav === item && <span className="nav-active" />}</button>)}</nav>
      <div className="sidebar-footer"><div className="operator"><div className="avatar">RS</div><div><strong>R. Singh</strong><span>Regional operator</span></div><ChevronDown size={15} /></div><button className="logout">Sign out</button></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><button className="mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={21} /></button><div className="breadcrumb"><span>ORION</span><i>/</i><strong>{title}</strong></div><div className="top-actions"><div className="data-status"><span className="pulse" /> All systems operational</div><button className="icon-button" onClick={() => setDark(!dark)} aria-label="Toggle theme">{dark ? <Sun size={18} /> : <Moon size={18} />}</button><button className="icon-button notification" aria-label="Notifications"><Bell size={18} /><b>3</b></button><div className="top-avatar">RS</div></div></header>
      <section className="page-heading"><div><p className="eyebrow"><span className="pulse" /> REGIONAL SITUATION AWARENESS · UPDATED {timestamp}</p><h1>{activeNav}</h1><p className="subheading">Live operational picture across the North Eastern Region</p></div><div className="role-switch"><span>VIEW AS</span><select value={role} onChange={(event) => { const nextRole = event.target.value as Role; setRole(nextRole); setActiveNav(navItems[nextRole][0]) }}><option value="government_admin">Government command</option><option value="transport_owner">Transport owner</option><option value="driver">Driver operations</option></select></div></section>
      <div className="kpi-grid"><Kpi label="Active supply vehicles" value={role === 'driver' ? '01' : role === 'transport_owner' ? '19' : '247'} detail="↑ 8.4% from yesterday" icon={Truck} tone="teal" /><Kpi label="Critical shipments" value={role === 'government_admin' ? '38' : role === 'transport_owner' ? '06' : '01'} detail="12 require attention" icon={Package} tone="orange" /><Kpi label="High-risk roads" value={role === 'government_admin' ? '23' : '04'} detail="7 blocked · 16 restricted" icon={Route} tone="red" /><Kpi label="Regional risk index" value={`${risk}`} detail="↑ 4 pts in last 2h" icon={ShieldCheck} tone="blue" /></div>
      <section className="dashboard-grid"><div className="panel map-panel"><div className="panel-heading"><div><span className="section-kicker">NER DIGITAL TWIN</span><h2>Live logistics network</h2></div><div className="panel-actions"><button className="quiet-button"><Search size={15} /> Search map</button><button className="quiet-button"><Layers3 size={15} /> Layers</button></div></div><MapView role={role} /></div>
        <div className="panel risk-panel"><div className="panel-heading"><div><span className="section-kicker">RISK INTELLIGENCE</span><h2>Regional risk index</h2></div><CircleHelp size={17} className="muted-icon" /></div><div className="risk-score"><div className="score-ring" style={{ '--score': `${risk * 3.6}deg` } as React.CSSProperties}><strong>{risk}</strong><span>/100</span></div><div><RiskBadge score={risk} /><p>Elevated conditions across<br />Upper Assam corridor</p></div></div><div className="factor-list"><div><span><CloudRain size={15} /> Rainfall intensity</span><b>+20</b></div><div><span><AlertTriangle size={15} /> Landslide history</span><b>+18</b></div><div><span><Route size={15} /> Road condition</span><b>+16</b></div><div><span><Activity size={15} /> Traffic & reports</span><b>+08</b></div></div><button className="outline-button">Open risk intelligence <ArrowUpRight size={15} /></button></div>
      </section>
      <section className="lower-grid"><div className="panel route-panel"><div className="panel-heading"><div><span className="section-kicker">ACTIVE PRIORITY MOVEMENT</span><h2>Critical supply routes</h2></div><button className="text-button">View all <ArrowUpRight size={15} /></button></div><div className="route-row"><div className="route-code"><span className="route-status critical" /> <strong>SHP-2026-1087</strong><small>Emergency medicine</small></div><div className="route-path"><span>Guwahati</span><div className="path-line"><i /><i /><i /></div><span>Tawang</span></div><div className="route-data"><strong>442 km</strong><small>11h 32m ETA</small></div><RiskBadge score={68} /><button className="row-more" aria-label="Open shipment"><ArrowUpRight size={16} /></button></div><div className="route-row"><div className="route-code"><span className="route-status high" /> <strong>SHP-2026-1042</strong><small>Drinking water</small></div><div className="route-path"><span>Jorhat</span><div className="path-line"><i /><i /><i /></div><span>Imphal</span></div><div className="route-data"><strong>318 km</strong><small>8h 15m ETA</small></div><RiskBadge score={44} /><button className="row-more" aria-label="Open shipment"><ArrowUpRight size={16} /></button></div></div><div className="panel alerts-panel"><div className="panel-heading"><div><span className="section-kicker">FIELD SIGNALS</span><h2>Active alerts</h2></div><span className="alert-count">03 new</span></div><div className="alert-item"><div className="alert-icon critical"><AlertTriangle size={17} /></div><div><strong>Landslide warning</strong><p>NH-13 · 5.2 km ahead of OR-4412</p><small>8 minutes ago</small></div></div><div className="alert-item"><div className="alert-icon rain"><CloudRain size={17} /></div><div><strong>Heavy rainfall detected</strong><p>West Kameng district · 42 mm/hr</p><small>22 minutes ago</small></div></div><div className="alert-item"><div className="alert-icon fuel"><Fuel size={17} /></div><div><strong>Fuel disruption</strong><p>Route to Tawang delayed due to supply shortage</p><small>1 hour ago</small></div></div></div></section>
      <footer><span>ORION / NER SMART LOGISTICS PLATFORM</span><span><span className="pulse" /> Supabase realtime connected · Demo data active</span></footer>
    </main>
  </div>
}
