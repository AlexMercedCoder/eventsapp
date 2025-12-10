/**
 * Events App Logic
 */

// State
const state = {
    config: {},
    theme: {},
    allEvents: [],
    visitedUrls: new Set(),
    favorites: new Set(),
    filters: {
        search: '',
        category: '',
        tags: new Set(),
        favoritesOnly: false
    },
    sortBy: 'date-asc',
    isLoading: true
};

// DOM Elements
let elements = {};

function initializeElements() {
    if (typeof document === 'undefined') return;

    elements = {
        app: document.getElementById('app'),
        eventsGrid: document.getElementById('events-grid'),
        searchInput: document.getElementById('search-input'),
        categoryFilter: document.getElementById('category-filter'),
        sortSelect: document.getElementById('sort-select'),
        favoritesToggle: document.getElementById('favorites-toggle'),
        tagsContainer: document.getElementById('tags-filter-container'),
        loadingIndicator: document.getElementById('loading-indicator'),
        noResults: document.getElementById('no-results'),
        errorContainer: document.getElementById('error-container')
    };
}

/**
 * Initialization
 */
async function init() {
    initializeElements();
    try {
        await loadConfig();
        await loadTheme();
        loadFavorites();
        setupEventListeners();

        // Start fetching events
        if (state.config.initialEventsUrl) {
            await fetchEventsRecursive(state.config.initialEventsUrl);
        } else {
            showError('No initial events URL configured.');
        }

    } catch (error) {
        console.error('Initialization error:', error);
        showError('Failed to initialize application.');
    } finally {
        console.error('Init finished. Updating UI.');
        state.isLoading = false;
        updateUI();
    }
}

/**
 * Load Configuration
 */
async function loadConfig() {
    try {
        console.error('Loading config.json...');
        const response = await fetch('config.json');
        state.config = await response.json();
        console.error('Config loaded:', JSON.stringify(state.config));
    } catch (e) {
        console.error('Error loading config:', e);
        // Fallback defaults
        state.config = {
            maxRecursiveDepth: 3,
            maxRequests: 20
        };
    }
}

/**
 * Load Theme
 */
async function loadTheme() {
    try {
        // If config specifies a theme URL, use it, otherwise default to theme.json
        const themeUrl = state.config.themeConfigUrl || 'theme.json';
        const response = await fetch(themeUrl);
        state.theme = await response.json();
        applyTheme(state.theme);
    } catch (e) {
        console.error('Error loading theme:', e);
    }
}

/**
 * Apply Theme to CSS Variables
 */
function applyTheme(theme) {
    const root = document.documentElement;

    if (theme.colors) {
        Object.entries(theme.colors).forEach(([key, value]) => {
            root.style.setProperty(`--${key}`, value);
        });
    }

    if (theme.fonts) {
        if (theme.fonts.heading) root.style.setProperty('--heading-font', theme.fonts.heading);
        if (theme.fonts.body) root.style.setProperty('--body-font', theme.fonts.body);
    }
}

/**
 * Load Favorites from LocalStorage
 */
function loadFavorites() {
    const stored = localStorage.getItem('favoriteEvents');
    if (stored) {
        try {
            const ids = JSON.parse(stored);
            state.favorites = new Set(ids);
        } catch (e) {
            console.error('Error parsing favorites:', e);
        }
    }
}

/**
 * Save Favorites to LocalStorage
 */
function saveFavorites() {
    localStorage.setItem('favoriteEvents', JSON.stringify([...state.favorites]));
}

/**
 * Setup Event Listeners
 */
function setupEventListeners() {
    elements.searchInput.addEventListener('input', debounce((e) => {
        state.filters.search = e.target.value;
        renderEvents();
    }, 300));

    elements.categoryFilter.addEventListener('change', (e) => {
        state.filters.category = e.target.value;
        renderEvents();
    });

    elements.sortSelect.addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        renderEvents();
    });

    elements.favoritesToggle.addEventListener('click', () => {
        state.filters.favoritesOnly = !state.filters.favoritesOnly;
        elements.favoritesToggle.classList.toggle('active', state.filters.favoritesOnly);
        elements.favoritesToggle.setAttribute('aria-pressed', state.filters.favoritesOnly);
        renderEvents();
    });
}

/**
 * Recursive Data Fetching
 */
async function fetchEventsRecursive(url, depth = 0) {
    // Check recursion limits
    if (depth > state.config.maxRecursiveDepth) {
        console.warn(`Max recursion depth reached at ${url}`);
        return;
    }

    // Check if URL already visited
    if (state.visitedUrls.has(url)) {
        return;
    }
    state.visitedUrls.add(url);

    // Check total request limit (approximate)
    if (state.visitedUrls.size > state.config.maxRequests) {
        console.warn('Max requests limit reached');
        return;
    }

    try {
        console.error(`Fetching ${url}...`);
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        console.error(`Response received from ${url}. Parsing JSON...`);
        const data = await response.json();
        console.error(`JSON parsed from ${url}. Items: ${data.length}`);

        if (!Array.isArray(data)) {
            console.warn(`Expected array at ${url}, got ${typeof data}`);
            return;
        }
        console.error(`Fetched ${data.length} items from ${url}`);

        // Process the array
        const eventPromises = [];

        for (const item of data) {
            if (typeof item === 'string') {
                // It's a URL, recurse
                eventPromises.push(fetchEventsRecursive(item, depth + 1));
            } else if (typeof item === 'object' && item !== null) {
                // It's an event object
                processEvent(item);
            }
        }

        // Wait for all recursive calls at this level
        await Promise.all(eventPromises);

    } catch (error) {
        console.error(`Error fetching ${url}:`, error);
        showError(`Failed to fetch data from ${url}`);
    }
}

/**
 * Process a single event object
 */
function processEvent(eventData) {
    // Validate required fields (basic check)
    if (!eventData.name || !eventData.startDate) {
        return;
    }

    // Generate ID if missing
    if (!eventData.id) {
        eventData.id = generateId(eventData);
    }

    // Normalize data
    const event = {
        ...eventData,
        tags: Array.isArray(eventData.tags) ? eventData.tags : [],
        category: eventData.category || 'Uncategorized'
    };

    // Add to state
    state.allEvents.push(event);
}

/**
 * Generate a unique ID for an event
 */
function generateId(event) {
    return `${event.name}-${event.startDate}`.replace(/\s+/g, '-').toLowerCase();
}

/**
 * Update UI (Global refresh)
 */
function updateUI() {
    elements.loadingIndicator.classList.toggle('hidden', !state.isLoading);

    // Only render if not loading
    if (!state.isLoading) {
        renderFilters();
        renderEvents();
    }
}

/**
 * Render Events Grid
 */
function renderEvents() {
    console.error('Filters:', JSON.stringify({
        search: state.filters.search,
        category: state.filters.category,
        tagsSize: state.filters.tags.size,
        favoritesOnly: state.filters.favoritesOnly
    }));

    let events = [...state.allEvents];

    // 1. Filter
    events = events.filter(event => {
        // Search
        if (state.filters.search) {
            const term = state.filters.search.toLowerCase();
            const matchesSearch =
                event.name.toLowerCase().includes(term) ||
                (event.description && event.description.toLowerCase().includes(term)) ||
                event.category.toLowerCase().includes(term) ||
                event.tags.some(tag => tag.toLowerCase().includes(term));

            if (!matchesSearch) return false;
        }

        // Category
        if (state.filters.category && event.category !== state.filters.category) {
            return false;
        }

        // Tags (AND logic - must have all selected tags)
        if (state.filters.tags.size > 0) {
            const hasAllTags = [...state.filters.tags].every(tag => event.tags.includes(tag));
            // Note: state.filters.tags tracks *available* tags, but we need a separate set for *selected* tags.
            // Correction: The state structure defined earlier has `tags: new Set()`. 
            // I need to clarify if that's for *available* or *selected*.
            // Based on `renderFilters` logic I'm about to write, let's assume `state.filters.tags` stores SELECTED tags.
            // The *available* tags should be derived from `state.allEvents`.

            // Let's fix the state initialization in `processEvent` to NOT add to `state.filters.tags`.
            // Instead, we derive available tags dynamically.

            if (!hasAllTags) return false;
        }

        // Favorites
        if (state.filters.favoritesOnly && !state.favorites.has(event.id)) {
            return false;
        }

        return true;
    });

    console.error('Events after filter:', events.length);

    // 2. Sort
    events.sort((a, b) => {
        switch (state.sortBy) {
            case 'date-asc':
                return new Date(a.startDate) - new Date(b.startDate);
            case 'date-desc':
                return new Date(b.startDate) - new Date(a.startDate);
            case 'name-asc':
                return a.name.localeCompare(b.name);
            case 'name-desc':
                return b.name.localeCompare(a.name);
            case 'category-asc':
                return a.category.localeCompare(b.category);
            default:
                return 0;
        }
    });

    // 3. Render
    elements.eventsGrid.innerHTML = '';

    if (events.length === 0) {
        elements.noResults.classList.remove('hidden');
    } else {
        elements.noResults.classList.add('hidden');
        events.forEach(event => {
            elements.eventsGrid.appendChild(createEventCard(event));
        });
    }
}

/**
 * Create Event Card HTML Element
 */
function createEventCard(event) {
    const card = document.createElement('div');
    card.className = 'event-card';

    const isFavorite = state.favorites.has(event.id);
    const categoryColor = getCategoryColor(event.category);

    // Format dates
    const dateStr = formatDate(event.startDate);
    const timeStr = event.startTime ? formatTime(event.startTime) : '';

    card.innerHTML = `
        <div class="card-header" style="border-left: 6px solid ${categoryColor}">
            <h3>${event.name}</h3>
            <button class="favorite-btn" aria-label="${isFavorite ? 'Remove from favorites' : 'Add to favorites'}" data-id="${event.id}">
                <span class="material-icons">${isFavorite ? 'favorite' : 'favorite_border'}</span>
            </button>
        </div>
        <div class="card-body">
            <div class="event-date">
                <span class="material-icons">calendar_today</span>
                <span>${dateStr}</span>
            </div>
            ${timeStr ? `
            <div class="event-time">
                <span class="material-icons">schedule</span>
                <span>${timeStr}</span>
            </div>` : ''}
            ${event.location ? `
            <div class="event-location">
                <span class="material-icons">place</span>
                <span>${event.location}</span>
            </div>` : ''}
            
            <div class="event-description">
                ${event.description || 'No description available.'}
            </div>
            
            ${event.tags && event.tags.length > 0 ? `
            <div class="tags-container" style="margin-top: auto; padding-top: 8px;">
                ${event.tags.map(tag => `<span class="tag-chip" style="font-size: 0.75rem; padding: 2px 8px;">${tag}</span>`).join('')}
            </div>` : ''}
        </div>
        <div class="card-footer">
            <span class="category-badge" style="color: ${categoryColor}">${event.category}</span>
            ${event.registrationUrl ? `<a href="${event.registrationUrl}" target="_blank" class="register-link">Register</a>` : ''}
        </div>
    `;

    // Add event listeners
    const favBtn = card.querySelector('.favorite-btn');
    favBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(event.id);
    });

    // Expand description on click
    card.addEventListener('click', (e) => {
        if (e.target.tagName !== 'A' && e.target.tagName !== 'BUTTON' && !e.target.closest('button')) {
            const desc = card.querySelector('.event-description');
            desc.classList.toggle('expanded');
        }
    });

    return card;
}

/**
 * Render Filter Controls
 */
function renderFilters() {
    // Categories
    const categories = new Set(state.allEvents.map(e => e.category));
    const currentCat = state.filters.category;

    elements.categoryFilter.innerHTML = '<option value="">All Categories</option>';
    [...categories].sort().forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        if (cat === currentCat) option.selected = true;
        elements.categoryFilter.appendChild(option);
    });

    // Tags
    // Collect all unique tags from all events
    const allTags = new Set();
    state.allEvents.forEach(e => {
        if (e.tags) e.tags.forEach(t => allTags.add(t));
    });

    // We need to maintain the *selected* tags in state.filters.tags
    // But we need to render *all* available tags as chips

    // Clear current chips but keep the container structure if needed
    elements.tagsContainer.innerHTML = '';

    if (allTags.size > 0) {
        [...allTags].sort().forEach(tag => {
            const chip = document.createElement('span');
            chip.className = `tag-chip ${state.filters.tags.has(tag) ? 'active' : ''}`;
            chip.textContent = tag;
            chip.addEventListener('click', () => toggleTagFilter(tag));
            elements.tagsContainer.appendChild(chip);
        });
    }
}

/**
 * Toggle Favorite
 */
function toggleFavorite(id) {
    if (state.favorites.has(id)) {
        state.favorites.delete(id);
    } else {
        state.favorites.add(id);
    }
    saveFavorites();
    renderEvents(); // Re-render to update icons
}

/**
 * Toggle Tag Filter
 */
function toggleTagFilter(tag) {
    if (state.filters.tags.has(tag)) {
        state.filters.tags.delete(tag);
    } else {
        state.filters.tags.add(tag);
    }
    renderFilters(); // Re-render chips to show active state
    renderEvents(); // Re-render events
}

/**
 * Helper: Get Color for Category
 */
function getCategoryColor(category) {
    if (!state.theme.cardPalette || state.theme.cardPalette.length === 0) {
        return 'var(--primary)';
    }

    // Simple hash to pick a color consistently
    let hash = 0;
    for (let i = 0; i < category.length; i++) {
        hash = category.charCodeAt(i) + ((hash << 5) - hash);
    }

    const index = Math.abs(hash) % state.theme.cardPalette.length;
    return state.theme.cardPalette[index];
}

/**
 * Helper: Format Date
 */
function formatDate(dateStr) {
    if (!dateStr) return '';
    const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateStr).toLocaleDateString(undefined, options);
}

/**
 * Helper: Format Time
 */
function formatTime(timeStr) {
    if (!timeStr) return '';
    return timeStr; // Already in HH:mm, could add AM/PM logic if needed
}

/**
 * Utility: Debounce
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Utility: Show Error
 */
function showError(message) {
    elements.errorContainer.textContent = message;
    elements.errorContainer.classList.remove('hidden');
    setTimeout(() => {
        elements.errorContainer.classList.add('hidden');
    }, 5000);
}

// Start App
if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', init);
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        state,
        init,
        loadConfig,
        loadTheme,
        applyTheme,
        fetchEventsRecursive,
        processEvent,
        generateId,
        updateUI,
        renderEvents,
        createEventCard,
        renderFilters,
        toggleFavorite,
        toggleTagFilter,
        getCategoryColor,
        formatDate,
        formatTime,
        // Mockable elements for testing
        setElements: (newElements) => Object.assign(elements, newElements)
    };
}
