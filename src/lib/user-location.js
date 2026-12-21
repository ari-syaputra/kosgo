const USER_LOCATION_KEY = 'kosgo:user-location:v1';
const EARTH_RADIUS_KM = 6371;
export const USER_LOCATION_EVENT = 'kosgo:user-location-changed';

export function readUserLocation() {
  if (typeof window === 'undefined') return null;

  try {
    const savedLocation = JSON.parse(window.sessionStorage.getItem(USER_LOCATION_KEY));
    const latitude = Number(savedLocation?.latitude);
    const longitude = Number(savedLocation?.longitude);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    ) {
      return null;
    }

    return { latitude, longitude };
  } catch {
    return null;
  }
}

export function saveUserLocation(location) {
  if (typeof window === 'undefined') return;

  try {
    window.sessionStorage.setItem(USER_LOCATION_KEY, JSON.stringify(location));
    window.dispatchEvent(new CustomEvent(USER_LOCATION_EVENT, { detail: location }));
  } catch {
    // Location sorting still works for the current page if storage is unavailable.
  }
}

export function requestAndSaveUserLocation() {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Browser ini tidak mendukung akses lokasi.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const location = { latitude: coords.latitude, longitude: coords.longitude };
        saveUserLocation(location);
        resolve(location);
      },
      (error) => {
        const messages = {
          1: 'Izin lokasi ditolak. Aktifkan izin lokasi browser.',
          2: 'Lokasi tidak dapat ditentukan. Periksa layanan lokasi perangkat.',
          3: 'Permintaan lokasi terlalu lama. Coba lagi.',
        };
        reject(new Error(messages[error.code] || 'Gagal mendapatkan lokasi Anda.'));
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 }
    );
  });
}

export function getDistanceKm(from, to) {
  const latitude = Number(to?.latitude);
  const longitude = Number(to?.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDelta = toRadians(latitude - from.latitude);
  const longitudeDelta = toRadians(longitude - from.longitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(latitude)) *
      Math.sin(longitudeDelta / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(Math.min(1, haversine)));
}

export function sortByDistance(items, location) {
  if (!location) return items;

  return items
    .map((item) => ({ ...item, distanceKm: getDistanceKm(location, item) }))
    .sort((first, second) => {
      const firstDistance = first.distanceKm ?? Number.POSITIVE_INFINITY;
      const secondDistance = second.distanceKm ?? Number.POSITIVE_INFINITY;
      return firstDistance - secondDistance;
    });
}