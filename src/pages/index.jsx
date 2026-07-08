import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { getAllRoutesMeta } from '../lib/kmlParser';

function optionSorter(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    return a - b;
  }

  return String(a).localeCompare(String(b));
}

export default function HomePage({ routes }) {
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('');
  const [selectedRoute, setSelectedRoute] = useState('');

  const cityOptions = useMemo(() => {
    const values = new Set(routes.map((route) => route.city));
    return [...values].sort(optionSorter);
  }, [routes]);

  const groupOptions = useMemo(() => {
    const scoped = selectedCity
      ? routes.filter((route) => route.city === selectedCity)
      : routes;

    const values = new Set(scoped.map((route) => route.group));
    return [...values].sort(optionSorter);
  }, [routes, selectedCity]);

  const routeOptions = useMemo(() => {
    const scoped = routes.filter((route) => {
      const cityOk = !selectedCity || route.city === selectedCity;
      const groupOk = !selectedGroup || String(route.group) === selectedGroup;
      return cityOk && groupOk;
    });

    const values = new Set(scoped.map((route) => route.route));
    return [...values].sort(optionSorter);
  }, [routes, selectedCity, selectedGroup]);

  useEffect(() => {
    if (selectedGroup && !groupOptions.some((group) => String(group) === selectedGroup)) {
      setSelectedGroup('');
    }
  }, [selectedGroup, groupOptions]);

  useEffect(() => {
    if (selectedRoute && !routeOptions.some((routeNumber) => String(routeNumber) === selectedRoute)) {
      setSelectedRoute('');
    }
  }, [selectedRoute, routeOptions]);

  const filteredRoutes = useMemo(() => {
    return routes.filter((route) => {
      const cityOk = !selectedCity || route.city === selectedCity;
      const groupOk = !selectedGroup || String(route.group) === selectedGroup;
      const routeOk = !selectedRoute || String(route.route) === selectedRoute;

      return cityOk && groupOk && routeOk;
    });
  }, [routes, selectedCity, selectedGroup, selectedRoute]);

  return (
    <>
      <Head>
        <title>Roterizado | Rotas KML</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main className="page">
        <header className="hero">
          <h1>Rotas KML</h1>
          <p>Filtre por cidade, grupo e rota para navegar rapidamente entre centenas de trajetos.</p>
        </header>

        <section className="panel">
          <details className="filters" open>
            <summary>Filtros</summary>

            <div className="grid">
              <label>
                Cidade
                <select
                  value={selectedCity}
                  onChange={(event) => setSelectedCity(event.target.value)}
                  aria-label="Filtrar por cidade"
                >
                  <option value="">Todas</option>
                  {cityOptions.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Grupo
                <select
                  value={selectedGroup}
                  onChange={(event) => setSelectedGroup(event.target.value)}
                  aria-label="Filtrar por grupo"
                >
                  <option value="">Todos</option>
                  {groupOptions.map((group) => (
                    <option key={group} value={group}>
                      {`G${group}`}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Rota
                <select
                  value={selectedRoute}
                  onChange={(event) => setSelectedRoute(event.target.value)}
                  aria-label="Filtrar por rota"
                >
                  <option value="">Todas</option>
                  {routeOptions.map((routeNumber) => (
                    <option key={routeNumber} value={routeNumber}>
                      {`R${routeNumber}`}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </details>

          <div className="listHeader">
            <strong>{filteredRoutes.length}</strong>
            <span>rotas encontradas</span>
          </div>

          <ul className="routeList">
            {filteredRoutes.map((route) => (
              <li key={route.slug}>
                <Link href={`/rota/${route.slug}`} className="routeLink">
                  <span>{route.displayName}</span>
                  <small>{`ID ${route.id}`}</small>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <style jsx>{`
        .page {
          min-height: 100dvh;
          padding: 16px;
          color: #13261b;
          background:
            radial-gradient(circle at 10% 0%, rgba(139, 207, 168, 0.35), transparent 35%),
            radial-gradient(circle at 90% 10%, rgba(201, 230, 173, 0.3), transparent 40%),
            linear-gradient(180deg, #f6fff7 0%, #eef7f0 100%);
          font-family: 'Poppins', 'Segoe UI', sans-serif;
        }

        .hero {
          margin-bottom: 14px;
        }

        h1 {
          margin: 0;
          font-size: clamp(1.4rem, 4.6vw, 2.2rem);
          line-height: 1.1;
        }

        .hero p {
          margin: 8px 0 0;
          max-width: 60ch;
          color: #2b4634;
        }

        .panel {
          background: rgba(255, 255, 255, 0.86);
          border: 1px solid #cde4d2;
          border-radius: 18px;
          backdrop-filter: blur(6px);
          box-shadow: 0 12px 26px rgba(15, 56, 29, 0.08);
          overflow: hidden;
        }

        .filters {
          border-bottom: 1px solid #dbeadb;
          padding: 12px;
        }

        .filters summary {
          font-weight: 700;
          cursor: pointer;
          min-height: 44px;
          display: flex;
          align-items: center;
        }

        .grid {
          margin-top: 10px;
          display: grid;
          gap: 12px;
        }

        label {
          display: grid;
          gap: 6px;
          font-size: 0.92rem;
          color: #264634;
        }

        select {
          width: 100%;
          min-height: 44px;
          border-radius: 12px;
          border: 1px solid #b8d5be;
          background: #fff;
          padding: 0 12px;
          font: inherit;
          color: #12281d;
        }

        .listHeader {
          padding: 12px;
          display: flex;
          align-items: baseline;
          gap: 8px;
          border-bottom: 1px solid #dbeadb;
          background: rgba(221, 238, 223, 0.45);
        }

        .listHeader strong {
          font-size: 1.1rem;
          color: #0f5b30;
        }

        .routeList {
          margin: 0;
          padding: 0;
          list-style: none;
          max-height: calc(100dvh - 280px);
          overflow: auto;
        }

        .routeLink {
          min-height: 52px;
          padding: 12px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          border-bottom: 1px solid #edf3ee;
          text-decoration: none;
          color: inherit;
          transition: background-color 0.2s ease;
        }

        .routeLink:hover,
        .routeLink:focus-visible {
          background: #f0f8f1;
          outline: none;
        }

        small {
          color: #4a6654;
          white-space: nowrap;
        }

        @media (min-width: 768px) {
          .page {
            padding: 28px;
          }

          .grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }

          .routeList {
            max-height: calc(100dvh - 320px);
          }
        }
      `}</style>
    </>
  );
}

export async function getStaticProps() {
  const routes = getAllRoutesMeta();

  return {
    props: {
      routes,
    },
  };
}
