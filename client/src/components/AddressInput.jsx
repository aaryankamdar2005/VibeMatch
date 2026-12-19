import { useEffect, useState } from 'react';
import { geocodeAddress } from '../api/geocode';
import { useDebounce } from '../hooks/useDebounce';

/**
 * Address autocomplete backed by /api/geocode.
 * Requires the user to pick one suggestion so coordinates are always validated.
 */
export default function AddressInput({
  id = 'address-input',
  label = 'Address',
  initialAddress = '',
  initialLocation = null,
  onSelect,
  required = false,
}) {
  const [query, setQuery] = useState(initialAddress);
  const [confirmedText, setConfirmedText] = useState(initialAddress);
  const [hasValidCoords, setHasValidCoords] = useState(Boolean(initialLocation?.coordinates?.length === 2));
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [open, setOpen] = useState(false);

  const debouncedQuery = useDebounce(query, 600);

  useEffect(() => {
    setQuery(initialAddress);
    setConfirmedText(initialAddress);
    setHasValidCoords(Boolean(initialLocation?.coordinates?.length === 2));
  }, [initialAddress, initialLocation]);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed.length < 3 || trimmed === confirmedText) {
      setSuggestions([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    setLookupError('');

    geocodeAddress(trimmed)
      .then((data) => {
        if (!cancelled) {
          setSuggestions(data.results || []);
          setOpen(true);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLookupError(err.message || 'Address lookup failed');
          setSuggestions([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setSearching(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, confirmedText]);

  function handleTextChange(e) {
    const next = e.target.value;
    setQuery(next);
    if (next !== confirmedText) {
      setHasValidCoords(false);
      onSelect(null);
    }
  }

  function handlePick(item) {
    setQuery(item.displayName);
    setConfirmedText(item.displayName);
    setHasValidCoords(true);
    setSuggestions([]);
    setOpen(false);
    setLookupError('');
    onSelect({
      addressText: item.displayName,
      location: {
        type: 'Point',
        coordinates: [item.lng, item.lat], // GeoJSON [lng, lat]
      },
    });
  }

  return (
    <div className="form-field address-wrap">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="text"
        className="input"
        placeholder="Type at least 3 characters and pick a suggestion..."
        value={query}
        onChange={handleTextChange}
        autoComplete="off"
        required={required}
      />

      {searching && <span className="help-text">Searching addresses...</span>}
      {lookupError && (
        <span className="help-text" style={{ color: 'var(--danger)' }}>
          {lookupError}
        </span>
      )}
      {!searching && !hasValidCoords && query.trim().length > 0 && (
        <span className="help-text" style={{ color: 'var(--warning)' }}>
          Select a suggested address from the dropdown to set coordinates.
        </span>
      )}
      {hasValidCoords && (
        <span className="help-text" style={{ color: 'var(--success)' }}>
          Location coordinates locked in.
        </span>
      )}

      {open && suggestions.length > 0 && (
        <ul className="suggestions-list" role="listbox" aria-label="Address suggestions">
          {suggestions.map((item, idx) => (
            <li key={`${item.lat}-${item.lng}-${idx}`}>
              <button
                type="button"
                className="suggestion-btn"
                onClick={() => handlePick(item)}
              >
                {item.displayName}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
