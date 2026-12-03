import React, { useState, useRef, useCallback } from 'react';
import { X, Crosshair, MapPin, Plus, Minus, Check, Link2, Loader2 } from 'lucide-react';
import {
  latLngToTile,
  tileToLatLng,
  parseMapCoordinates,
} from '../utils/parseMapCoords';

const TILE_SIZE = 256;
const DEFAULT_LAT = 41.311081;
const DEFAULT_LNG = 69.240562;

export default function LocationPickerModal({
  isOpen,
  initialLat,
  initialLng,
  lang = 'uz',
  onSelect,
  onClose,
}) {
  const [center, setCenter] = useState({
    lat: Number.isFinite(initialLat) ? initialLat : DEFAULT_LAT,
    lng: Number.isFinite(initialLng) ? initialLng : DEFAULT_LNG,
  });
  const [zoom, setZoom] = useState(16);
  const [linkInput, setLinkInput] = useState('');
  const [linkError, setLinkError] = useState('');
  const [isLocating, setIsLocating] = useState(false);

  const dragRef = useRef({ active: false, startX: 0, startY: 0, startTileX: 0, startTileY: 0 });

  const handlePointerDown = useCallback(
    (e) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      const { x, y } = latLngToTile(center.lat, center.lng, zoom);
      dragRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        startTileX: x,
        startTileY: y,
      };
    },
    [center.lat, center.lng, zoom]
  );

  const handlePointerMove = useCallback(
    (e) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      const nextTileX = dragRef.current.startTileX - dx / TILE_SIZE;
      const nextTileY = dragRef.current.startTileY - dy / TILE_SIZE;
      const next = tileToLatLng(nextTileX, nextTileY, zoom);
      setCenter({
        lat: Math.max(-85, Math.min(85, next.lat)),
        lng: ((next.lng + 540) % 360) - 180,
      });
    },
    [zoom]
  );

  const handlePointerUp = useCallback(() => {
    dragRef.current.active = false;
  }, []);

  if (!isOpen) return null;

  const handleDetectGps = () => {
    if (!navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCenter({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setZoom(17);
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleApplyLink = () => {
    const parsed = parseMapCoordinates(linkInput);
    if (!parsed) {
      setLinkError(
        lang === 'ru'
          ? 'Не найдены координаты в ссылке или тексте'
          : lang === 'en'
            ? 'Could not find coordinates in link or text'
            : 'Havola yoki matndan koordinata topilmadi'
      );
      return;
    }
    setLinkError('');
    setCenter(parsed);
    setZoom(17);
  };

  const { x: tileX, y: tileY } = latLngToTile(center.lat, center.lng, zoom);
  const baseTileX = Math.floor(tileX);
  const baseTileY = Math.floor(tileY);
  const offsetX = (tileX - baseTileX) * TILE_SIZE;
  const offsetY = (tileY - baseTileY) * TILE_SIZE;
  const maxTile = Math.pow(2, zoom);

  const tiles = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const tx = ((baseTileX + dx) % maxTile + maxTile) % maxTile;
      const ty = baseTileY + dy;
      if (ty >= 0 && ty < maxTile) {
        tiles.push({
          key: `${zoom}-${tx}-${ty}`,
          tx,
          ty,
          left: dx * TILE_SIZE - offsetX,
          top: dy * TILE_SIZE - offsetY,
        });
      }
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
      <div className="bg-surface text-ink border border-border rounded-t-3xl sm:rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black text-ink">
              {lang === 'ru'
                ? 'Укажите точку на карте'
                : lang === 'en'
                  ? 'Pick location on map'
                  : 'Xaritadan salon joyini belgilang'}
            </h3>
            <p className="text-xs text-muted">
              {lang === 'ru'
                ? 'Передвигайте карту под метку'
                : lang === 'en'
                  ? 'Drag the map under the pin'
                  : 'Xaritani surib, belgini bino ustiga qo‘ying'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full bg-surface-2 hover:bg-border flex items-center justify-center text-muted hover:text-ink transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Slippy Map */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative w-full h-72 bg-surface-2 overflow-hidden touch-none cursor-grab active:cursor-grabbing select-none"
        >
          <div className="absolute left-1/2 top-1/2 pointer-events-none">
            {tiles.map((t) => (
              <img
                key={t.key}
                src={`https://tile.openstreetmap.org/${zoom}/${t.tx}/${t.ty}.png`}
                alt=""
                draggable={false}
                className="absolute max-w-none w-[256px] h-[256px]"
                style={{ left: `${t.left}px`, top: `${t.top}px` }}
              />
            ))}
          </div>

          {/* Center Pin */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full pointer-events-none flex flex-col items-center z-10">
            <div className="w-9 h-9 rounded-full bg-primary text-on-primary shadow-lg border-2 border-white flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="w-2 h-2 rounded-full bg-ink/60 mt-0.5" />
          </div>

          {/* Zoom & GPS controls */}
          <div className="absolute right-3 top-3 flex flex-col space-y-1.5 z-20">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(18, z + 1))}
              aria-label="Zoom in"
              className="w-9 h-9 rounded-xl bg-surface/95 border border-border shadow-md flex items-center justify-center text-ink hover:bg-surface-2"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(10, z - 1))}
              aria-label="Zoom out"
              className="w-9 h-9 rounded-xl bg-surface/95 border border-border shadow-md flex items-center justify-center text-ink hover:bg-surface-2"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleDetectGps}
              disabled={isLocating}
              aria-label="My GPS"
              className="w-9 h-9 rounded-xl bg-info-bg border border-info/30 shadow-md flex items-center justify-center text-info"
              title="GPS"
            >
              {isLocating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Crosshair className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Paste Google/Yandex Maps link or coordinates */}
        <div className="p-4 space-y-3">
          <div>
            <label className="block text-xs font-bold text-ink-2 mb-1">
              {lang === 'ru'
                ? 'Или вставьте ссылку Google / Yandex Maps:'
                : lang === 'en'
                  ? 'Or paste Google / Yandex Maps link:'
                  : 'Yoki Google / Yandex Maps havolasini joylang:'}
            </label>
            <div className="flex items-center space-x-2">
              <div className="relative flex-1">
                <Link2 className="w-4 h-4 text-muted absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={linkInput}
                  onChange={(e) => {
                    setLinkInput(e.target.value);
                    setLinkError('');
                  }}
                  placeholder="https://yandex.uz/maps/... yoki 41.311, 69.240"
                  className="w-full pl-9 pr-3 py-2 bg-surface-2 border border-border rounded-xl text-xs text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyLink}
                className="px-3 py-2 bg-surface-2 hover:bg-border border border-border rounded-xl text-xs font-bold text-ink transition-colors"
              >
                {lang === 'ru' ? 'Найти' : lang === 'en' ? 'Find' : 'Topish'}
              </button>
            </div>
            {linkError && <p className="text-xs text-danger mt-1">{linkError}</p>}
          </div>

          <div className="flex items-center justify-between text-xs text-muted bg-surface-2 px-3 py-2 rounded-xl border border-border">
            <span>
              {lang === 'ru' ? 'Координаты:' : lang === 'en' ? 'Coordinates:' : 'Tanlangan nuqta:'}
            </span>
            <span className="font-mono font-bold text-ink">
              {center.lat.toFixed(6)}, {center.lng.toFixed(6)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              onSelect({
                lat: Number(center.lat.toFixed(6)),
                lng: Number(center.lng.toFixed(6)),
              });
              onClose();
            }}
            className="w-full py-3 bg-primary hover:bg-primary-hover text-on-primary font-black text-sm rounded-2xl shadow-sm active:scale-[0.98] transition-all flex items-center justify-center space-x-2"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            <span>
              {lang === 'ru'
                ? 'Выбрать эту точку'
                : lang === 'en'
                  ? 'Confirm this location'
                  : 'Shu nuqtani tanlash'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
