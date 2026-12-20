import { useEffect, useId, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { geocodeAddress } from '../api/geocode';
import { useDebounce } from '../hooks/useDebounce';

/**
 * Address autocomplete backed by /api/geocode.
 * Supports keyboard ArrowUp/ArrowDown/Enter/Escape navigation and requires
 * picking a suggestion so coordinates stay valid.
 */
export default function AddressInput({
  id: providedId,
  label = 'Address',
  initialAddress = '',
  initialLocation = null,
  onSelect,
  required = false,
}) {
  const autoId = useId();
  const id = providedId || autoId;
  const listboxId = `${id}-listbox`;

  const [query, setQuery] = useState(initialAddress);
  const [confirmedText, setConfirmedText] = useState(initialAddress);
  const [hasValidCoords, setHasValidCoords] = useState(
    Boolean(initialLocation?.coordinates?.length === 2)
  );
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchedEmpty, setSearchedEmpty] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const wrapRef = useRef(null);
  const debouncedQuery = useDebounce(query, 600);

  useEffect(() => {
    setQuery(initialAddress);
    setConfirmedText(initialAddress);
    setHasValidCoords(Boolean(initialLocation?.coordinates?.length === 2));
  }, [initialAddress, initialLocation]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed.length < 3 || trimmed === confirmedText) {
      setSuggestions([]);
      setSearching(false);
      setSearchedEmpty(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    setSearchedEmpty(false);
    setLookupError('');

    geocodeAddress(trimmed)
      .then((data) => {
        if (!cancelled) {
          const list = data.results || [];
          setSuggestions(list);
          setSearchedEmpty(list.length === 0);
          setActiveIndex(list.length > 0 ? 0 : -1);
          setOpen(true);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLookupError(err.message || 'Address lookup failed. Try again.');
          setSuggestions([]);
          setOpen(false);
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
    setSearchedEmpty(false);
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
    setSearchedEmpty(false);
    setOpen(false);
    setActiveIndex(-1);
    setLookupError('');
    onSelect({
      addressText: item.displayName,
      location: {
        type: 'Point',
        coordinates: [item.lng, item.lat],
      },
    });
  }

  function handleKeyDown(e) {
    if (!open || suggestions.length === 0) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      handlePick(suggestions[activeIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div className="vm-field vm-address-wrap" ref={wrapRef}>
      <label htmlFor={id} className="vm-label">
        {label}
      </label>
      <input
        id={id}
        type="text"
        className="vm-input"
        placeholder="Type at least 3 characters and pick a match"
        value={query}
        onChange={handleTextChange}
        onKeyDown={handleKeyDown}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open && (suggestions.length > 0 || searchedEmpty)}
        aria-controls={listboxId}
        aria-activedescendant={
          open && activeIndex >= 0 ? `${id}-opt-${activeIndex}` : undefined
        }
        autoComplete="off"
        required={required}
      />

      {searching && <p className="vm-help">Searching...</p>}
      {!searching && lookupError && (
        <p className="vm-field-error" role="alert">
          {lookupError}
        </p>
      )}
      {!searching && searchedEmpty && !hasValidCoords && (
        <p className="vm-help">No matches found. Try adding a city or neighbourhood.</p>
      )}
      {!searching && !searchedEmpty && !hasValidCoords && query.trim().length > 0 && (
        <p className="vm-help vm-help-warn">
          Select a suggested address to lock in coordinates.
        </p>
      )}
      {hasValidCoords && (
        <p className="vm-help vm-help-confirmed">
          <MapPin size={14} aria-hidden="true" />
          <span>Location selected: {confirmedText}</span>
        </p>
      )}

      {open && (suggestions.length > 0 || searchedEmpty) && (
        <ul id={listboxId} className="vm-suggestions" role="listbox" aria-label="Address suggestions">
          {suggestions.length === 0 ? (
            <li className="vm-suggestion-empty">No matches</li>
          ) : (
            suggestions.map((item, idx) => (
              <li
                key={`${item.lat}-${item.lng}-${idx}`}
                id={`${id}-opt-${idx}`}
                role="option"
                aria-selected={idx === activeIndex}
              >
                <button
                  type="button"
                  className={`vm-suggestion-btn ${idx === activeIndex ? 'is-active' : ''}`}
                  title={item.displayName}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handlePick(item)}
                >
                  <MapPin size={14} aria-hidden="true" />
                  <span className="vm-suggestion-text">{item.displayName}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
