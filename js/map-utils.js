let mapWindow = null;

export function openMapWindow({ listingId, query = '', area = '' } = {}) {
  const params = new URLSearchParams();
  if (area) params.set('area', area);
  if (query) params.set('q', query);
  if (listingId) params.set('listing', listingId);

  const queryString = params.toString();
  const url = `map.html${queryString ? `?${queryString}` : ''}`;

  if (mapWindow && !mapWindow.closed) {
    mapWindow.location.href = url;
    mapWindow.focus();
    return mapWindow;
  }

  mapWindow = window.open(
    url,
    'gulfcoastFsboMap',
    'width=1024,height=720,menubar=no,toolbar=no,location=no,status=no,resizable=yes,scrollbars=yes',
  );

  return mapWindow;
}
