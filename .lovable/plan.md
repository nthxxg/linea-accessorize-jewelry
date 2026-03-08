
## Modules 2 & 3: Search Autocomplete + Search History

### Context
- The existing search overlay in `Navigation.tsx` (lines 337–375) is a basic inline `div` with a plain `<input>` and popular search pills. It is controlled by `isSearchOpen` state.
- The `Command` palette components are already available in `src/components/ui/command.tsx` (cmdk library).
- The `--gold` CSS variable is `36 47% 61%` = `#C9A96E`.
- No `SearchAutocomplete.tsx` exists yet — both files will be created fresh.
- `Navigation.tsx` will replace the old search overlay block (lines 337–375) with `<SearchAutocomplete>`.

---

### Files to Create / Modify

**1. `src/hooks/useSearchHistory.ts` — NEW**

```ts
const KEY = "linea-search-history";
const MAX = 8;

export function useSearchHistory() {
  const [history, setHistory] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(KEY) || "[]"); }
    catch { return []; }
  });

  const save = (items: string[]) => {
    setHistory(items);
    localStorage.setItem(KEY, JSON.stringify(items));
  };

  const addSearch = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    const deduped = [trimmed, ...history.filter(h => h !== trimmed)].slice(0, MAX);
    save(deduped);
  };

  const removeSearch = (q: string) => save(history.filter(h => h !== q));
  const clearHistory = () => save([]);

  return { history, addSearch, removeSearch, clearHistory };
}
```

Pre-populate localStorage is handled by a one-time `useEffect` on mount (only if key doesn't exist yet) inside the hook, inserting the 5 mock terms.

---

**2. `src/components/header/SearchAutocomplete.tsx` — NEW**

Props:
```ts
interface SearchAutocompleteProps {
  onClose: () => void;
}
```

**Mock data (static at module level):**
```ts
const MOCK_PRODUCTS: SearchSuggestion[] = [ /* 8 products */ ]
const MOCK_CATEGORIES: SearchSuggestion[] = [ /* 5 categories */ ]
const POPULAR_TERMS: SearchSuggestion[] = [ /* 4 terms */ ]
```

**State:**
- `query: string` — controlled input value (raw, not debounced)
- `debouncedQuery: string` — updated after 300ms via `useEffect` + `setTimeout`
- `isLoading: boolean` — true during the 300ms debounce window (set true on query change, false when debounced resolves)
- `commandRef` — for click-outside detection

**Filtered results** (`useMemo` on `debouncedQuery`):
```ts
const filteredProducts = useMemo(() => /* filter MOCK_PRODUCTS by name/brand */, [debouncedQuery]);
const filteredCategories = useMemo(() => /* filter MOCK_CATEGORIES */, [debouncedQuery]);
```

**Structure:**
```
<div ref={commandRef} className="absolute top-full left-0 right-0 bg-nav border-b z-50">
  <div className="max-w-2xl mx-auto px-6 py-4">
    <Command shouldFilter={false}>

      {/* Custom Input Row (not CommandInput — need gold focus ring + X button) */}
      <div className="relative flex items-center border border-border rounded-xl h-12 px-4
                      focus-within:border-[#C9A96E] transition-colors">
        <Search size={18} className="text-muted-foreground mr-3" />
        <input
          autoFocus
          value={query}
          onChange={e => { setQuery(e.target.value); setIsLoading(true); }}
          onKeyDown={handleKeyDown}  // Enter → addSearch + console.log; Escape → onClose
          placeholder="Search jewelry, categories..."
          className="flex-1 bg-transparent outline-none text-sm"
        />
        {query && (
          <button onClick={() => setQuery('')}>
            <X size={16} className="text-muted-foreground hover:text-foreground" />
          </button>
        )}
      </div>

      <CommandList className="max-h-[400px] mt-2">

        {/* Skeleton during debounce loading */}
        {isLoading && query && <SkeletonRows />}

        {/* Empty state */}
        {!isLoading && debouncedQuery && filteredProducts.length === 0 && filteredCategories.length === 0 && (
          <CommandEmpty>No results for "{debouncedQuery}"…</CommandEmpty>
        )}

        {/* Recent Searches (shown when query is empty) */}
        {!query && history.length > 0 && (
          <CommandGroup heading={<RecentHeading />}>
            {history.map(item => <RecentItem key={item} term={item} />)}
          </CommandGroup>
        )}

        {/* Products group */}
        {!isLoading && filteredProducts.length > 0 && (
          <CommandGroup heading="Products">
            {filteredProducts.slice(0, 5).map(p => <ProductItem key={p.id} product={p} />)}
          </CommandGroup>
        )}

        {/* Categories group */}
        {!isLoading && filteredCategories.length > 0 && (
          <CommandGroup heading="Categories">
            {filteredCategories.slice(0, 3).map(c => <CategoryItem key={c.id} cat={c} />)}
          </CommandGroup>
        )}

        {/* Popular Searches (always shown) */}
        {!isLoading && (
          <CommandGroup heading="Popular Searches">
            {POPULAR_TERMS.map(t => <PopularItem key={t.id} term={t} />)}
          </CommandGroup>
        )}

      </CommandList>

      {/* Footer row */}
      {debouncedQuery && (
        <div className="border-t px-4 py-2 text-xs text-muted-foreground flex items-center gap-1">
          Press <kbd className="bg-muted rounded px-1 text-[#C9A96E]">Enter</kbd>
          to search for "{debouncedQuery}"
        </div>
      )}

    </Command>
  </div>
</div>
```

**Keyword highlight helper:**
```ts
function highlight(text: string, keyword: string) {
  // Split on keyword (case-insensitive), wrap matches in <span style gold color>
}
```

**Click-outside logic:** `useEffect` with `mousedown` listener on `document`; if click target is outside `commandRef`, call `onClose()`.

---

**3. `src/components/header/Navigation.tsx` — EDIT (lines 337–375)**

Replace the old search overlay block with:
```tsx
{isSearchOpen && (
  <SearchAutocomplete onClose={() => setIsSearchOpen(false)} />
)}
```

Add import at top:
```tsx
import SearchAutocomplete from "./SearchAutocomplete";
```

No other changes needed to Navigation.tsx.

---

### Design details
- `CommandItem` hover: override with `data-[selected=true]:bg-[#FDF8F0]` via className
- Price in gold: `text-[#C9A96E] font-medium`
- Product thumbnail: `w-10 h-10 rounded object-cover`
- Category icon: `Folder` from lucide, size 16, muted
- Popular icon: `TrendingUp` from lucide, size 16, muted
- Recent icon: `Clock` from lucide, size 16, muted
- Skeleton rows: 3 `div` elements with `animate-pulse bg-muted h-10 rounded-lg my-1`
- The component is self-contained — `useSearchHistory` is imported inside `SearchAutocomplete.tsx`
