// State Management
let allUpdates = [];
let filteredUpdates = [];
let selectedUpdate = null;
let activeCategory = 'all';
let searchQuery = '';

// DOM Elements
const btnRefresh = document.getElementById('btn-refresh');
const refreshIcon = document.getElementById('refresh-icon');
const refreshText = document.getElementById('refresh-text');
const updatesTimeline = document.getElementById('updates-timeline');
const emptyState = document.getElementById('empty-state');
const btnClearFilters = document.getElementById('btn-clear-filters');
const searchInput = document.getElementById('search-input');
const btnClearSearch = document.getElementById('btn-clear-search');
const categoryFilterContainer = document.getElementById('category-filter-container');

// Stats Elements
const valTotal = document.getElementById('val-total');
const valFeatures = document.getElementById('val-features');
const valChanges = document.getElementById('val-changes');
const valAnnouncements = document.getElementById('val-announcements');

// Composer Elements
const composerEmptyTip = document.getElementById('composer-empty-tip');
const composerActiveArea = document.getElementById('composer-active-area');
const composerBadge = document.getElementById('composer-badge');
const composerDate = document.getElementById('composer-date');
const tweetTextarea = document.getElementById('tweet-textarea');
const charProgressBar = document.getElementById('char-progress-bar');
const charCount = document.getElementById('char-count');
const hashtagChipsContainer = document.querySelector('.hashtag-chips');
const btnCopyTweet = document.getElementById('btn-copy-tweet');
const btnPublishTweet = document.getElementById('btn-publish-tweet');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    fetchReleases();
    setupEventListeners();
});

// Event Listeners Configuration
function setupEventListeners() {
    // Refresh action
    btnRefresh.addEventListener('click', () => {
        fetchReleases(true);
    });

    // Reset filters action
    btnClearFilters.addEventListener('click', resetFilters);
    
    // Clear search input action
    btnClearSearch.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        btnClearSearch.style.display = 'none';
        applyFiltersAndRender();
    });

    // Search input typing (debounced)
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().strip ? e.target.value.toLowerCase().trim() : e.target.value.toLowerCase();
        btnClearSearch.style.display = searchQuery ? 'block' : 'none';
        
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            applyFiltersAndRender();
        }, 200);
    });

    // Category Tabs filtering
    categoryFilterContainer.addEventListener('click', (e) => {
        const tab = e.target.closest('.filter-tab');
        if (!tab) return;

        document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        activeCategory = tab.dataset.category;
        applyFiltersAndRender();
    });

    // Tweet text change character counting
    tweetTextarea.addEventListener('input', updateCharCounter);

    // Hashtag toggles
    hashtagChipsContainer.addEventListener('click', (e) => {
        const chip = e.target.closest('.hashtag-chip');
        if (!chip) return;

        chip.classList.toggle('active');
        updateTweetComposition();
    });

    // Copy Tweet Action
    btnCopyTweet.addEventListener('click', copyTweetToClipboard);

    // Publish Tweet Action
    btnPublishTweet.addEventListener('click', publishTweet);
}

// Fetch Release Notes API
async function fetchReleases(forceRefresh = false) {
    // Show Loading
    setLoadingState(true);
    
    try {
        const url = `/api/releases${forceRefresh ? '?refresh=true' : ''}`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.status === 'success' || data.status === 'warning') {
            allUpdates = data.updates || [];
            
            if (data.status === 'warning') {
                showToast(data.message, 'warning');
            } else if (forceRefresh) {
                showToast('Release notes successfully refreshed!', 'success');
            }
            
            updateStatsWidget();
            applyFiltersAndRender();
        } else {
            showToast(data.message || 'Failed to load updates.', 'error');
            showEmptyState(true, 'error');
        }
    } catch (error) {
        console.error('Fetch error:', error);
        showToast('Network error while connecting to Flask API.', 'error');
        showEmptyState(true, 'error');
    } finally {
        setLoadingState(false);
    }
}

// Setup Loading UI State
function setLoadingState(isLoading) {
    if (isLoading) {
        btnRefresh.disabled = true;
        refreshIcon.classList.add('spinning');
        refreshText.innerText = 'Refreshing...';
        
        // Render skeletons
        updatesTimeline.innerHTML = `
            <div class="skeleton-card"></div>
            <div class="skeleton-card"></div>
            <div class="skeleton-card"></div>
        `;
        emptyState.style.display = 'none';
    } else {
        btnRefresh.disabled = false;
        refreshIcon.classList.remove('spinning');
        refreshText.innerText = 'Refresh Feed';
    }
}

// Update Stats UI widget
function updateStatsWidget() {
    valTotal.innerText = allUpdates.length;
    valFeatures.innerText = allUpdates.filter(u => u.type === 'Feature').length;
    valChanges.innerText = allUpdates.filter(u => u.type === 'Change').length;
    
    // Group other announcements and deprecations
    const announcements = allUpdates.filter(u => u.type === 'Announcement' || u.type === 'Deprecation' || u.type === 'Update').length;
    valAnnouncements.innerText = announcements;
}

// Filter Operations
function applyFiltersAndRender() {
    filteredUpdates = allUpdates.filter(update => {
        // Filter by category
        const categoryMatch = activeCategory === 'all' || update.type === activeCategory;
        
        // Filter by search query
        const textToSearch = `${update.date} ${update.type} ${update.text}`.toLowerCase();
        const searchMatch = !searchQuery || textToSearch.includes(searchQuery);
        
        return categoryMatch && searchMatch;
    });

    renderTimeline();
}

// Reset filter tabs and inputs
function resetFilters() {
    searchInput.value = '';
    searchQuery = '';
    btnClearSearch.style.display = 'none';
    
    document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
    document.getElementById('filter-all').classList.add('active');
    activeCategory = 'all';
    
    applyFiltersAndRender();
}

// Render Timeline Feed Cards
function renderTimeline() {
    if (filteredUpdates.length === 0) {
        showEmptyState(true);
        updatesTimeline.innerHTML = '';
        return;
    }

    showEmptyState(false);
    
    updatesTimeline.innerHTML = filteredUpdates.map(update => {
        const isSelected = selectedUpdate && selectedUpdate.date === update.date && selectedUpdate.text === update.text;
        const typeClass = `badge-${update.type.toLowerCase()}`;
        
        return `
            <article class="update-card ${isSelected ? 'selected' : ''}" 
                     data-type="${update.type}" 
                     onclick="selectUpdateCard(this)">
                <div class="card-header">
                    <div class="card-meta">
                        <span class="badge ${typeClass}">${update.type}</span>
                        <time class="card-date" datetime="${update.updated}">${update.date}</time>
                    </div>
                    <div class="card-select-indicator" title="Select this update to compose a Tweet"></div>
                </div>
                <div class="card-body">
                    ${update.content}
                </div>
                <div class="card-footer">
                    <div class="card-actions">
                        <a href="${update.link}" class="card-action-btn" target="_blank" onclick="event.stopPropagation();">
                            <span class="google-symbols" style="font-size: 16px;">open_in_new</span>
                            View Source
                        </a>
                        <button class="card-action-btn tweet-btn" onclick="triggerCardTweet(event)">
                            <span class="google-symbols" style="font-size: 16px;">share</span>
                            Tweet
                        </button>
                    </div>
                </div>
            </article>
        `;
    }).join('');
    
    // Bind data references directly to rendered elements for selection retrieval
    const cards = updatesTimeline.querySelectorAll('.update-card');
    cards.forEach((card, index) => {
        card._updateData = filteredUpdates[index];
    });
}

// Toggle Empty State UI
function showEmptyState(show, mode = 'empty') {
    if (show) {
        emptyState.style.display = 'flex';
        if (mode === 'error') {
            emptyState.querySelector('.empty-icon').innerText = 'error_outline';
            emptyState.querySelector('h2').innerText = 'Connection Error';
            emptyState.querySelector('p').innerText = 'Could not fetch release notes. Check your internet connection and Flask API status.';
        } else {
            emptyState.querySelector('.empty-icon').innerText = 'search_off';
            emptyState.querySelector('h2').innerText = 'No updates matched your filters';
            emptyState.querySelector('p').innerText = 'Try clearing your search query or choosing another category.';
        }
    } else {
        emptyState.style.display = 'none';
    }
}

// Select Card Action
window.selectUpdateCard = function(cardElement) {
    const updateData = cardElement._updateData;
    
    const wasSelected = cardElement.classList.contains('selected');
    
    // Clear all previous selections
    document.querySelectorAll('.update-card').forEach(card => card.classList.remove('selected'));
    
    if (wasSelected) {
        // Toggle selection off
        selectedUpdate = null;
        composerEmptyTip.style.display = 'flex';
        composerActiveArea.style.display = 'none';
    } else {
        // Set new selection
        selectedUpdate = updateData;
        cardElement.classList.add('selected');
        
        composerEmptyTip.style.display = 'none';
        composerActiveArea.style.display = 'block';
        
        // Update Composer Header Detail
        composerBadge.innerText = updateData.type;
        composerBadge.className = `badge badge-${updateData.type.toLowerCase()}`;
        composerDate.innerText = updateData.date;
        
        updateTweetComposition();
    }
};

// Tweet composer generation with smart truncation and hashtags
function updateTweetComposition() {
    if (!selectedUpdate) return;
    
    const activeTags = Array.from(document.querySelectorAll('.hashtag-chip.active'))
        .map(chip => chip.dataset.tag)
        .join(' ');
        
    const emoji = getEmojiForType(selectedUpdate.type);
    const link = selectedUpdate.link || "https://docs.cloud.google.com/bigquery/docs/release-notes";
    
    // Compose tweet and measure lengths
    const prefix = `${emoji} BigQuery ${selectedUpdate.type} (${selectedUpdate.date}):\n\n`;
    const suffix = `\n\nRead details: ${link}\n\n${activeTags}`;
    
    const maxChars = 280;
    const overhead = prefix.length + suffix.length;
    const availableSpace = maxChars - overhead - 6; // safety offset + ellipsis
    
    let descriptionText = selectedUpdate.text;
    
    if (descriptionText.length > availableSpace) {
        descriptionText = descriptionText.substring(0, availableSpace) + "...";
    }
    
    tweetTextarea.value = `${prefix}${descriptionText}${suffix}`;
    updateCharCounter();
}

// Helper to match emojis with updates
function getEmojiForType(type) {
    switch (type) {
        case 'Feature': return '🚀';
        case 'Change': return '🔄';
        case 'Announcement': return '📢';
        case 'Deprecation': return '⚠️';
        default: return '💡';
    }
}

// Char Counter Ring Updates
function updateCharCounter() {
    const maxChars = 280;
    const currentLength = tweetTextarea.value.length;
    const remaining = maxChars - currentLength;
    
    charCount.innerText = remaining;
    
    // Ring Progress Circular updates
    const percent = Math.min((currentLength / maxChars) * 100, 100);
    charProgressBar.setAttribute('stroke-dasharray', `${percent}, 100`);
    
    // Status color updates
    if (remaining < 0) {
        charProgressBar.className.baseVal = 'char-progress-bar error';
        charCount.style.color = 'var(--color-red)';
        btnPublishTweet.disabled = true;
    } else if (remaining < 20) {
        charProgressBar.className.baseVal = 'char-progress-bar warning';
        charCount.style.color = 'var(--color-orange)';
        btnPublishTweet.disabled = false;
    } else {
        charProgressBar.className.baseVal = 'char-progress-bar';
        charCount.style.color = 'var(--color-text-muted)';
        btnPublishTweet.disabled = false;
    }
}

// Button directly on card to quickly trigger tweet composer
window.triggerCardTweet = function(event) {
    event.stopPropagation();
    const card = event.target.closest('.update-card');
    
    // Force select card
    document.querySelectorAll('.update-card').forEach(c => c.classList.remove('selected'));
    selectedUpdate = card._updateData;
    card.classList.add('selected');
    
    composerEmptyTip.style.display = 'none';
    composerActiveArea.style.display = 'block';
    
    composerBadge.innerText = selectedUpdate.type;
    composerBadge.className = `badge badge-${selectedUpdate.type.toLowerCase()}`;
    composerDate.innerText = selectedUpdate.date;
    
    updateTweetComposition();
    
    // Smooth scroll to composer on mobile
    if (window.innerWidth <= 992) {
        composerActiveArea.scrollIntoView({ behavior: 'smooth' });
    }
};

// Clipboard Copy
async function copyTweetToClipboard() {
    const text = tweetTextarea.value;
    try {
        await navigator.clipboard.writeText(text);
        showToast('Tweet text copied to clipboard!', 'success');
    } catch (err) {
        console.error('Clipboard copy error:', err);
        showToast('Failed to copy text automatically.', 'error');
    }
}

// Web Twitter Intent trigger
function publishTweet() {
    const text = encodeURIComponent(tweetTextarea.value);
    const twitterUrl = `https://twitter.com/intent/tweet?text=${text}`;
    window.open(twitterUrl, '_blank', 'noopener,noreferrer');
}

// Toast System
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = 'check_circle';
    if (type === 'error') icon = 'error';
    if (type === 'warning') icon = 'warning';
    
    toast.innerHTML = `
        <span class="google-symbols">${icon}</span>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    
    // Animation Trigger
    setTimeout(() => {
        toast.classList.add('show');
    }, 50);
    
    // Auto Dismiss after 4s
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 4000);
}
