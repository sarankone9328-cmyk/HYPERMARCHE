// =========================================================================
// 1. INITIALISATION À VIDE + GESTION PERSISTANTE (LOCALSTORAGE)
// =========================================================================
const STORAGE_KEY = "hypermarche_db_v2";

function createEmptyDB(previousCompany = null, previousCashier = "Amina Koné") {
    return {
        cashier: previousCashier,
        company: previousCompany || {
            name: "HyperMarché Horizon Commercial",
            address: "Boulevard Lagunaire, Plateau • Abidjan",
            phone: "+225 27 20 33 44 55",
            email: "contact@hypermarche-horizon.ci",
            rccm: "CI-ABJ-2024-B-18492",
            currency: "FCFA",
            footer: "Merci pour votre visite chez HyperMarché Horizon Commercial. Les articles échangés doivent être présentés avec cette facture sous 48h.",
            logo: ""
        },
        categories: [],
        categoryBrands: {},
        products: [],
        invoices: [],
        history: []
    };
}

function loadDB() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyDB();
    try {
        const parsed = JSON.parse(raw);
        return {
            ...createEmptyDB(parsed.company, parsed.cashier),
            ...parsed,
            categoryBrands: parsed.categoryBrands || {},
            products: (parsed.products || []).map(p => ({ archived: false, ...p })),
            categories: parsed.categories || [],
            invoices: parsed.invoices || [],
            history: parsed.history || []
        };
    } catch {
        return createEmptyDB();
    }
}

let db = loadDB();
let cart = [];
let selectedPayment = "Espèces";
let selectedCategory = db.categories[0] || "";
let selectedInvoiceNum = db.invoices[0]?.number || null;
let stockFilter = "all";
let historyFilter = "all";
let posCategoryFilter = "Tous";

function saveDB() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function getActiveProducts() {
    return db.products.filter(p => !p.archived);
}

function getAllBrands() {
    const set = new Set();
    Object.values(db.categoryBrands).forEach(arr => (arr || []).forEach(b => set.add(b)));
    db.products.forEach(p => { if (p.brand) set.add(p.brand); });
    return [...set];
}

function formatMoney(amount) {
    return Math.round(amount || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " " + db.company.currency;
}

function getNow() {
    const now = new Date();
    const pad = n => String(n).padStart(2, "0");
    return {
        isoDate: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
        frDate: `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`,
        time: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
        fullTime: `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
    };
}

function logHistory(type, details) {
    const now = getNow();
    db.history.unshift({
        date: now.frDate,
        isoDate: now.isoDate,
        time: now.fullTime,
        type,
        user: db.cashier,
        details
    });
    saveDB();
}

function hasProductBeenSold(productId) {
    return db.invoices.some(inv => inv.items.some(it => it.productId === productId));
}

// =========================================================================
// 2. NAVIGATION & HORLOGE
// =========================================================================
const VIEW_TITLES = {
    dashboard: "Tableau de bord",
    products: "Gestion des produits",
    categories: "Gestion des catégories",
    stocks: "Gestion des stocks",
    sales: "Gestion des ventes",
    invoices: "Factures",
    history: "Historiques",
    company: "Informations sur l'entreprise"
};

function switchView(viewName) {
    document.querySelectorAll(".nav-item").forEach(el => {
        el.classList.toggle("active", el.dataset.view === viewName);
    });
    document.querySelectorAll(".view-section").forEach(sec => {
        sec.classList.toggle("active", sec.id === `view-${viewName}`);
    });
    document.getElementById("page-title").textContent = VIEW_TITLES[viewName] || "";
    renderAll();
}

document.querySelectorAll(".nav-item[data-view]").forEach(link => {
    link.addEventListener("click", e => {
        e.preventDefault();
        switchView(link.dataset.view);
    });
});

document.querySelectorAll("[data-goto]").forEach(link => {
    link.addEventListener("click", e => {
        e.preventDefault();
        switchView(link.dataset.goto);
    });
});

function updateClock() {
    const now = getNow();
    document.getElementById("clock-display").textContent = `${now.frDate} • ${now.time}`;
}
updateClock();
setInterval(updateClock, 1000);

document.getElementById("btn-logout").addEventListener("click", e => {
    e.preventDefault();
    document.getElementById("login-screen").classList.remove("hidden");
});

document.getElementById("login-form").addEventListener("submit", e => {
    e.preventDefault();
    db.cashier = document.getElementById("login-user").value.trim() || "Caissier";
    document.getElementById("topbar-cashier-name").textContent = db.cashier;
    saveDB();
    document.getElementById("login-screen").classList.add("hidden");
});


// --- MODULES COMPLEMENTAIRES ET INITIALISATION ---
// =========================================================================
// 9. HISTORIQUES & ENTREPRISE
// =========================================================================
function renderHistory() {
    const dateVal = document.getElementById("history-date-filter").value;
    const frDateFilter = dateVal ? dateVal.split("-").reverse().join("/") : "";

    const filtered = db.history.filter(h => {
        const matchType = historyFilter === "all" || h.type === historyFilter;
        const matchDate = !frDateFilter || h.date === frDateFilter;
        return matchType && matchDate;
    });

    const badgeClasses = {
        "Vente": "status-info",
        "Entrée": "status-ok",
        "Sortie": "status-low",
        "Modification": "status-low",
        "Suppression": "status-out"
    };

    document.getElementById("history-table-body").innerHTML = filtered.length ? filtered.map(h => `
        <tr>
            <td>${h.date}</td>
            <td style="color:#64748b">${h.time}</td>
            <td><span class="status-badge ${badgeClasses[h.type] || 'status-info'}">${h.type}</span></td>
            <td><strong>${h.user}</strong></td>
            <td>${h.details}</td>
        </tr>
    `).join("") : `<tr><td colspan="5" style="text-align:center; color:#64748b; padding:24px;">Aucune opération enregistrée pour le moment.</td></tr>`;
}

function renderCompany() {
    document.getElementById("comp-name").value = db.company.name;
    document.getElementById("comp-address").value = db.company.address;
    document.getElementById("comp-phone").value = db.company.phone;
    document.getElementById("comp-email").value = db.company.email;
    document.getElementById("comp-rccm").value = db.company.rccm;
    document.getElementById("comp-footer").value = db.company.footer;

    const logoHtml = db.company.logo ? `<img src="${db.company.logo}">` : `<i class="fa-solid fa-store"></i>`;
    document.getElementById("company-logo-preview").innerHTML = logoHtml;
    document.getElementById("sidebar-logo-box").innerHTML = logoHtml;
    document.getElementById("sidebar-company-name").textContent = db.company.name.split(" ")[0];

    document.getElementById("company-header-preview").innerHTML = `
        <strong>${db.company.name}</strong>
        <p style="font-size:12px; color:#64748b; margin-top:4px;">${db.company.address}</p>
        <p style="font-size:12px; color:#64748b;">${db.company.phone} • ${db.company.email}</p>
        <p style="font-size:11px; color:#64748b;">RCCM : ${db.company.rccm}</p>
    `;
}

document.getElementById("company-form").addEventListener("submit", e => {
    e.preventDefault();
    db.company.name = document.getElementById("comp-name").value.trim();
    db.company.address = document.getElementById("comp-address").value.trim();
    db.company.phone = document.getElementById("comp-phone").value.trim();
    db.company.email = document.getElementById("comp-email").value.trim();
    db.company.rccm = document.getElementById("comp-rccm").value.trim();
    db.company.footer = document.getElementById("comp-footer").value.trim();
    saveDB();
    renderCompany();
    alert("Informations de l'entreprise mises à jour !");
});

document.getElementById("comp-logo-input").addEventListener("change", e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
        db.company.logo = ev.target.result;
        saveDB();
        renderCompany();
    };
    reader.readAsDataURL(file);
});

document.getElementById("btn-reset-empty").addEventListener("click", () => {
    if (!confirm("Voulez-vous vraiment réinitialiser toutes les catégories, marques, produits, stocks, ventes et historiques à zéro ?")) {
        return;
    }
    db = createEmptyDB(db.company, db.cashier);
    cart = [];
    selectedCategory = "";
    selectedInvoiceNum = null;
    saveDB();
    renderAll();
    alert("Base réinitialisée à vide. Vous pouvez maintenant créer vos catégories et produits.");
});

// =========================================================================
// 10. ÉCOUTEURS DE FILTRES & RENDU GLOBAL
// =========================================================================
function closeModal(id) {
    document.getElementById(id).classList.add("hidden");
}

document.getElementById("prod-search").addEventListener("input", renderProducts);
document.getElementById("prod-filter-cat").addEventListener("change", renderProducts);
document.getElementById("prod-filter-brand").addEventListener("change", renderProducts);
document.getElementById("pos-search").addEventListener("input", renderPOS);
document.getElementById("inv-search").addEventListener("input", renderInvoices);
document.getElementById("inv-date-filter").addEventListener("change", renderInvoices);
document.getElementById("history-date-filter").addEventListener("change", renderHistory);

document.getElementById("global-search-input").addEventListener("input", e => {
    const q = e.target.value.trim();
    if (q.toUpperCase().startsWith("FAC-")) {
        document.getElementById("inv-search").value = q;
        switchView("invoices");
    } else if (q.length > 1) {
        document.getElementById("prod-search").value = q;
        switchView("products");
    }
});

document.querySelectorAll("#stock-filter-pills .pill-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll("#stock-filter-pills .pill-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        stockFilter = btn.dataset.filter;
        renderStocks();
    });
});

document.querySelectorAll("#history-filter-pills .pill-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll("#history-filter-pills .pill-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        historyFilter = btn.dataset.type;
        renderHistory();
    });
});

function renderAll() {
    renderDashboard();
    renderProducts();
    renderCategories();
    renderStocks();
    renderPOS();
    renderInvoices();
    renderHistory();
    renderCompany();
}

renderAll();
