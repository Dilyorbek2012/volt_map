import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
} from "react";

import {
  Routes,
  Route,
  NavLink,
  Link,
} from "react-router-dom";

import {
  Zap,
  Heart,
  MapPin,
  Search,
  Navigation,
  Map,
  Info,
  LocateFixed,
  Pencil,
  Trash2,
  X,
  Car,
  RefreshCw,
} from "lucide-react";

import L from "leaflet";

import "leaflet/dist/leaflet.css";
import "./App.css";

import {
  allStations,
  colors,
} from "./stations";

const CENTER = [41.311, 69.279];

// Верхнее меню

function Header() {
  return (
    <header className="header">
      <Link to="/" className="logo">
        <div className="logo-icon">
          <Zap size={25} fill="white" />
        </div>

        VoltMap
      </Link>

      <nav>
        <NavLink to="/">
          <Map size={19} />
          Карта
        </NavLink>

        <NavLink to="/favorites">
          <Heart size={19} />
          Избранное
        </NavLink>

        <NavLink to="/about">
          <Info size={19} />
          О проекте
        </NavLink>
      </nav>

      <div className="city">
        <MapPin size={20} />
        Ташкент
      </div>
    </header>
  );
}

// Интерактивная карта

function StationMap({
  list,
  location,
  accuracy,
  selected,
  selectStation,
  manualMode,
  onManualLocation,
  locationType,
}) {
  const container = useRef(null);
  const mapRef = useRef(null);

  useEffect(() => {
    const map = L.map(container.current, {
      zoomControl: true,
    }).setView(CENTER, 12);

    mapRef.current = map;

    L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,

        attribution:
          '&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>',
      }
    ).addTo(map);

    const resize = new ResizeObserver(() => {
      map.invalidateSize();
    });

    resize.observe(container.current);

    return () => {
      resize.disconnect();
      map.remove();
    };
  }, []);

  // Ручной выбор местоположения

  useEffect(() => {
    const map = mapRef.current;

    function handleClick(event) {
      if (!manualMode) return;

      onManualLocation([
        event.latlng.lat,
        event.latlng.lng,
      ]);
    }

    map.on("click", handleClick);

    map.getContainer().style.cursor =
      manualMode ? "crosshair" : "";

    return () => {
      map.off("click", handleClick);
    };
  }, [manualMode, onManualLocation]);

  // Отображение зарядных станций

  useEffect(() => {
    const map = mapRef.current;

    const group = L.layerGroup().addTo(map);

    list.forEach((station) => {
      const color =
        colors[station.name] || "#64748b";

      const isSelected =
        selected?.id === station.id;

      const icon = L.divIcon({
        className: "custom-marker",

        html: `
          <div
            class="marker ${isSelected ? "picked" : ""}"
            style="background:${color}"
          >
            <span>⚡</span>
          </div>
        `,

        iconSize: [38, 38],
        iconAnchor: [19, 38],
      });

      const marker = L.marker(
        [station.lat, station.lng],
        {
          icon,
          title: station.name,
          zIndexOffset: isSelected ? 1000 : 0,
        }
      ).addTo(group);

      const popup = document.createElement("div");

      popup.textContent =
        station.name + " — " + station.address;

      marker.bindPopup(popup);

      marker.on("click", () => {
        if (manualMode) {
          onManualLocation([
            station.lat,
            station.lng,
          ]);

          return;
        }

        selectStation(station);

        document
          .getElementById(`station-${station.id}`)
          ?.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
          });
      });

      if (isSelected && !manualMode) {
        marker.openPopup();
      }
    });

    return () => {
      group.remove();
    };
  }, [
    list,
    selected,
    manualMode,
    selectStation,
    onManualLocation,
  ]);

  // Синяя точка местоположения

  useEffect(() => {
    const map = mapRef.current;

    const group = L.layerGroup().addTo(map);

    if (accuracy && locationType === "gps") {
      L.circle(location, {
        radius: accuracy,
        color: "#2563eb",
        weight: 1,
        fillColor: "#3b82f6",
        fillOpacity: 0.15,
        interactive: false,
      }).addTo(group);
    }

    L.circleMarker(location, {
      radius: 10,
      color: "#ffffff",
      weight: 4,
      fillColor: "#2563eb",
      fillOpacity: 1,
    })
      .addTo(group)
      .bindPopup(
        locationType === "center"
          ? "Центр Ташкента"
          : locationType === "manual"
            ? "Выбранное местоположение"
            : "Ваше местоположение"
      );

    return () => {
      group.remove();
    };
  }, [location, accuracy, locationType]);

  // Перемещение карты к пользователю

  useEffect(() => {
    const map = mapRef.current;

    map.flyTo(
      location,
      locationType === "center" ? 12 : 15,
      { duration: 0.8 }
    );
  }, [location, locationType]);

  // Перемещение к выбранной станции

  useEffect(() => {
    if (!selected) return;

    mapRef.current.flyTo(
      [selected.lat, selected.lng],
      16,
      { duration: 0.8 }
    );
  }, [selected]);

  return (
    <div
      ref={container}
      className="map-container"
    />
  );
}

// Карточка станции

function StationCard({
  station,
  favorite,
  toggleFavorite,
  selected,
  onSelect,
  report,
  editReport,
  now,
}) {
  const color =
    colors[station.name] || "#64748b";

  const status =
    report && now - report.time < 900000
      ? report.status
      : "";

  const price = report?.price
    ? Number(report.price).toLocaleString("ru-RU") +
      " сум/кВт·ч"
    : station.name === "Tok Bor"
      ? "2 850–2 950 сум/кВт·ч"
      : "Уточнить";

  return (
    <div
      id={`station-${station.id}`}
      className={
        selected
          ? "station-card selected"
          : "station-card"
      }
    >
      <div className="card-top">
        <button
          className="station-title"
          onClick={onSelect}
        >
          <div
            className="station-icon"
            style={{
              backgroundColor: color + "20",
              color,
            }}
          >
            <Zap size={26} />
          </div>

          <div>
            <h3>{station.name}</h3>
            <p>{station.address}</p>
          </div>
        </button>

        <button
          className="heart"
          onClick={() => toggleFavorite(station)}
        >
          <Heart
            size={23}
            color={favorite ? "#ef4444" : "#94a3b8"}
            fill={favorite ? "#ef4444" : "none"}
          />
        </button>
      </div>

      <div className="station-details">
        <span>
          <Navigation size={15} />

          {station.distance < 1
            ? Math.round(station.distance * 1000) + " м"
            : station.distance.toFixed(1) + " км"}
        </span>

        {station.power > 0 && (
          <span>
            <Zap size={15} />
            до {station.power} кВт
          </span>
        )}

        {station.capacity > 0 && (
          <span>
            <Car size={15} />
            Мест: {station.capacity}
          </span>
        )}
      </div>

      <div className="station-info">
        <div>
          <small>
            {report?.price ? "Моя цена" : "Цена"}
          </small>

          <strong>{price}</strong>
        </div>

        <div>
          <small>
            {status ? "Моя отметка" : "Занятость"}
          </small>

          <strong
            className={
              status === "free"
                ? "free"
                : status === "busy"
                  ? "busy"
                  : "unknown"
            }
          >
            {status === "free"
              ? "● Свободно"
              : status === "busy"
                ? "● Занято"
                : "● Нет данных"}
          </strong>
        </div>
      </div>

      {report?.note && (
        <p className="note">{report.note}</p>
      )}

      <div className="card-actions">
        {station.link && (
          <a
            href={station.link}
            target="_blank"
            rel="noreferrer"
          >
            Проверить в All Charge
          </a>
        )}

        <button onClick={() => editReport(station)}>
          <Pencil size={15} />
          Изменить
        </button>
      </div>

      <a
        className="route-button"
        target="_blank"
        rel="noreferrer"
        href={
          "https://www.google.com/maps/dir/?api=1&destination=" +
          station.lat +
          "," +
          station.lng
        }
      >
        <Navigation size={18} />
        Проложить маршрут
      </a>
    </div>
  );
}

// Главный компонент

function App() {
  const [location, setLocation] =
    useState(CENTER);

  const [locationType, setLocationType] =
    useState("center");

  const [accuracy, setAccuracy] =
    useState(null);

  const [geoLoading, setGeoLoading] =
    useState(false);

  const [geoError, setGeoError] =
    useState("");

  const [manualMode, setManualMode] =
    useState(false);

  const [selected, setSelected] =
    useState(null);

  const [search, setSearch] =
    useState("");

  const [network, setNetwork] =
    useState("Все");

  const [loading, setLoading] =
    useState(false);

  const [apiMessage, setApiMessage] =
    useState("173 сохранённые станции");

  const [stationList, setStationList] =
    useState(allStations);

  const [now, setNow] =
    useState(Date.now());

  const [editing, setEditing] =
    useState(null);

  const [favorites, setFavorites] = useState(
    () =>
      JSON.parse(
        localStorage.getItem("volt-favorites") || "[]"
      )
  );

  const [reports, setReports] = useState(
    () =>
      JSON.parse(
        localStorage.getItem("volt-reports-v4") || "{}"
      )
  );

  const watchRef = useRef(null);
  const timeoutRef = useRef(null);
  const requestRef = useRef(0);

  // Остановка поиска геолокации

  function stopLocation() {
    requestRef.current += 1;

    if (watchRef.current !== null) {
      navigator.geolocation.clearWatch(
        watchRef.current
      );

      watchRef.current = null;
    }

    clearTimeout(timeoutRef.current);

    setGeoLoading(false);
  }

  // Исправленная геолокация

  function getLocation() {
    if (!navigator.geolocation) {
      setGeoError(
        "Браузер не поддерживает геолокацию"
      );

      return;
    }

    stopLocation();

    setManualMode(false);
    setSelected(null);
    setGeoLoading(true);
    setGeoError("");

    const requestId = requestRef.current;

    let bestAccuracy = Infinity;
    let found = false;

    watchRef.current =
      navigator.geolocation.watchPosition(
        (position) => {
          if (requestId !== requestRef.current) {
            return;
          }

          const {
            latitude,
            longitude,
            accuracy,
          } = position.coords;

          if (accuracy >= bestAccuracy) return;

          bestAccuracy = accuracy;
          found = true;

          setLocation([
            latitude,
            longitude,
          ]);

          setAccuracy(Math.round(accuracy));

          setLocationType("gps");

          if (accuracy > 500) {
            setGeoError(
              "Низкая точность. Выберите точку вручную."
            );
          } else {
            setGeoError("");
          }

          if (accuracy <= 30) {
            stopLocation();
          }
        },

        (error) => {
          if (requestId !== requestRef.current) {
            return;
          }

          if (error.code === 1) {
            setGeoError(
              "Разрешите доступ к геолокации в браузере."
            );

            stopLocation();
          } else if (!found) {
            setGeoError(
              "Не удалось определить местоположение. Выберите точку вручную."
            );
          }
        },

        {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 15000,
        }
      );

    // Поиск наиболее точных координат до 20 секунд

    timeoutRef.current = setTimeout(() => {
      if (requestId !== requestRef.current) return;

      if (!found) {
        setGeoError(
          "Местоположение не найдено. Выберите точку на карте."
        );
      }

      stopLocation();
    }, 20000);
  }

  // Выбор местоположения вручную

  function setManualLocation(position) {
    stopLocation();

    setLocation(position);
    setLocationType("manual");
    setAccuracy(null);
    setSelected(null);
    setManualMode(false);
    setGeoError("");
  }

  function enableManualMode() {
    stopLocation();

    setManualMode(!manualMode);
    setGeoError("");
    setSelected(null);

    if (!manualMode) {
      document
        .querySelector(".map-container")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
    }
  }

  // Получение дополнительных станций через API

  async function loadStations() {
    setLoading(true);

    const query = `
      [out:json][timeout:20];
      nwr["amenity"="charging_station"]
      (41.20,69.12,41.43,69.45);
      out center;
    `;

    const servers = [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter",
    ];

    for (const server of servers) {
      try {
        const response = await fetch(
          server +
            "?data=" +
            encodeURIComponent(query),
          {
            signal: AbortSignal.timeout(12000),
          }
        );

        if (!response.ok) continue;

        const data = await response.json();

        if (!data.elements?.length) continue;

        const result = [...allStations];

        data.elements.forEach((item) => {
          const tags = item.tags || {};

          if (
            ["private", "permit", "no"].includes(
              tags.access
            )
          ) {
            return;
          }

          const point = item.center || item;

          if (
            !Number.isFinite(point.lat) ||
            !Number.isFinite(point.lon)
          ) {
            return;
          }

          let name =
            tags.brand ||
            tags["name:ru"] ||
            tags.name ||
            tags.operator ||
            "Зарядная станция";

          if (/tok ?bor/i.test(name)) {
            name = "Tok Bor";
          }

          if (/greente/i.test(name)) {
            name = "GreenTE";
          }

          const exists = result.some((station) => {
            const distance = L.latLng(
              station.lat,
              station.lng
            ).distanceTo([
              point.lat,
              point.lon,
            ]);

            return (
              distance < 3 ||
              (distance < 20 &&
                station.name.toLowerCase() ===
                  name.toLowerCase())
            );
          });

          if (!exists) {
            result.push({
              id: item.type + item.id,

              name,

              lat: point.lat,

              lng: point.lon,

              address:
                tags["addr:street"] ||
                tags.ref ||
                `${point.lat.toFixed(5)}, ${point.lon.toFixed(5)}`,

              capacity: Number(tags.capacity) || 0,
            });
          }
        });

        setStationList(result);

        setApiMessage(
          `Обновлено через API • ${result.length} станций`
        );

        setLoading(false);

        return;
      } catch {
        // Попытка подключения к следующему серверу
      }
    }

    setApiMessage(
      "API недоступен • Используются сохранённые данные"
    );

    setLoading(false);
  }

  useEffect(() => {
    loadStations();

    const timer = setInterval(() => {
      setNow(Date.now());
    }, 15000);

    return () => {
      clearInterval(timer);

      clearTimeout(timeoutRef.current);

      if (watchRef.current !== null) {
        navigator.geolocation.clearWatch(
          watchRef.current
        );
      }
    };
  }, []);

  // Сохранение избранного

  useEffect(() => {
    localStorage.setItem(
      "volt-favorites",
      JSON.stringify(favorites)
    );
  }, [favorites]);

  // Сохранение цен и статусов

  useEffect(() => {
    localStorage.setItem(
      "volt-reports-v4",
      JSON.stringify(reports)
    );
  }, [reports]);

  function toggleFavorite(station) {
    const exists = favorites.some(
      (item) => item.id === station.id
    );

    if (exists) {
      setFavorites(
        favorites.filter(
          (item) => item.id !== station.id
        )
      );
    } else {
      setFavorites([...favorites, station]);
    }
  }

  function editReport(station) {
    const report = reports[station.id];

    setEditing({
      id: station.id,
      name: station.name,
      price: report?.price || "",
      note: report?.note || "",

      status:
        report &&
        Date.now() - report.time < 900000
          ? report.status
          : "",
    });
  }

  function saveReport(event) {
    event.preventDefault();

    setReports({
      ...reports,

      [editing.id]: {
        price: editing.price,
        status: editing.status,
        note: editing.note,
        time: Date.now(),
      },
    });

    setNow(Date.now());

    setEditing(null);
  }

  function deleteReport() {
    const updated = { ...reports };

    delete updated[editing.id];

    setReports(updated);

    setEditing(null);
  }

  // Расчёт расстояний

  const sortedStations = useMemo(() => {
    return stationList
      .map((station) => ({
        ...station,

        distance:
          L.latLng(location).distanceTo([
            station.lat,
            station.lng,
          ]) / 1000,
      }))
      .sort((a, b) => a.distance - b.distance);
  }, [stationList, location]);

  // Поиск и фильтрация

  const filtered = useMemo(() => {
    return sortedStations.filter((station) => {
      const text = (
        station.name +
        " " +
        station.address
      ).toLowerCase();

      const matchesSearch = text.includes(
        search.trim().toLowerCase()
      );

      const matchesNetwork =
        network === "Все" ||
        (network === "Другие"
          ? station.name !== "Tok Bor"
          : station.name === network);

      return matchesSearch && matchesNetwork;
    });
  }, [sortedStations, search, network]);

  const networks = [
    ...new Set(
      stationList.map((station) => station.name)
    ),
  ].sort();

  // Создание карточек

  function renderCard(station, saved = false) {
    return (
      <StationCard
        key={station.id}
        station={station}

        favorite={favorites.some(
          (item) => item.id === station.id
        )}

        toggleFavorite={toggleFavorite}

        selected={selected?.id === station.id}

        onSelect={() => {
          if (saved) {
            editReport(station);
          } else {
            setSelected(station);

            document
              .querySelector(".map-container")
              ?.scrollIntoView({
                behavior: "smooth",
                block: "center",
              });
          }
        }}

        report={reports[station.id]}

        editReport={editReport}

        now={now}
      />
    );
  }

  return (
    <>
      <Header />

      <Routes>
        <Route
          path="/"
          element={
            <main className="home">
              <aside className="sidebar">
                <h1>Карта зарядок</h1>

                <p className="subtitle">
                  Найдите ближайшую зарядку
                  для электромобиля
                </p>

                <div className="search-box">
                  <Search size={20} />

                  <input
                    placeholder="Поиск станции..."
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setSelected(null);
                    }}
                  />
                </div>

                <div className="filters">
                  <button
                    className={
                      network === "Все"
                        ? "chosen"
                        : ""
                    }
                    onClick={() => {
                      setNetwork("Все");
                      setSelected(null);
                    }}
                  >
                    Все сети
                  </button>

                  <button
                    className={
                      network === "Другие"
                        ? "chosen"
                        : ""
                    }
                    onClick={() => {
                      setNetwork("Другие");
                      setSelected(null);
                    }}
                  >
                    Без Tok Bor
                  </button>

                  <select
                    value={network}
                    onChange={(event) => {
                      setNetwork(event.target.value);
                      setSelected(null);
                    }}
                  >
                    <option value="Все">
                      Оператор
                    </option>

                    <option value="Другие">
                      Другие сети
                    </option>

                    {networks.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="results-header">
                  <h2>
                    Станции ({filtered.length})
                  </h2>

                  <button
                    onClick={getLocation}
                    disabled={geoLoading}
                  >
                    <LocateFixed size={19} />

                    {geoLoading
                      ? "Определяем..."
                      : "Где я?"}
                  </button>
                </div>

                <p className="subtitle">
                  {locationType === "center"
                    ? "Расстояние от центра Ташкента"
                    : locationType === "manual"
                      ? "Местоположение выбрано вручную"
                      : `Точность геолокации: ±${accuracy} м`}
                </p>

                <button
                  onClick={enableManualMode}
                  style={{
                    background: manualMode
                      ? "#172b29"
                      : "#e1f8ef",

                    color: manualMode
                      ? "white"
                      : "#059669",

                    borderRadius: "12px",
                    padding: "12px",
                    marginBottom: "12px",
                    fontWeight: "bold",
                  }}
                >
                  {manualMode
                    ? "Отменить выбор точки"
                    : "📍 Указать местоположение на карте"}
                </button>

                {manualMode && (
                  <p
                    style={{
                      color: "#059669",
                      marginBottom: "12px",
                      fontSize: "14px",
                    }}
                  >
                    Нажмите на карте туда,
                    где вы сейчас находитесь.
                  </p>
                )}

                {geoError && (
                  <p
                    style={{
                      color: "#dc2626",
                      fontSize: "13px",
                      marginBottom: "12px",
                    }}
                  >
                    {geoError}
                  </p>
                )}

                <div className="station-list">
                  {filtered.map((station) =>
                    renderCard(station)
                  )}

                  {filtered.length === 0 && (
                    <div className="empty">
                      Станции не найдены
                    </div>
                  )}
                </div>

                <button
                  className="refresh"
                  onClick={loadStations}
                  disabled={loading}
                >
                  <RefreshCw size={16} />

                  {loading
                    ? "Обновление станций..."
                    : apiMessage}
                </button>
              </aside>

              <StationMap
                list={filtered}
                location={location}
                locationType={locationType}
                accuracy={accuracy}
                selected={selected}
                selectStation={setSelected}
                manualMode={manualMode}
                onManualLocation={setManualLocation}
              />
            </main>
          }
        />

        {/* Избранное */}

        <Route
          path="/favorites"
          element={
            <section className="page">
              <h1>Избранное ❤️</h1>

              <p className="subtitle">
                Ваши сохранённые станции
              </p>

              {favorites.length === 0 ? (
                <div className="empty">
                  <Heart size={50} />

                  <h2>Пока ничего нет</h2>

                  <Link
                    to="/"
                    className="route-button"
                  >
                    Открыть карту
                  </Link>
                </div>
              ) : (
                <div className="favorites-grid">
                  {favorites.map((station) =>
                    renderCard(
                      {
                        ...station,

                        distance:
                          L.latLng(location)
                            .distanceTo([
                              station.lat,
                              station.lng,
                            ]) / 1000,
                      },
                      true
                    )
                  )}
                </div>
              )}
            </section>
          }
        />

        {/* О проекте */}

        <Route
          path="/about"
          element={
            <section className="page">
              <div className="about">
                <Zap size={55} />

                <h1>VoltMap</h1>

                <h2>
                  Карта зарядных станций
                  Ташкента
                </h2>

                <p>
                  VoltMap помогает водителям
                  электромобилей находить ближайшие
                  зарядные станции, сравнивать цены
                  и строить маршруты.
                </p>

                <h3>User Story</h3>

                <p>
                  Как водитель электромобиля,
                  я хочу найти ближайшую зарядную
                  станцию, чтобы зарядить машину
                  и продолжить поездку.
                </p>

                <h3>Количество станций</h3>

                <p>{stationList.length}</p>

                <h3>Технологии</h3>

                <p>
                  React, JavaScript, React Router,
                  Leaflet, CSS, LocalStorage,
                  Overpass API.
                </p>

                <h3>Источники</h3>

                <p>
                  © OpenStreetMap contributors,
                  ODbL. Дополнительные станции
                  All Charge. Тарифы Tok Bor
                  от июня 2026 года.
                </p>

                <p>
                  Занятость отмечается вручную.
                  Перед поездкой проверьте цену
                  и доступность у оператора.
                </p>

                <Link
                  to="/"
                  className="route-button"
                >
                  Открыть карту
                </Link>
              </div>
            </section>
          }
        />
      </Routes>

      {/* Окно изменения цены и занятости */}

      {editing && (
        <div className="overlay">
          <form
            className="modal"
            onSubmit={saveReport}
          >
            <div className="modal-header">
              <h2>{editing.name}</h2>

              <button
                type="button"
                onClick={() => setEditing(null)}
              >
                <X />
              </button>
            </div>

            <label>
              Цена за 1 кВт·ч в сумах
            </label>

            <input
              type="number"
              min="0"
              placeholder="Например, 2950"
              value={editing.price}
              onChange={(event) =>
                setEditing({
                  ...editing,
                  price: event.target.value,
                })
              }
            />

            <label>Занятость</label>

            <select
              value={editing.status}
              onChange={(event) =>
                setEditing({
                  ...editing,
                  status: event.target.value,
                })
              }
            >
              <option value="">
                Нет данных
              </option>

              <option value="free">
                🟢 Свободно
              </option>

              <option value="busy">
                🔴 Занято
              </option>
            </select>

            <label>Заметка</label>

            <textarea
              placeholder="Введите заметку..."
              value={editing.note}
              onChange={(event) =>
                setEditing({
                  ...editing,
                  note: event.target.value,
                })
              }
            />

            <small>
              Ваша отметка занятости действует
              15 минут и видна только вам.
            </small>

            <button
              type="submit"
              className="route-button"
            >
              Сохранить
            </button>

            <button
              type="button"
              className="delete-button"
              onClick={deleteReport}
            >
              <Trash2 size={18} />
              Удалить отметку
            </button>
          </form>
        </div>
      )}
    </>
  );
}

export default App;