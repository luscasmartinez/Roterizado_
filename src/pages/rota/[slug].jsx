import Head from 'next/head';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { getAllRoutesMeta, getRouteBySlug } from '../../lib/kmlParser';

const Map = dynamic(() => import('../../components/Map'), { ssr: false });

const TRANSPORT_LABEL = { PE: 'A pé', CARRO: 'De carro' };

function formatDistance(meters) {
  if (!meters) return '—';
  const km = (meters / 1000).toFixed(2).replace('.', ',');
  return `${meters.toLocaleString('pt-BR')} m · ${km} km`;
}

export default function RouteDetailPage({ route }) {
  const [userLocation, setUserLocation] = useState(null);
  const [isLocating, setIsLocating]     = useState(false);
  const [locationError, setLocationError] = useState('');

  function handleLocate() {
    if (!navigator?.geolocation) {
      setLocationError('Geolocalização não suportada neste navegador.');
      return;
    }
    setLocationError('');
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setUserLocation([coords.latitude, coords.longitude]);
        setIsLocating(false);
      },
      (err) => {
        const msgs = {
          1: 'Permissão de localização negada. Ative nas configurações do navegador.',
          2: 'Posição não disponível no momento.',
          3: 'Tempo de espera esgotado. Tente novamente.',
        };
        setLocationError(msgs[err.code] ?? 'Erro ao obter localização.');
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  }

  const transportLabel = TRANSPORT_LABEL[route.transport] ?? route.transport;
  const distanceText   = formatDistance(route.distanceMeters);

  return (
    <>
      <Head>
        <title>{`${route.displayName} | Roterizado`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main className="page">
        {/* ---- cabeçalho ---- */}
        <header className="topbar">
          <Link href="/" className="backLink">
            ← Voltar
          </Link>
          <div className="titleWrap">
            <h1>{route.displayName}</h1>
          </div>
        </header>

        {/* ---- barra de informações da rota ---- */}
        <section className="infoBar">
          <div className="routeStats">
            <span className="badge">{transportLabel}</span>
            <span className="distance">{distanceText}</span>
          </div>

          <div className="locateGroup">
            <button
              type="button"
              className="locateBtn"
              onClick={handleLocate}
              disabled={isLocating}
            >
              {isLocating ? 'Localizando…' : '📍 Minha localização'}
            </button>

            {userLocation ? (
              <button
                type="button"
                className="clearBtn"
                onClick={() => setUserLocation(null)}
              >
                Remover
              </button>
            ) : null}
          </div>

          {locationError ? (
            <p className="locateError">{locationError}</p>
          ) : null}
        </section>

        {/* ---- mapa ---- */}
        <section className="mapShell">
          <Map geoJSON={route.geoJSON} userLocation={userLocation} />
        </section>
      </main>

      <style jsx>{`
        /* height fixo: evita scroll e garante que o mapa ocupe o restante */
        .page {
          height: 100dvh;
          overflow: hidden;
          background: #E2E5F0;
          display: grid;
          grid-template-rows: auto auto 1fr;
        }

        /* ---- topbar ---- */
        .topbar {
          padding: 10px 12px;
          background: #111799;
          color: #fff;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .backLink {
          min-height: 44px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0 14px;
          border-radius: 999px;
          background: #fff;
          color: #111799;
          text-decoration: none;
          font-weight: 700;
          font-size: 0.88rem;
          white-space: nowrap;
          transition: background 0.15s, color 0.15s;
        }

        .backLink:hover,
        .backLink:focus-visible {
          background: #17E3CB;
          color: #191B23;
        }

        .titleWrap {
          min-width: 0;
        }

        h1 {
          margin: 0;
          font-size: clamp(0.9rem, 3.6vw, 1.2rem);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        /* ---- barra de informações ---- */
        .infoBar {
          padding: 8px 12px;
          background: #fff;
          border-bottom: 1px solid #c2c7d8;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
        }

        .routeStats {
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 1;
          min-width: 0;
        }

        .badge {
          background: #111799;
          color: #fff;
          border-radius: 999px;
          padding: 3px 10px;
          font-size: 0.75rem;
          font-weight: 700;
          white-space: nowrap;
        }

        .distance {
          color: #44495C;
          font-size: 0.8rem;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        /* ---- botões de geolocalização ---- */
        .locateGroup {
          display: flex;
          gap: 6px;
          flex-shrink: 0;
        }

        .locateBtn,
        .clearBtn {
          min-height: 36px;
          padding: 0 12px;
          border-radius: 10px;
          font: inherit;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
          border: none;
          transition: background 0.15s, color 0.15s, border-color 0.15s;
        }

        .locateBtn {
          background: #111799;
          color: #fff;
        }

        .locateBtn:hover,
        .locateBtn:focus-visible {
          background: #17E3CB;
          color: #191B23;
        }

        .locateBtn:disabled {
          opacity: 0.65;
          cursor: wait;
        }

        .clearBtn {
          background: transparent;
          color: #44495C;
          border: 1px solid #c2c7d8;
        }

        .clearBtn:hover,
        .clearBtn:focus-visible {
          border-color: #17E3CB;
          color: #191B23;
        }

        .locateError {
          width: 100%;
          margin: 2px 0 0;
          padding: 6px 10px;
          background: #ffeceb;
          border: 1px solid #ffc9c4;
          border-radius: 8px;
          color: #9b1c1c;
          font-size: 0.78rem;
        }

        /* ---- mapa ---- */
        .mapShell {
          min-height: 0;   /* crucial para que o 1fr não estoure */
          overflow: hidden;
        }

        @media (min-width: 768px) {
          .topbar {
            padding: 12px 16px;
          }

          .infoBar {
            padding: 10px 16px;
          }

          .locateBtn,
          .clearBtn {
            min-height: 40px;
            font-size: 0.85rem;
          }
        }
      `}</style>
    </>
  );
}

export async function getStaticPaths() {
  const routes = getAllRoutesMeta();

  return {
    paths: routes.map((route) => ({
      params: { slug: route.slug },
    })),
    fallback: false,
  };
}

export async function getStaticProps({ params }) {
  const route = getRouteBySlug(params.slug);

  if (!route) {
    return {
      notFound: true,
    };
  }

  return {
    props: {
      route,
    },
  };
}
