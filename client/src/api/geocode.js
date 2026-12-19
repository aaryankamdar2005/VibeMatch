import { request } from './http';

export function geocodeAddress(query) {
  return request(`/geocode?q=${encodeURIComponent(query)}`);
}
