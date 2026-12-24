import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import L from "leaflet";
import {
  Circle,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Vite does not resolve Leaflet's default icon paths, so they are set here.
const listingIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const campusIcon = L.divIcon({
  className: "",
  html:
    '<div style="background:#0F766E;color:#fff;font:600 12px Inter,sans-serif;padding:4px 8px;border-radius:10px;text-align:center;white-space:nowrap;">Search area</div>',
  iconSize: [86, 26],
  iconAnchor: [43, 13],
});

const osmIcon = L.divIcon({
  className: "",
  html:
    '<div style="width:14px;height:14px;border-radius:9999px;background:#F4694C;border:2px solid #FFFFFF;box-shadow:0 1px 4px rgba(0,0,0,0.35);"></div>',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
  popupAnchor: [0, -8],
});

// GeoJSON stores [longitude, latitude]. Leaflet needs [latitude, longitude].
function toLatLng(listing) {
  const c = listing.location?.coordinates;
  if (!Array.isArray(c) || c.length !== 2) return null;
  return [c[1], c[0]];
}

function directionsUrl(from, to) {
  return `https://www.google.com/maps/dir/?api=1&origin=${from[0]},${from[1]}&destination=${to[0]},${to[1]}`;
}

function FitToPins({ campus, points, radiusKm, singlePoint, pickerPosition }) {
  const map = useMap();
  useEffect(() => {
    if (pickerPosition) {
      map.setView(pickerPosition, 15);
      return;
    }
    if (singlePoint) {
      map.setView(singlePoint, 15);
      return;
    }
    // toBounds takes the full side length in metres, so the radius is doubled.
    const bounds = L.latLng(campus[0], campus[1]).toBounds(radiusKm * 2000);
    points.forEach((p) => bounds.extend(p));
    map.fitBounds(bounds, { padding: [24, 24] });
  }, [map, campus, points, radiusKm, singlePoint, pickerPosition]);
  return null;
}

function MapClickHandler({ onSelectLocation }) {
  useMapEvents({
    click(e) {
      if (onSelectLocation) {
        onSelectLocation(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

export default function ListingsMap({
  campus,
  campusName,
  radiusKm = 3,
  listings = [],
  osmPlaces = [],
  singleListing = null,
  pickerPosition = null,
  onSelectLocation = null,
}) {
  const singlePos = useMemo(
    () => (singleListing ? toLatLng(singleListing) : null),
    [singleListing]
  );

  const campusPos = useMemo(
    () => pickerPosition || (campus ? [campus.lat, campus.lng] : singlePos),
    [pickerPosition, campus, singlePos]
  );

  const pins = useMemo(
    () =>
      listings
        .map((l) => ({ listing: l, pos: toLatLng(l) }))
        .filter((x) => x.pos),
    [listings]
  );

  const points = useMemo(() => {
    const listPts = pins.map((p) => p.pos);
    const osmPts = osmPlaces.map((op) => [op.latitude, op.longitude]);
    return [...listPts, ...osmPts];
  }, [pins, osmPlaces]);

  if (!campusPos) return null;

  return (
    <div
      role="region"
      aria-label={
        singleListing
          ? `Map location of ${singleListing.title}`
          : `Map of listings near ${campusName}`
      }
      className="isolate overflow-hidden rounded-card border border-ink/10"
    >
      <MapContainer
        center={campusPos}
        zoom={singlePos ? 15 : 14}
        scrollWheelZoom={false}
        style={{ height: singlePos ? "18rem" : "26rem", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {onSelectLocation && <MapClickHandler onSelectLocation={onSelectLocation} />}

        {pickerPosition ? (
          <Marker position={pickerPosition} icon={listingIcon} alt="Selected property location">
            <Popup>
              Selected coordinates: {pickerPosition[0].toFixed(5)}, {pickerPosition[1].toFixed(5)}
            </Popup>
          </Marker>
        ) : singlePos && singleListing ? (
          <Marker position={singlePos} icon={listingIcon} alt={singleListing.title}>
            <Popup>
              <strong>{singleListing.title}</strong>
              <br />
              {singleListing.address}
            </Popup>
          </Marker>
        ) : (
          <>
            <Circle
              center={campusPos}
              radius={radiusKm * 1000}
              pathOptions={{ color: "#0F766E", weight: 2, fillOpacity: 0.08 }}
            />
            <Marker
              position={campusPos}
              icon={campusIcon}
              zIndexOffset={1000}
              alt={`Search centre: ${campusName}`}
            >
              <Popup>
                <strong>{campusName}</strong>
                <br />
                Search centre
              </Popup>
            </Marker>

            {pins.map(({ listing, pos }) => (
              <Marker
                key={listing._id}
                position={pos}
                icon={listingIcon}
                zIndexOffset={500}
                alt={listing.title}
              >
                <Popup>
                  <strong>{listing.title}</strong>
                  <br />
                  Rent: {listing.sharingOptions?.length > 1 ? "From " : ""}Rs. {Number(listing.rent).toLocaleString("en-IN")}
                  {listing.distanceKm !== undefined && (
                    <>
                      <br />
                      {listing.distanceKm} km straight-line from {campusName}
                    </>
                  )}
                  <br />
                  <Link to={`/listings/${listing._id}`} className="font-semibold text-brand underline">
                    View listing
                  </Link>
                  <br />
                  <a
                    href={directionsUrl(campusPos, pos)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-brand underline"
                  >
                    Get directions
                  </a>
                </Popup>
              </Marker>
            ))}

            {osmPlaces.map((op) => {
              const pos = [op.latitude, op.longitude];
              return (
                <Marker
                  key={op.id}
                  position={pos}
                  icon={osmIcon}
                  zIndexOffset={100}
                  alt={`Unverified OpenStreetMap entry: ${op.name}`}
                >
                  <Popup>
                    <strong>{op.name}</strong>
                    <br />
                    <span>{op.type} (Unverified, OpenStreetMap)</span>
                    <br />
                    <span>{op.distanceKm} km straight-line</span>
                    <br />
                    <a
                      href={op.osmUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-brand underline"
                    >
                      Open in OpenStreetMap
                    </a>
                    <br />
                    <a
                      href={directionsUrl(campusPos, pos)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-brand underline"
                    >
                      Get directions
                    </a>
                  </Popup>
                </Marker>
              );
            })}
          </>
        )}

        <FitToPins
          campus={campusPos}
          points={points}
          radiusKm={radiusKm}
          singlePoint={singlePos}
          pickerPosition={pickerPosition}
        />
      </MapContainer>
    </div>
  );
}