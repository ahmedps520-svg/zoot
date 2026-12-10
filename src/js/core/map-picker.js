/**
 * Delivery location picker for the checkout: a draggable pin (tap the map to move it),
 * place search, "use my location", and — with Google Maps — finding a Saudi short
 * national address (e.g. RRRD2929) on the map.
 *
 * Google Maps is used when the owner added a browser key in the dashboard
 * (Settings → Online payments & maps); until then, or if the key fails, the free
 * OpenStreetMap map is used. City / district come from OpenStreetMap's reverse
 * geocoder either way, so the owner only has to enable Maps JavaScript + Places.
 */
const RIYADH = { lat: 24.7136, lng: 46.6753 };
export const inSaudi = (p) => p && p.lat >= 16 && p.lat <= 33 && p.lng >= 34 && p.lng <= 56;
const round6 = (n) => Math.round(n * 1e6) / 1e6;
const PIN_HTML = '<span class="map-pin" aria-hidden="true"><svg viewBox="0 0 32 44"><path d="M16 43S2 26.6 2 16a14 14 0 0 1 28 0c0 10.6-14 27-14 27z" fill="#FFD21F" stroke="#0d0d0d" stroke-width="2.5"/><circle cx="16" cy="16" r="5.5" fill="#0d0d0d"/></svg></span>';

/* ------------------------------------------------------------- OpenStreetMap (Nominatim) */
const NOMINATIM = 'https://nominatim.openstreetmap.org';
let lastNominatim = 0;
async function nominatim(path, lang) {
  // Their usage policy: at most one request a second.
  const wait = lastNominatim + 1100 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastNominatim = Date.now();
  const res = await fetch(`${NOMINATIM}${path}${path.includes('?') ? '&' : '?'}accept-language=${lang === 'en' ? 'en' : 'ar'}`);
  if (!res.ok) throw new Error('geocoder_unavailable');
  return res.json();
}

/** City + district for a point (null when unknown). */
export async function reverseGeocode({ lat, lng }, lang) {
  try {
    const r = await nominatim(`/reverse?format=jsonv2&zoom=16&lat=${lat}&lon=${lng}`, lang);
    const a = r?.address || {};
    return {
      city: a.city || a.town || a.village || a.municipality || a.county || a.state || '',
      district: a.suburb || a.neighbourhood || a.quarter || a.city_district || a.residential || '',
      label: r?.display_name || '',
    };
  } catch {
    return null;
  }
}

async function osmSearch(q, lang) {
  const list = await nominatim(`/search?format=jsonv2&limit=5&countrycodes=sa&q=${encodeURIComponent(q)}`, lang);
  return (list || []).map((x) => ({ label: x.name || x.display_name.split(',')[0], sub: x.display_name, lat: round6(Number(x.lat)), lng: round6(Number(x.lon)) }));
}

async function osmPicker(el, { onPin }) {
  const [{ default: Lf }] = await Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]);
  el.replaceChildren();
  const map = Lf.map(el, { zoomControl: true, attributionControl: true, scrollWheelZoom: false }).setView([RIYADH.lat, RIYADH.lng], 10);
  Lf.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
  const icon = Lf.divIcon({ className: 'map-pin-wrap', html: PIN_HTML, iconSize: [32, 44], iconAnchor: [16, 43] });
  let marker = null;
  const setPin = (p, { zoom = null, pan = true } = {}) => {
    if (!marker) {
      marker = Lf.marker([p.lat, p.lng], { draggable: true, icon, autoPan: true, keyboard: true, title: 'Pin' }).addTo(map);
      marker.on('dragend', () => {
        const ll = marker.getLatLng();
        onPin({ lat: round6(ll.lat), lng: round6(ll.lng) }, 'drag');
      });
    } else marker.setLatLng([p.lat, p.lng]);
    if (zoom) map.setView([p.lat, p.lng], zoom);
    else if (pan) map.panTo([p.lat, p.lng]);
  };
  map.on('click', (e) => {
    const p = { lat: round6(e.latlng.lat), lng: round6(e.latlng.lng) };
    setPin(p, { pan: false });
    onPin(p, 'tap');
  });
  return {
    provider: 'osm',
    setPin,
    search: (q, lang) => osmSearch(q, lang),
    lookupShort: async () => null, // only Google knows short national addresses
    resize: () => map.invalidateSize(),
  };
}

/* ------------------------------------------------------------- Google Maps */
let googleLoad = null;
function loadGoogle(key, lang) {
  if (window.google?.maps?.importLibrary) return Promise.resolve(window.google.maps);
  googleLoad ||= new Promise((resolve, reject) => {
    const cb = `__zoootMaps${Math.random().toString(36).slice(2)}`;
    window[cb] = () => {
      delete window[cb];
      resolve(window.google.maps);
    };
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&loading=async&language=${lang === 'en' ? 'en' : 'ar'}&region=SA&callback=${cb}`;
    s.async = true;
    s.onerror = () => {
      googleLoad = null;
      reject(new Error('maps_unavailable'));
    };
    document.head.append(s);
    setTimeout(() => reject(new Error('maps_timeout')), 12000);
  });
  return googleLoad;
}

async function googlePicker(el, { key, mapId, lang, onPin, onFail }) {
  // Google calls this when the key is wrong or not allowed on this site.
  window.gm_authFailure = () => onFail?.();
  const maps = await loadGoogle(key, lang);
  const [{ Map }, { AdvancedMarkerElement }, { Place }] = await Promise.all([
    maps.importLibrary('maps'),
    maps.importLibrary('marker'),
    maps.importLibrary('places'),
  ]);
  el.replaceChildren();
  const map = new Map(el, {
    center: RIYADH,
    zoom: 10,
    mapId: mapId || 'DEMO_MAP_ID',
    disableDefaultUI: true,
    zoomControl: true,
    clickableIcons: false,
    gestureHandling: 'greedy',
  });
  const pos = (m) => {
    const p = m.position;
    return { lat: round6(typeof p.lat === 'function' ? p.lat() : p.lat), lng: round6(typeof p.lng === 'function' ? p.lng() : p.lng) };
  };
  let marker = null;
  const setPin = (p, { zoom = null, pan = true } = {}) => {
    if (!marker) {
      const content = document.createElement('div');
      content.innerHTML = PIN_HTML;
      marker = new AdvancedMarkerElement({ map, position: p, gmpDraggable: true, content: content.firstChild, title: 'Pin' });
      marker.addListener('dragend', () => onPin(pos(marker), 'drag'));
    } else marker.position = p;
    if (zoom) {
      map.setCenter(p);
      map.setZoom(zoom);
    } else if (pan) map.panTo(p);
  };
  map.addListener('click', (e) => {
    const p = { lat: round6(e.latLng.lat()), lng: round6(e.latLng.lng()) };
    setPin(p, { pan: false });
    onPin(p, 'tap');
  });
  const search = async (q, lng = lang) => {
    const { places } = await Place.searchByText({
      textQuery: q,
      fields: ['displayName', 'formattedAddress', 'location'],
      language: lng === 'en' ? 'en' : 'ar',
      region: 'sa',
      maxResultCount: 5,
      locationBias: map.getCenter(),
    });
    return (places || []).map((p) => ({ label: p.displayName || '', sub: p.formattedAddress || '', lat: round6(p.location.lat()), lng: round6(p.location.lng()) }));
  };
  return {
    provider: 'google',
    setPin,
    search,
    // Google Maps understands Saudi short national addresses typed as a search.
    lookupShort: async (code) => (await search(code).catch(() => [])).find(inSaudi) || null,
    resize: () => {},
  };
}

/**
 * Mount a picker in `el`. `onPin(point, how)` fires when the shopper moves the pin
 * (how: 'tap' | 'drag'); setPin() moves it programmatically without firing.
 */
export async function createPicker(el, { googleKey = '', mapId = '', lang = 'ar', onPin = () => {}, onProviderChange = () => {} } = {}) {
  let api = null;
  const fallback = async () => {
    if (api?.provider === 'osm') return;
    const last = api?.last;
    api = await osmPicker(el, { onPin: wrapped });
    if (last) api.setPin(last, { zoom: 16 });
    onProviderChange(api);
  };
  const wrapped = (p, how) => {
    if (api) api.last = p;
    onPin(p, how);
  };
  if (googleKey) {
    try {
      api = await googlePicker(el, { key: googleKey, mapId, lang, onPin: wrapped, onFail: fallback });
    } catch (e) {
      console.warn('Google Maps unavailable, using OpenStreetMap', e);
    }
  }
  if (!api) api = await osmPicker(el, { onPin: wrapped });
  const setPin = (p, opts) => {
    api.last = p;
    api.setPin(p, opts);
  };
  return {
    get provider() {
      return api.provider;
    },
    setPin,
    search: (q) => api.search(q, lang),
    lookupShort: (code) => api.lookupShort(code),
    resize: () => api.resize(),
    get pin() {
      return api.last || null;
    },
  };
}
