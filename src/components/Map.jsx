import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { GeoJSON, MapContainer, TileLayer, ZoomControl, useMap } from 'react-leaflet';

// ---- helpers ---------------------------------------------------------

function extractBounds(geoJSON) {
  if (!geoJSON?.features?.length) return null;

  let minLng = Infinity, minLat = Infinity;
  let maxLng = -Infinity, maxLat = -Infinity;

  const visit = (coordinates) => {
    if (!Array.isArray(coordinates)) return;
    if (typeof coordinates[0] === 'number' && typeof coordinates[1] === 'number') {
      const [lng, lat] = coordinates;
      minLng = Math.min(minLng, lng);
      minLat = Math.min(minLat, lat);
      maxLng = Math.max(maxLng, lng);
      maxLat = Math.max(maxLat, lat);
      return;
    }
    coordinates.forEach(visit);
  };

  geoJSON.features.forEach((f) => visit(f?.geometry?.coordinates));
  if (!Number.isFinite(minLng)) return null;
  return [[minLat, minLng], [maxLat, maxLng]];
}

/**
 * Extrai as coordenadas de um LineString e converte de
 * GeoJSON [lng, lat] para Leaflet [lat, lng].
 */
function getRouteCoordinates(geoJSON) {
  if (!geoJSON?.features?.length) return [];
  const lineFeature = geoJSON.features.find((f) => f?.geometry?.type === 'LineString');
  const coords = lineFeature?.geometry?.coordinates;
  if (!Array.isArray(coords)) return [];
  return coords
    .filter((p) => Array.isArray(p) && p.length >= 2)
    .map(([lng, lat]) => [lat, lng]);
}

// ---- sub-componentes dentro do MapContainer --------------------------

function FitToGeoJSON({ bounds }) {
  const map = useMap();
  if (bounds) map.fitBounds(bounds, { padding: [20, 20] });
  return null;
}

/**
 * Adiciona APENAS os marcadores de início (verde) e fim (vermelho) da rota.
 * Os pontos intermediários são renderizados pelo <GeoJSON> via pointToLayer,
 * evitando o ícone padrão quebrado do Leaflet no Next.js.
 */
function RouteEndMarkers({ routePoints }) {
  const map = useMap();

  useEffect(() => {
    if (routePoints.length < 2) return;

    const group = L.layerGroup().addTo(map);
    const startPt = routePoints[0];
    const endPt   = routePoints[routePoints.length - 1];

    const startIcon = L.divIcon({
      className: '',
      html: '<div class="route-point-label">Início</div>',
      iconSize: [56, 22],
      iconAnchor: [28, 30],
    });

    const endIcon = L.divIcon({
      className: '',
      html: '<div class="route-point-label">Fim</div>',
      iconSize: [38, 22],
      iconAnchor: [19, 30],
    });

    L.circleMarker(startPt, {
      radius: 9,
      color: '#fff',
      fillColor: '#2ECC71',
      fillOpacity: 1,
      weight: 2,
    }).bindTooltip('Início da rota').addTo(group);
    L.marker(startPt, { icon: startIcon, interactive: false }).addTo(group);

    L.circleMarker(endPt, {
      radius: 9,
      color: '#fff',
      fillColor: '#E74C3C',
      fillOpacity: 1,
      weight: 2,
    }).bindTooltip('Fim da rota').addTo(group);
    L.marker(endPt, { icon: endIcon, interactive: false }).addTo(group);

    return () => group.remove();
  }, [map, routePoints]);

  return null;
}

/** Exibe o marcador da posição atual e centraliza o mapa nela. */
function UserMarker({ userLocation }) {
  const map = useMap();

  useEffect(() => {
    if (!userLocation) return;

    const marker = L.circleMarker(userLocation, {
      radius: 10,
      color: '#111799',
      fillColor: '#17E3CB',
      fillOpacity: 0.9,
      weight: 3,
    })
      .bindTooltip('Sua localização', { permanent: false })
      .addTo(map);

    map.flyTo(userLocation, 15, { duration: 0.8 });

    return () => marker.remove();
  }, [map, userLocation]);

  return null;
}

// ---- componente principal --------------------------------------------

export default function Map({ geoJSON, userLocation }) {
  const bounds = useMemo(() => extractBounds(geoJSON), [geoJSON]);
  const routePoints = useMemo(() => getRouteCoordinates(geoJSON), [geoJSON]);
  const center = bounds ? bounds[0] : [-29.69, -53.8];

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <MapContainer
        center={center}
        zoom={12}
        zoomControl={false}
        style={{ width: '100%', height: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <ZoomControl position="bottomright" />

        {bounds ? <FitToGeoJSON bounds={bounds} /> : null}

        {geoJSON?.features?.length ? (
          <GeoJSON
            data={geoJSON}
            /*
             * style aplica-se apenas a LineString/Polygon;
             * Points são tratados por pointToLayer abaixo.
             */
            style={() => ({ color: '#111799', weight: 4, opacity: 0.95 })}
            /*
             * pointToLayer substitui o L.marker padrão (ícone quebrado no Next.js)
             * por L.circleMarker para TODAS as features de Point do GeoJSON.
             * Amarelo = pontos intermediários da rota (hidrômetros).
             */
            pointToLayer={(_feature, latlng) =>
              L.circleMarker(latlng, {
                radius: 5,
                color: '#F1C40F',
                fillColor: '#F1C40F',
                fillOpacity: 0.95,
                weight: 0,
              })
            }
          />
        ) : null}

        {/* Marcadores de início (verde) e fim (vermelho) – sobre a linha */}
        <RouteEndMarkers routePoints={routePoints} />

        {/* Marcador de localização do usuário */}
        <UserMarker userLocation={userLocation} />
      </MapContainer>
    </div>
  );
}
