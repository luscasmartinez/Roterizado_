import fs from 'fs';
import path from 'path';
import { DOMParser } from '@xmldom/xmldom';
import * as toGeoJSON from '@tmcw/togeojson';

const KML_FILENAME_REGEX = /^KML_(.+)_G(\d+)_R(\d+)_(PE|CARRO)_(\d+)\.kml$/i;

let allRoutesMetaCache = null;
let routesMetaBySlugCache = null;

function toCityLabel(cityRaw) {
  return cityRaw
    .split('_')
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(' ');
}

function parseRouteFilename(fileName) {
  const match = fileName.match(KML_FILENAME_REGEX);

  if (!match) {
    return null;
  }

  const [, cityRaw, group, route, transport, id] = match;
  const slug = fileName.replace(/\.kml$/i, '');

  return {
    fileName,
    slug,
    cityRaw,
    city: toCityLabel(cityRaw),
    group: Number(group),
    route: Number(route),
    transport: transport.toUpperCase(),
    id: Number(id),
  };
}

function parseRouteSlug(slug) {
  return parseRouteFilename(`${slug}.kml`);
}

function resolveKmlDirectory() {
  const publicDir = path.join(process.cwd(), 'public', 'kml');

  if (fs.existsSync(publicDir)) {
    return publicDir;
  }

  // Fallback para ambientes locais onde os arquivos ainda estao na raiz do projeto.
  return path.join(process.cwd(), 'kml');
}

function getKmlEntries(kmlDir) {
  if (!fs.existsSync(kmlDir)) {
    return [];
  }

  return fs
    .readdirSync(kmlDir)
    .filter((fileName) => fileName.toLowerCase().endsWith('.kml'));
}

function readKmlFileAsGeoJSON(filePath) {
  const xml = fs.readFileSync(filePath, 'utf-8');
  const document = new DOMParser().parseFromString(xml, 'text/xml');
  const geoJSON = toGeoJSON.kml(document);

  return {
    type: 'FeatureCollection',
    features: Array.isArray(geoJSON?.features) ? geoJSON.features : [],
  };
}

function buildDisplayName(route) {
  return `${route.city} - G${route.group} - R${route.route} - ${route.transport}`;
}

// ---- Cálculo de distância via fórmula de Haversine ----

function haversineMeters(lng1, lat1, lng2, lat2) {
  const R = 6371000;
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const dPhi = ((lat2 - lat1) * Math.PI) / 180;
  const dLambda = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function calcGeoJSONDistance(geoJSON) {
  const lineFeature = geoJSON?.features?.find(
    (f) => f?.geometry?.type === 'LineString'
  );
  const coords = lineFeature?.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < coords.length; i++) {
    const [lng1, lat1] = coords[i - 1];
    const [lng2, lat2] = coords[i];
    total += haversineMeters(lng1, lat1, lng2, lat2);
  }
  return Math.round(total);
}

export function getAllRoutes() {
  const kmlDir = resolveKmlDirectory();
  return getAllRoutesMeta().map((metadata) => {
    const filePath = path.join(kmlDir, metadata.fileName);

    return {
      ...metadata,
      geoJSON: readKmlFileAsGeoJSON(filePath),
    };
  });
}

export function getAllRoutesMeta() {
  if (allRoutesMetaCache) {
    return allRoutesMetaCache;
  }

  const kmlDir = resolveKmlDirectory();
  const entries = getKmlEntries(kmlDir);

  allRoutesMetaCache = entries
    .map((fileName) => {
      const metadata = parseRouteFilename(fileName);

      if (!metadata) {
        return null;
      }

      return {
        ...metadata,
        displayName: buildDisplayName(metadata),
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      if (a.cityRaw !== b.cityRaw) {
        return a.cityRaw.localeCompare(b.cityRaw);
      }

      if (a.group !== b.group) {
        return a.group - b.group;
      }

      if (a.route !== b.route) {
        return a.route - b.route;
      }

      return a.id - b.id;
    });

  routesMetaBySlugCache = new Map(allRoutesMetaCache.map((route) => [route.slug, route]));

  return allRoutesMetaCache;
}

export function getRouteBySlug(slug) {
  if (!slug) {
    return null;
  }

  const kmlDir = resolveKmlDirectory();
  const cachedMeta = routesMetaBySlugCache?.get(slug);
  const parsedSlugMeta = parseRouteSlug(slug);
  const metadata = cachedMeta ?? parsedSlugMeta;

  if (!metadata) {
    return null;
  }

  const filePath = path.join(kmlDir, `${slug}.kml`);

  if (!fs.existsSync(filePath)) {
    return null;
  }

  const geoJSON = readKmlFileAsGeoJSON(filePath);

  return {
    ...metadata,
    fileName: `${slug}.kml`,
    displayName: buildDisplayName(metadata),
    geoJSON,
    distanceMeters: calcGeoJSONDistance(geoJSON),
  };
}
