# Events App

A flexible, client-side web application for displaying events in a responsive, filterable grid.

## Features

-   **Event Cards**: Beautiful Material Design-style cards.
-   **Search & Filter**: Real-time search by name, description, category, and tags.
-   **Sorting**: Sort events by date, name, or category.
-   **Favorites**: Save events to your favorites list (persisted locally).
-   **Theming**: Easily customizable color palette and fonts via `theme.json`.
-   **Recursive Fetching**: Supports fetching events from multiple chained URLs.

## Quick Start

### Prerequisites
-   A modern web browser (Chrome, Firefox, Safari, Edge).
-   A local static file server (recommended).

### Installation

1.  Clone or download this repository.
2.  Navigate to the project directory.

### Running the App

Since this application uses `fetch` to load JSON configuration and data files, it works best when served via a web server rather than opening `index.html` directly from the file system (due to CORS restrictions in some browsers).

#### Option 1: Using Python (Recommended)
If you have Python installed:

```bash
# Python 3
python3 -m http.server

# Python 2
python -m SimpleHTTPServer
```

Then open your browser to `http://localhost:8000`.

#### Option 2: Using VS Code Live Server
1.  Open the project folder in VS Code.
2.  Install the "Live Server" extension.
3.  Right-click `index.html` and select "Open with Live Server".

#### Option 3: Using Node.js (http-server)
If you have Node.js installed:

```bash
npx http-server .
```

## Configuration

### `config.json`
Controls the application's behavior.

```json
{
    "initialEventsUrl": "events.json",  // URL to fetch events from
    "maxRecursiveDepth": 3,             // Max depth for recursive fetching
    "maxRequests": 20,                  // Max total requests to prevent loops
    "themeConfigUrl": "theme.json"      // Path to theme configuration
}
```

### `theme.json`
Controls the application's look and feel.

```json
{
    "colors": {
        "primary": "#465bc3",
        ...
    },
    "cardPalette": [ ... ] // Colors for event cards
}
```

### Data Format
The app expects an array of event objects or URL strings (for recursion).

**Event Object:**
```json
{
    "name": "Event Name",
    "startDate": "YYYY-MM-DD",
    "startTime": "HH:mm",
    "description": "...",
    "category": "Category",
    "tags": ["tag1", "tag2"],
    "registrationUrl": "https://..."
}
```

## Deployment

To deploy this app to production:

1.  **Static Hosting**: Upload all files (`index.html`, `style.css`, `app.js`, `*.json`) to any static hosting provider such as:
    -   GitHub Pages
    -   Netlify
    -   Vercel
    -   Amazon S3
    -   Apache / Nginx web server directory

2.  **CORS**: If your `initialEventsUrl` points to an external domain, ensure that server sends appropriate CORS headers (`Access-Control-Allow-Origin: *`).

## License
[MIT](LICENSE)
