# Events App – Specification Document

## 1. Overview

**App Name:** (TBD)  
**Description:** A client-side web application that displays events using Material Design-style multi-colored cards. Events are fetched from a remote URL, which may return event objects directly or return additional URLs to recursively request. The UI supports search, filtering, sorting, theming, and favoriting.

---

## 2. Data Flow & API Behavior

### Initial Fetch
The application performs an initial GET request to a configured URL. The response must be an array. If the array contains **event objects**, the app treats them as events. If the array contains **strings**, each string is treated as another URL to fetch.

### Recursive Behavior
When URLs are returned:
- Each URL is fetched in turn.
- Responses can again be event objects or more URLs.
- A visited-URL set prevents duplicate requests.
- Optional maximum recursion depth or request limit prevents infinite loops.
- Recursion ends when no new URLs remain.

### Error Handling
- Individual failed URLs do not break the full process.
- Errors are surfaced to the user via non-blocking notifications.

---

## 3. Event Data Model (Narrative Schema)

Each event object must include:
- **name** – string, human-readable title  
- **startDate** – string in `YYYY-MM-DD` format  
- **endDate** – string in `YYYY-MM-DD` format  
- **startTime** – string in `HH:mm` 24-hour format  
- **endTime** – string in `HH:mm` 24-hour format  
- **description** – long-form text, may support HTML/markdown  
- **category** – string representing the primary classification  
- **tags** – array of strings used for filtering  
- **registrationUrl** – URI linking to event signup  

Optional recommended fields:
- **location** – virtual or physical location as a string  
- **imageUrl** – URI to event banner or image  
- **id** – unique identifier; generate client-side when missing  

All fields beyond these should be ignored to maintain schema consistency.

---

## 4. UI & UX Requirements

### Event Cards
- Material Design aesthetic with shadows, rounded corners, hover states, and ripple effects.
- Cards use colors from a rotating or category-mapped palette.
- Each card displays name, dates/times, category, tags (as chips), truncated description, registration link, and a favorite icon.
- Cards are arranged in a responsive grid:
  - Desktop: 3–4 columns  
  - Tablet: 2 columns  
  - Mobile: 1 column  

### Interactivity
- Clicking a card may expand its description.
- Registration button opens in a new tab.
- Favorite icon toggles persistence in local storage.

---

## 5. Search, Filter, and Sort

### Search
Search should update results live (debounced), matching on:
- Name  
- Description  
- Category  
- Tags  

### Filter
Filters should be combinable and include:
- Category dropdown or chip selector  
- Tag multi-select chip interface  

### Sort
Sorting options:
- Start date (ascending / descending)  
- Name (A–Z / Z–A)  
- Category (alphabetical)  
- Default: nearest upcoming event  

---

## 6. Theming System

### CSS Variable Base Theme
The app uses CSS variables for all theme colors and fonts. The initial theme:

```css
:root {
--primary: #465bc3;
--secondary: #c3ae46;
--accent: #28367b;
--background: #ffffff;
--surface: #f1f1f4;
--text: #000000;
--heading-font: "Nunito", sans-serif;
--body-font: "Playfair Display", sans-serif;
}
```

### JSON Theme File
A separate JSON file defines the theme in a simple key–value structure. It includes:
- Primary, secondary, accent, background, surface, and text colors  
- Heading and body font declarations  
- A list of card palette colors used for multi-colored cards  

Upon load, the app maps values from the JSON into CSS variables to allow theme swapping without code changes.

---

## 7. Favorites (Local Storage)

- Favorites are stored under a localStorage key such as `"favoriteEvents"`.
- The value is an array of event IDs.
- On startup, the app loads this list and marks cards accordingly.
- The UI should allow filtering by “Favorites only.”
- Data persists across sessions and does not depend on the API.

---

## 8. Client-Side Features

### State Management
The app maintains the following state:
- Full list of fetched events  
- Favorites  
- Active filters  
- Search query  
- Sort option  
- Loading / error indicators  

Derived state:
- Filtered + searched + sorted results are computed on the fly.

### Caching (Optional)
- Events may be cached in localStorage or IndexedDB with a timestamp.
- If cache age is within a configurable TTL, the UI may load instantly from cache while refreshing in the background.

### Accessibility
- Keyboard navigation supported for all cards and buttons.
- ARIA labels for favorite toggles and interactive elements.
- Theme colors validated for contrast where possible.

### Progressive Web App (Optional)
- Optional manifest and service worker.
- Offline mode can display cached events.
- Installable via browser.

---

## 9. Configuration Options
A JSON or JS configuration object defines:
- Initial events URL  
- Maximum recursion depth  
- Maximum number of recursive requests  
- Cache TTL duration  
- Theme JSON path  
- Whether to enable PWA features  

Example fields:
- `initialEventsUrl`  
- `maxRecursiveDepth`  
- `maxRequests`  
- `cacheTtlMinutes`  
- `themeConfigUrl`  
- `enablePwa`

---

## 10. Non-Functional Requirements

- **Performance:** UI should remain smooth with large datasets (up to ~1k events).  
- **Security:** Only GET requests used; sanitize HTML in descriptions.  
- **Maintainability:** Clear separation between fetching, state management, presentation, and theming.  

---

## 11. Summary

This specification outlines a flexible, themable, event-driven client-side application that recursively fetches data, displays events as Material Design cards, and supports essential user interactions such as search, filtering, sorting, and favoriting. The app emphasizes maintainability, accessibility, and extensibility, with the option to incorporate caching and PWA features.
