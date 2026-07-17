// Portfolio App Logic for Sathish Kumar R
// Driven by Credly Badge Data

document.addEventListener('DOMContentLoaded', () => {

    // ─── Guard: ensure data file loaded ───────────────────────────────────────
    if (typeof CREDLY_DATA === 'undefined') {
        console.error('CREDLY_DATA not found – badges-data.js may not have loaded.');
        return;
    }

    // ─── State ────────────────────────────────────────────────────────────────
    let activeCategory = 'all';
    let searchQuery    = '';
    let selectedSkill  = null;
    let showAllSkills  = false;

    const badges     = CREDLY_DATA.badges        || [];
    const skillsList = CREDLY_DATA.skills_summary || [];

    // ─── Element References ───────────────────────────────────────────────────
    const cardsGrid          = document.getElementById('badges-cards-grid');
    const highlightsGrid     = document.getElementById('core-certs-grid');
    const skillsCloudTags    = document.getElementById('skills-cloud-tags');
    const toggleSkillsBtn    = document.getElementById('toggle-skills-btn');
    const clearSkillFilterBtn= document.getElementById('clear-skill-filter');
    const searchInput        = document.getElementById('search-input');
    const searchClearBtn     = document.getElementById('search-clear-btn');
    const activeFiltersInfo  = document.getElementById('active-filters-info');
    const filtersSummaryText = document.getElementById('filters-summary-text');
    const resetAllFiltersBtn = document.getElementById('reset-all-filters-btn');
    const emptyState         = document.getElementById('empty-state');
    const emptyResetBtn      = document.getElementById('empty-reset-btn');

    // Modal
    const badgeModal          = document.getElementById('badge-detail-modal');
    const modalCloseBtn       = document.getElementById('modal-close-btn');
    const modalBadgeImg       = document.getElementById('modal-badge-img');
    const modalBadgeName      = document.getElementById('modal-badge-name');
    const modalBadgeIssuer    = document.getElementById('modal-badge-issuer');
    const modalBadgeIssued    = document.getElementById('modal-badge-issued');
    const modalBadgeExpires   = document.getElementById('modal-badge-expires');
    const modalExpiryContainer= document.getElementById('modal-expiry-container');
    const modalBadgeDesc      = document.getElementById('modal-badge-description');
    const modalBadgeSkills    = document.getElementById('modal-badge-skills');
    const modalCredlyUrl      = document.getElementById('modal-credly-url');

    // ─── Safe Stat Updates (guard for null IDs) ───────────────────────────────
    function setTextById(id, text) {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    }

    setTextById('counter-value',       badges.length);
    setTextById('stat-badges-count',   badges.length);
    setTextById('stat-skills-count',   skillsList.length);   // hero stat card
    setTextById('stat-experience-years', '14+');             // resume stat card

    // ─── Categorisation ───────────────────────────────────────────────────────
    function getBadgeCategories(badge) {
        const name   = (badge.name        || '').toLowerCase();
        const desc   = (badge.description || '').toLowerCase();
        const skills = (badge.skills      || []).map(s => s.toLowerCase());
        const cats   = [];

        // Professional Certifications
        if (name.includes('certification') || name.includes('certified')) {
            cats.push('certifications');
        }

        // Generative AI & Agents
        const aiKw = ['gemini', 'generative ai', 'vertex ai', 'model garden', 'imagen',
                       ' rag', 'dialogflow', 'agent', 'adk', 'cx agent studio',
                       'speech api', 'translation api', 'vision api', 'video intelligence',
                       'tensorflow', 'machine learning'];
        const aiSkillKw = ['artificial intelligence', 'generative ai', 'machine learning',
                           'gemini', 'vertex ai', 'tensorflow', 'responsible ai',
                           'image generation', 'multimodal generation'];

        const matchesAI =
            aiKw.some(kw => name.includes(kw) || desc.includes(kw)) ||
            aiSkillKw.some(kw => skills.includes(kw));

        if (matchesAI) cats.push('genai');

        // Data Engineering & Analytics
        const dataKw = ['bigquery', 'dataflow', 'dataproc', 'looker', 'lookml',
                         'database', 'warehouse', 'data lake', 'analytics', 'alteryx',
                         'dataplex', 'data mesh', 'etl', 'data pipeline', 'data model',
                         'data engineering', 'data cleansing'];
        const dataSkillKw = ['bigquery', 'dataflow', 'data engineering', 'data pipelines',
                              'etl', 'data lakes', 'data warehouses', 'data governance',
                              'data transformation', 'data processing', 'looker', 'alteryx'];

        const matchesData =
            dataKw.some(kw => name.includes(kw) || desc.includes(kw)) ||
            dataSkillKw.some(kw => skills.includes(kw));

        if (matchesData) cats.push('data');

        // Cloud Infrastructure & Security
        const infraKw = ['cloud', 'gke', 'kubernetes', 'networking', 'security', 'iam',
                          'compute engine', 'virtual machine', 'cloud storage', 'serverless',
                          'cloud run', 'cloud functions', 'pub/sub', 'firebase',
                          'firestore', 'vpc', 'load balancing'];
        const infraSkillKw = ['cloud architecture', 'cloud computing', 'cloud security',
                               'cloud storage', 'compute engine', 'gke', 'kubernetes',
                               'networking', 'identity and access management', 'serverless',
                               'firebase', 'firestore', 'vpc peering'];

        const matchesInfra =
            infraKw.some(kw => name.includes(kw) || desc.includes(kw)) ||
            infraSkillKw.some(kw => skills.includes(kw));

        if (matchesInfra) cats.push('infra');

        return cats;
    }

    // Attach computed categories to every badge
    badges.forEach(b => { b.computedCategories = getBadgeCategories(b); });

    // ─── Category Filter Counts ───────────────────────────────────────────────
    function updateCategoryCounts() {
        const counts = { all: badges.length, certifications: 0, genai: 0, data: 0, infra: 0 };
        badges.forEach(b => {
            b.computedCategories.forEach(cat => {
                if (counts[cat] !== undefined) counts[cat]++;
            });
        });
        setTextById('count-all',   counts.all);
        setTextById('count-certs', counts.certifications);
        setTextById('count-genai', counts.genai);
        setTextById('count-data',  counts.data);
        setTextById('count-infra', counts.infra);
    }
    updateCategoryCounts();

    // ─── Core Highlights (top 3 professional certifications) ─────────────────
    function renderHighlights() {
        if (!highlightsGrid) return;

        const pca  = badges.find(b => b.name === 'Professional Cloud Architect Certification'        && b.issued_at === '2026-04-04');
        const pmle = badges.find(b => b.name === 'Professional Machine Learning Engineer Certification');
        const pde  = badges.find(b => b.name === 'Professional Data Engineer Certification');

        highlightsGrid.innerHTML = '';

        [pca, pmle, pde].filter(Boolean).forEach(badge => {
            const isML   = badge.name.includes('Machine Learning');
            const cardCls = isML ? 'ml-eng' : '';

            const skillsHtml = (badge.skills || []).slice(0, 5)
                .map(s => `<span class="skill-tag-highlight">${escHtml(s)}</span>`)
                .join('');

            const card = document.createElement('div');
            card.className = `highlight-card glass-panel ${cardCls}`;
            card.innerHTML = `
                <div class="highlight-card-header">
                    <img src="${badge.image_url}" alt="${escHtml(badge.name)}" class="highlight-badge-img" loading="lazy">
                    <h3 class="highlight-title">${escHtml(badge.name)}</h3>
                </div>
                <p class="highlight-desc">${escHtml(badge.description || '')}</p>
                <div class="highlight-skills">${skillsHtml}</div>
                <button class="highlight-action-btn" type="button">
                    View Details <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
                </button>
            `;
            card.querySelector('.highlight-action-btn')
                .addEventListener('click', () => openBadgeDetails(badge));
            highlightsGrid.appendChild(card);
        });
    }
    renderHighlights();

    // ─── Skill Cloud ──────────────────────────────────────────────────────────
    function getFrequentSkills() {
        const freq = {};
        badges.forEach(b => {
            (b.skills || []).forEach(s => { freq[s] = (freq[s] || 0) + 1; });
        });
        return Object.entries(freq)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count);
    }

    const sortedSkills = getFrequentSkills();

    function renderSkillsCloud() {
        if (!skillsCloudTags) return;
        skillsCloudTags.innerHTML = '';

        const toShow = showAllSkills ? sortedSkills : sortedSkills.slice(0, 30);

        toShow.forEach(({ name, count }) => {
            const btn = document.createElement('button');
            btn.type      = 'button';
            btn.className = 'skill-cloud-tag' + (selectedSkill === name ? ' active' : '');
            btn.textContent = `${name} (${count})`;
            btn.addEventListener('click', () => toggleSkillSelection(name));
            skillsCloudTags.appendChild(btn);
        });

        if (toggleSkillsBtn) {
            toggleSkillsBtn.innerHTML = showAllSkills
                ? `Show Less Skills <i class="fa-solid fa-chevron-up" aria-hidden="true"></i>`
                : `Show All Skills (${sortedSkills.length}) <i class="fa-solid fa-chevron-down" aria-hidden="true"></i>`;
        }
    }

    function toggleSkillSelection(skillName) {
        selectedSkill = selectedSkill === skillName ? null : skillName;
        if (clearSkillFilterBtn) {
            clearSkillFilterBtn.classList.toggle('hidden-element', selectedSkill === null);
        }
        renderSkillsCloud();
        filterBadges();
    }

    if (toggleSkillsBtn) {
        toggleSkillsBtn.addEventListener('click', () => {
            showAllSkills = !showAllSkills;
            renderSkillsCloud();
        });
    }

    if (clearSkillFilterBtn) {
        clearSkillFilterBtn.addEventListener('click', () => {
            selectedSkill = null;
            clearSkillFilterBtn.classList.add('hidden-element');
            renderSkillsCloud();
            filterBadges();
        });
    }

    renderSkillsCloud();

    // ─── Filtering & Rendering ────────────────────────────────────────────────
    function filterBadges() {
        let filtered = badges;

        if (activeCategory !== 'all') {
            filtered = filtered.filter(b => b.computedCategories.includes(activeCategory));
        }

        if (selectedSkill) {
            filtered = filtered.filter(b => (b.skills || []).includes(selectedSkill));
        }

        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            filtered = filtered.filter(b => {
                return (b.name        || '').toLowerCase().includes(q) ||
                       (b.description || '').toLowerCase().includes(q) ||
                       (b.skills      || []).some(s => s.toLowerCase().includes(q));
            });
        }

        renderBadgesList(filtered);
        updateFiltersBar(filtered.length);
    }

    function renderBadgesList(list) {
        if (!cardsGrid) return;
        cardsGrid.innerHTML = '';

        const isEmpty = list.length === 0;
        if (emptyState) emptyState.classList.toggle('hidden-element', !isEmpty);
        cardsGrid.classList.toggle('hidden-element', isEmpty);
        if (isEmpty) return;

        list.forEach(badge => {
            const issuedDate      = badge.issued_at ? formatDate(badge.issued_at) : 'N/A';
            const skillsCount     = (badge.skills || []).length;
            const issuerShort     = (badge.issuer || '').replace('issued by ', '');
            const skillsPreview   = skillsCount > 0 ? `${skillsCount} Validated Skills` : 'No skill tags';

            const card = document.createElement('div');
            card.className = 'badge-card glass-panel';
            card.setAttribute('role', 'button');
            card.setAttribute('tabindex', '0');
            card.setAttribute('aria-label', `View details for ${badge.name}`);

            card.innerHTML = `
                <div class="badge-card-top">
                    <span class="badge-issuer-tag">${escHtml(issuerShort)}</span>
                    <span>${issuedDate}</span>
                </div>
                <div class="badge-img-wrapper">
                    <img src="${badge.image_url}" alt="${escHtml(badge.name)}" class="badge-card-img" loading="lazy">
                </div>
                <h3 class="badge-card-title">${escHtml(badge.name)}</h3>
                <p class="badge-card-desc">${escHtml((badge.description || '').substring(0, 160))}${badge.description && badge.description.length > 160 ? '…' : ''}</p>
                <div class="badge-card-footer">
                    <span class="badge-skills-preview">${skillsPreview}</span>
                    <span class="badge-card-view-btn">
                        Details <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
                    </span>
                </div>
            `;

            card.addEventListener('click',  () => openBadgeDetails(badge));
            card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') openBadgeDetails(badge); });
            cardsGrid.appendChild(card);
        });
    }

    // ─── Filter Status Bar ────────────────────────────────────────────────────
    function updateFiltersBar(count) {
        const active = activeCategory !== 'all' || selectedSkill !== null || searchQuery !== '';
        if (activeFiltersInfo) activeFiltersInfo.classList.toggle('hidden-element', !active);
        if (!active || !filtersSummaryText) return;

        const parts = [];
        if (activeCategory !== 'all') {
            const el = document.querySelector(`[data-filter="${activeCategory}"] .btn-text`);
            parts.push(`Category: <strong>${el ? el.textContent : activeCategory}</strong>`);
        }
        if (selectedSkill)  parts.push(`Skill: <strong>${escHtml(selectedSkill)}</strong>`);
        if (searchQuery)    parts.push(`Search: "<strong>${escHtml(searchQuery)}</strong>"`);

        filtersSummaryText.innerHTML = `Showing ${count} result${count !== 1 ? 's' : ''} — ${parts.join(' · ')}`;
    }

    // ─── Reset All Filters ────────────────────────────────────────────────────
    function resetAllFilters() {
        activeCategory = 'all';
        searchQuery    = '';
        selectedSkill  = null;

        document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
        const allBtn = document.getElementById('filter-all');
        if (allBtn) allBtn.classList.add('active');

        if (searchInput)       searchInput.value = '';
        if (searchClearBtn)    searchClearBtn.classList.add('hidden-element');
        if (clearSkillFilterBtn) clearSkillFilterBtn.classList.add('hidden-element');

        renderSkillsCloud();
        filterBadges();
    }

    if (resetAllFiltersBtn) resetAllFiltersBtn.addEventListener('click', resetAllFilters);
    if (emptyResetBtn)      emptyResetBtn.addEventListener('click', resetAllFilters);

    // ─── Category Filter Click Delegation ────────────────────────────────────
    const filterContainer = document.getElementById('category-filters-container');
    if (filterContainer) {
        filterContainer.addEventListener('click', e => {
            const btn = e.target.closest('.filter-btn');
            if (!btn) return;
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeCategory = btn.getAttribute('data-filter') || 'all';
            filterBadges();
        });
    }

    // ─── Search Input ─────────────────────────────────────────────────────────
    if (searchInput) {
        searchInput.addEventListener('input', e => {
            searchQuery = e.target.value.trim();
            if (searchClearBtn) searchClearBtn.classList.toggle('hidden-element', !searchQuery);
            filterBadges();
        });
    }

    if (searchClearBtn) {
        searchClearBtn.addEventListener('click', () => {
            if (searchInput) searchInput.value = '';
            searchQuery = '';
            searchClearBtn.classList.add('hidden-element');
            filterBadges();
        });
    }

    // ─── Badge Detail Modal ───────────────────────────────────────────────────
    function openBadgeDetails(badge) {
        if (!badgeModal) return;

        if (modalBadgeImg)    { modalBadgeImg.src = badge.image_url; modalBadgeImg.alt = badge.name; }
        if (modalBadgeName)   modalBadgeName.textContent   = badge.name;
        if (modalBadgeIssuer) modalBadgeIssuer.textContent = badge.issuer || '';

        if (modalBadgeIssued) {
            modalBadgeIssued.textContent = badge.issued_at ? formatDate(badge.issued_at) : 'N/A';
        }

        if (modalExpiryContainer) {
            const hasExpiry = !!badge.expires_at;
            modalExpiryContainer.classList.toggle('hidden-element', !hasExpiry);
            if (hasExpiry && modalBadgeExpires) {
                modalBadgeExpires.textContent = formatDate(badge.expires_at);
            }
        }

        if (modalBadgeDesc) modalBadgeDesc.textContent = badge.description || 'No description available.';

        if (modalBadgeSkills) {
            modalBadgeSkills.innerHTML = '';
            const skills = badge.skills || [];
            if (skills.length > 0) {
                skills.forEach(s => {
                    const tag = document.createElement('span');
                    tag.className   = 'skill-tag-modal';
                    tag.textContent = s;
                    modalBadgeSkills.appendChild(tag);
                });
            } else {
                const msg = document.createElement('span');
                msg.style.color = 'var(--text-muted)';
                msg.textContent = 'No specific skill tags associated.';
                modalBadgeSkills.appendChild(msg);
            }
        }

        if (modalCredlyUrl) modalCredlyUrl.href = badge.url || 'https://www.credly.com/users/sathishentry';

        badgeModal.classList.remove('hidden-element');
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        if (badgeModal) badgeModal.classList.add('hidden-element');
        document.body.style.overflow = '';
    }

    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
    if (badgeModal) {
        badgeModal.addEventListener('click', e => { if (e.target === badgeModal) closeModal(); });
    }
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && badgeModal && !badgeModal.classList.contains('hidden-element')) {
            closeModal();
        }
    });

    // ─── Utilities ────────────────────────────────────────────────────────────
    function formatDate(dateStr) {
        try {
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return dateStr;
            return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
        } catch (_) { return dateStr; }
    }

    function escHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // ─── Initial Render ───────────────────────────────────────────────────────
    filterBadges();
});
