import { NextResponse } from 'next/server';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';

function getCity(address = {}) {
  return address.city || address.town || address.village || address.municipality || address.county || address.state_district || '';
}

function toLocation(data, fallbackCoordinates = null) {
  const address = data && typeof data === 'object' && !Array.isArray(data) ? data.address || {} : {};
  const street = [address.house_number, address.road].filter(Boolean).join(' ');
  const locality = address.suburb || address.neighbourhood || address.quarter || '';
  const city = getCity(address);
  const label = [street, locality, city].filter(Boolean).join(', ') || data?.display_name || '';
  const resolvedLatitude = Number(data?.lat);
  const resolvedLongitude = Number(data?.lon);
  const hasResolvedCoordinates = Number.isFinite(resolvedLatitude) &&
    Number.isFinite(resolvedLongitude) &&
    Math.abs(resolvedLatitude) <= 90 &&
    Math.abs(resolvedLongitude) <= 180;
  const latitude = hasResolvedCoordinates ? resolvedLatitude : fallbackCoordinates?.lat;
  const longitude = hasResolvedCoordinates ? resolvedLongitude : fallbackCoordinates?.lon;
  const resolvedAddress = label || (fallbackCoordinates
    ? `Titik lokasi ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
    : '');

  return {
    latitude,
    longitude,
    address: resolvedAddress.slice(0, 191),
    city: city.slice(0, 100),
    displayName: data?.display_name || resolvedAddress,
  };
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q')?.trim();
  const latitude = Number(searchParams.get('lat'));
  const longitude = Number(searchParams.get('lon'));
  const hasCoordinates = searchParams.has('lat') && searchParams.has('lon');

  if ((!query && !hasCoordinates) || (hasCoordinates && (
    !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 || Math.abs(longitude) > 180
  ))) {
    return NextResponse.json({ error: 'Lokasi tidak valid.' }, { status: 400 });
  }

  const url = hasCoordinates
    ? new URL(`${NOMINATIM_URL}/reverse`)
    : new URL(`${NOMINATIM_URL}/search`);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('addressdetails', '1');

  if (hasCoordinates) {
    url.searchParams.set('lat', String(latitude));
    url.searchParams.set('lon', String(longitude));
  } else {
    url.searchParams.set('q', query);
    url.searchParams.set('countrycodes', 'id');
    url.searchParams.set('limit', '5');
  }

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'KosGo/1.0 (location-picker)',
        Accept: 'application/json',
      },
      cache: 'no-store',
    });
    if (!response.ok) {
      return NextResponse.json({ error: 'Layanan peta sedang tidak tersedia.' }, { status: 502 });
    }

    const result = await response.json();
    if (hasCoordinates) {
      return NextResponse.json({ location: toLocation(result, { lat: latitude, lon: longitude }) });
    }

    return NextResponse.json({ locations: result.map(toLocation) });
  } catch {
    return NextResponse.json({ error: 'Lokasi gagal dicari. Coba lagi sebentar.' }, { status: 502 });
  }
}