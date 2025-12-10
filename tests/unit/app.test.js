const app = require('../../app');

describe('Events App Unit Tests', () => {

    beforeEach(() => {
        // Reset state before each test
        app.state.allEvents = [];
        app.state.favorites = new Set();
        app.state.filters = {
            search: '',
            category: '',
            tags: new Set(),
            favoritesOnly: false
        };
        app.state.visitedUrls = new Set();

        // Mock DOM elements
        document.body.innerHTML = `
            <div id="events-grid"></div>
            <div id="no-results" class="hidden"></div>
            <div id="loading-indicator"></div>
            <select id="category-filter"></select>
            <div id="tags-filter-container"></div>
        `;

        app.setElements({
            eventsGrid: document.getElementById('events-grid'),
            noResults: document.getElementById('no-results'),
            loadingIndicator: document.getElementById('loading-indicator'),
            categoryFilter: document.getElementById('category-filter'),
            tagsContainer: document.getElementById('tags-filter-container')
        });
    });

    test('generateId creates unique ID from name and date', () => {
        const event = { name: 'Test Event', startDate: '2026-01-01' };
        const id = app.generateId(event);
        expect(id).toBe('test-event-2026-01-01');
    });

    test('processEvent adds event to state and normalizes data', () => {
        const rawEvent = {
            name: 'My Event',
            startDate: '2026-05-05',
            tags: ['Fun']
        };

        app.processEvent(rawEvent);

        expect(app.state.allEvents.length).toBe(1);
        expect(app.state.allEvents[0].id).toBe('my-event-2026-05-05');
        expect(app.state.allEvents[0].category).toBe('Uncategorized');
    });

    test('processEvent ignores invalid events', () => {
        const invalidEvent = { name: 'No Date' };
        app.processEvent(invalidEvent);
        expect(app.state.allEvents.length).toBe(0);
    });

    test('toggleFavorite adds and removes IDs', () => {
        const id = 'event-1';

        // Add
        app.toggleFavorite(id);
        expect(app.state.favorites.has(id)).toBe(true);

        // Remove
        app.toggleFavorite(id);
        expect(app.state.favorites.has(id)).toBe(false);
    });

    test('getCategoryColor returns consistent colors', () => {
        app.state.theme = {
            cardPalette: ['#ff0000', '#00ff00', '#0000ff']
        };

        const color1 = app.getCategoryColor('Tech');
        const color2 = app.getCategoryColor('Tech');
        const color3 = app.getCategoryColor('Art');

        expect(color1).toBe(color2); // Consistent
        expect(app.state.theme.cardPalette).toContain(color1);
    });

    test('renderEvents filters by search term', () => {
        app.state.allEvents = [
            { id: '1', name: 'Alpha', startDate: '2026-01-01', tags: [], category: 'A' },
            { id: '2', name: 'Beta', startDate: '2026-01-02', tags: [], category: 'B' }
        ];

        app.state.filters.search = 'alp';
        app.renderEvents();

        const grid = document.getElementById('events-grid');
        expect(grid.children.length).toBe(1);
        expect(grid.innerHTML).toContain('Alpha');
    });
});
