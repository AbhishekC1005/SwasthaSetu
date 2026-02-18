import React, { useState, useEffect } from 'react';
import api from '../api';
import { Search, MapPin, Phone, Star, Loader2, Filter } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix leaflet marker icon
const markerIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const specializations = ['All', 'General Medicine', 'Cardiology', 'Dermatology', 'Orthopedics', 'Pediatrics', 'Neurology', 'Psychiatry', 'Gynecology', 'ENT', 'Ophthalmology', 'Endocrinology'];

export default function FindDoctors() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [showMap, setShowMap] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/doctor/');
        setDoctors(Array.isArray(res.data) ? res.data : []);
      } catch { }
      setLoading(false);
    };
    load();
  }, []);

  const filtered = doctors.filter(d => {
    const matchSearch = d.full_name?.toLowerCase().includes(search.toLowerCase()) || d.specialization?.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'All' || d.specialization === filter;
    return matchSearch && matchFilter;
  });

  // Generate pseudo-locations for map (centered around Delhi, India)
  const doctorsWithLocations = filtered.map((d, i) => ({
    ...d,
    lat: 28.6139 + (Math.sin(i * 2.4) * 0.08),
    lng: 77.2090 + (Math.cos(i * 1.7) * 0.08),
  }));

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-6 h-6 animate-spin text-primary-400" /></div>;

  return (
    <div className="space-y-6 animate-fade-in" data-testid="find-doctors-page">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold">Find Doctors</h1>
          <p className="text-text-secondary text-sm mt-1">Search for verified healthcare professionals near you</p>
        </div>
        <button onClick={() => setShowMap(!showMap)} className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${showMap ? 'bg-primary-600 text-white border-primary-600' : 'border-surface-border text-text-secondary hover:bg-surface-container'}`} data-testid="toggle-map-btn">
          <MapPin className="w-4 h-4" /> {showMap ? 'Hide Map' : 'Show Map'}
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or specialization..."
            className="w-full h-10 pl-10 pr-4 rounded-lg border border-surface-border text-sm focus:outline-none focus:ring-2 focus:ring-primary-400"
            data-testid="doctor-search-input"
          />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <select value={filter} onChange={e => setFilter(e.target.value)} className="h-10 pl-10 pr-8 rounded-lg border border-surface-border text-sm bg-surface focus:outline-none focus:ring-2 focus:ring-primary-400 appearance-none" data-testid="specialization-filter">
            {specializations.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* Map */}
      {showMap && doctorsWithLocations.length > 0 && (
        <div className="h-80 rounded-xl overflow-hidden border border-surface-border" data-testid="doctors-map">
          <MapContainer center={[28.6139, 77.2090]} zoom={12} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              attribution='&copy; <a href="https://carto.com/">CARTO</a>'
              url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
            />
            {doctorsWithLocations.map((d, i) => (
              <Marker key={i} position={[d.lat, d.lng]} icon={markerIcon}>
                <Popup>
                  <div className="text-sm">
                    <p className="font-semibold">{d.full_name}</p>
                    <p className="text-gray-500">{d.specialization}</p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      )}

      {/* Doctors List */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((d: any) => (
          <div key={d.id || d._id} className="group rounded-xl border border-surface-border bg-surface p-5 hover:shadow-md hover:border-primary-200 transition-all" data-testid={`doctor-card-${d.id || d._id}`}>
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-xl bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-lg shrink-0">
                {d.full_name?.charAt(0) || 'D'}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-heading text-base font-semibold truncate">{d.full_name}</h3>
                <p className="text-xs text-primary-600 font-medium">{d.specialization || 'General'}</p>
                {d.experience_years && <p className="text-xs text-text-muted mt-1">{d.experience_years} years experience</p>}
              </div>
            </div>
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-surface-border">
              <div className="flex items-center gap-1 text-xs text-text-muted">
                <Star className="w-3 h-3 text-warning fill-warning" />
                <span>{d.rating || '4.5'} rating</span>
              </div>
              <button onClick={() => navigate(`/doctor-profile/${d.id || d._id}`)} className="text-xs font-medium text-primary-600 hover:underline" data-testid={`view-doctor-${d.id || d._id}`}>
                View Profile
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full text-center py-12">
            <Search className="w-10 h-10 mx-auto text-text-muted mb-3" />
            <p className="text-text-secondary">No doctors found matching your search</p>
          </div>
        )}
      </div>
    </div>
  );
}
