// =========================================================================
// 4. GESTION DES PRODUITS (SUPPRESSION UNIQUEMENT SI STOCK = 0)
// =========================================================================
function renderProducts() {
    const activeProds = getActiveProducts();
    const search = document.getElementById("prod-search").value.toLowerCase();
    const catFilter = document.getElementById("prod-filter-cat").value;
    const brandFilter = document.getElementById("prod-filter-brand").value;

    const catSelect = document.getElementById("prod-filter-cat");
    catSelect.innerHTML = `<option value="">Toutes les catégories</option>` +
        db.categories.map(c => `<option value="${c}" ${c === catFilter ? 'selected' : ''}>${c}</option>`).join("");

    const brands = getAllBrands();
    const brandSelect = document.getElementById("prod-filter-brand");
    brandSelect.innerHTML = `<option value="">Toutes les marques</option>` +
        brands.map(b => `<option value="${b}" ${b === brandFilter ? 'selected' : ''}>${b}</option>`).join("");

    const filtered = activeProds.filter(p => {
        const matchSearch = p.name.toLowerCase().includes(search) ||
            (p.code || "").toLowerCase().includes(search) ||
            (p.brand || "").toLowerCase().includes(search);
        const matchCat = !catFilter || p.category === catFilter;
        const matchBrand = !brandFilter || p.brand === brandFilter;
        return matchSearch && matchCat && matchBrand;
    });

    document.getElementById("products-table-body").innerHTML = filtered.length ? filtered.map(p => {
        let statusHtml = `<span class="status-badge status-ok">• Disponible</span>`;
        if (p.stock === 0) statusHtml = `<span class="status-badge status-out">• Rupture de stock</span>`;
        else if (p.stock <= p.alert) statusHtml = `<span class="status-badge status-low">• Stock faible</span>`;

        const deleteBtnHtml = p.stock === 0
            ? `<button class="del" title="Supprimer (rupture de stock)" onclick="deleteOrArchiveProduct(${p.id})"><i class="fa-regular fa-trash-can"></i></button>`
            : `<button title="Suppression impossible : stock non nul (${p.stock})" style="opacity:0.35; cursor:not-allowed;" onclick="alert('Impossible de supprimer ce produit : il possède encore du stock (${p.stock} unité(s)).')"><i class="fa-regular fa-trash-can"></i></button>`;

        return `<tr>
            <td><strong>${p.name}</strong><br><small style="color:#64748b">${p.code}</small></td>
            <td>${p.category}</td>
            <td>${p.brand}</td>
            <td>${formatMoney(p.buyPrice)}</td>
            <td><strong>${formatMoney(p.sellPrice)}</strong></td>
            <td><strong>${p.stock}</strong></td>
            <td>${statusHtml}</td>
            <td class="action-icons">
                <button title="Consulter" onclick="openProductModal(${p.id}, true)"><i class="fa-regular fa-eye"></i></button>
                <button title="Modifier" onclick="openProductModal(${p.id}, false)"><i class="fa-solid fa-pen"></i></button>
                ${deleteBtnHtml}
            </td>
        </tr>`;
    }).join("") : `<tr><td colspan="8" style="text-align:center; color:#64748b; padding:24px;">Aucun produit enregistré. Cliquez sur « Ajouter un produit » pour commencer.</td></tr>`;

    document.getElementById("products-count-label").textContent = `Affichage de ${filtered.length} produit(s) actif(s)`;
}

function openProductModal(id = null, readOnly = false) {
    if (!db.categories.length && !readOnly) {
        alert("Veuillez d'abord créer au moins une catégorie dans la rubrique « Catégories ».");
        switchView("categories");
        return;
    }

    const catSelect = document.getElementById("prod-category");
    catSelect.innerHTML = db.categories.map(c => `<option value="${c}">${c}</option>`).join("");

    const brands = getAllBrands();
    document.getElementById("brands-datalist").innerHTML = brands.map(b => `<option value="${b}">`).join("");

    const form = document.getElementById("product-form");
    form.reset();
    document.getElementById("prod-id").value = "";
    document.getElementById("prod-date").value = getNow().isoDate;

    form.querySelectorAll("input, select, textarea").forEach(el => el.disabled = readOnly);
    document.getElementById("product-modal-footer").style.display = readOnly ? "none" : "flex";

    if (id) {
        const p = db.products.find(item => item.id === id);
        if (!p) return;
        document.getElementById("product-modal-title").textContent = readOnly ? "Détails du produit" : "Modifier le produit";
        document.getElementById("prod-id").value = p.id;
        document.getElementById("prod-name").value = p.name;
        document.getElementById("prod-code").value = p.code;
        document.getElementById("prod-category").value = p.category;
        document.getElementById("prod-brand").value = p.brand;
        document.getElementById("prod-buy-price").value = p.buyPrice;
        document.getElementById("prod-sell-price").value = p.sellPrice;
        document.getElementById("prod-qty").value = p.stock;
        document.getElementById("prod-alert").value = p.alert;
        document.getElementById("prod-date").value = p.date;
        document.getElementById("prod-desc").value = p.desc || "";
    } else {
        document.getElementById("product-modal-title").textContent = "Ajouter un produit";
    }
    document.getElementById("product-modal").classList.remove("hidden");
}

document.getElementById("btn-open-product-modal").addEventListener("click", () => openProductModal());

document.getElementById("product-form").addEventListener("submit", e => {
    e.preventDefault();
    const id = document.getElementById("prod-id").value;
    const category = document.getElementById("prod-category").value;
    const brand = document.getElementById("prod-brand").value.trim();

    if (!db.categoryBrands[category]) db.categoryBrands[category] = [];
    if (!db.categoryBrands[category].includes(brand)) {
        db.categoryBrands[category].push(brand);
    }

    const prodData = {
        id: id ? Number(id) : Date.now(),
        name: document.getElementById("prod-name").value.trim(),
        code: document.getElementById("prod-code").value.trim() || String(Math.floor(100000000000 + Math.random() * 900000000000)),
        category,
        brand,
        buyPrice: Number(document.getElementById("prod-buy-price").value),
        sellPrice: Number(document.getElementById("prod-sell-price").value),
        stock: Number(document.getElementById("prod-qty").value),
        alert: Number(document.getElementById("prod-alert").value),
        date: document.getElementById("prod-date").value,
        desc: document.getElementById("prod-desc").value.trim(),
        archived: false
    };

    if (id) {
        const idx = db.products.findIndex(p => p.id === Number(id));
        const old = db.products[idx];
        db.products[idx] = prodData;
        logHistory("Modification", `Produit modifié : ${prodData.name} (Stock : ${old.stock} → ${prodData.stock}, Prix vente : ${formatMoney(old.sellPrice)} → ${formatMoney(prodData.sellPrice)})`);
    } else {
        db.products.unshift(prodData);
        logHistory("Entrée", `Nouveau produit enregistré : ${prodData.name} (${prodData.brand} • ${prodData.category}) • Stock initial : +${prodData.stock} unités`);
    }

    saveDB();
    closeModal("product-modal");
    renderAll();
});

function deleteOrArchiveProduct(id) {
    const p = db.products.find(item => item.id === id && !item.archived);
    if (!p) return;

    if (p.stock > 0) {
        alert(`Action refusée : "${p.name}" possède encore ${p.stock} unité(s) en stock.`);
        return;
    }

    if (!confirm(`Confirmez-vous la suppression du produit en rupture de stock "${p.name}" ?`)) {
        return;
    }

    const alreadySold = hasProductBeenSold(id);
    if (alreadySold) {
        p.archived = true;
        p.stock = 0;
        logHistory("Suppression", `Produit en rupture archivé (présent dans l'historique des factures) : ${p.name}`);
    } else {
        db.products = db.products.filter(item => item.id !== id);
        logHistory("Suppression", `Produit en rupture supprimé définitivement : ${p.name}`);
    }

    saveDB();
    renderAll();
}

// =========================================================================
// 5. GESTION DES CATÉGORIES & MARQUES
// =========================================================================
function renderCategories() {
    const activeProds = getActiveProducts();
    const allBrands = getAllBrands();

    document.getElementById("cat-summary-title").textContent = `${db.categories.length} catégorie(s) active(s)`;
    document.getElementById("cat-summary-sub").textContent = `${allBrands.length} marque(s) • ${activeProds.length} article(s)`;

    if (!db.categories.includes(selectedCategory)) {
        selectedCategory = db.categories[0] || "";
    }

    document.getElementById("categories-cards-list").innerHTML = db.categories.length ? db.categories.map(cat => {
        const prods = activeProds.filter(p => p.category === cat);
        const brands = new Set([
            ...(db.categoryBrands[cat] || []),
            ...prods.map(p => p.brand)
        ]);
        return `<div class="cat-item-card ${cat === selectedCategory ? 'active' : ''}" onclick="selectCategory('${cat.replace(/'/g, "\\'")}')">
            <div class="cat-item-left">
                <div class="cat-icon"><i class="fa-solid fa-layer-group"></i></div>
                <div>
                    <strong>${cat}</strong><br>
                    <small style="color:#64748b">${brands.size} marque(s) • ${prods.length} article(s)</small>
                </div>
            </div>
            <i class="fa-solid fa-chevron-right" style="color:#94a3b8"></i>
        </div>`;
    }).join("") : `<div class="card"><p style="color:#64748b;">Aucune catégorie créée. Cliquez sur « Ajouter une catégorie » pour démarrer.</p></div>`;

    const detailPanel = document.getElementById("category-detail-panel");
    if (!selectedCategory) {
        detailPanel.innerHTML = `<p style="color:#64748b;">Sélectionnez ou créez une catégorie pour afficher ses marques et produits.</p>`;
        return;
    }

    const catProds = activeProds.filter(p => p.category === selectedCategory);
    const catBrands = [...new Set([
        ...(db.categoryBrands[selectedCategory] || []),
        ...catProds.map(p => p.brand)
    ])];

    detailPanel.innerHTML = `
        <div class="space-between" style="display:flex; align-items:center; margin-bottom:14px;">
            <div>
                <h3>${selectedCategory}</h3>
                <small style="color:#64748b">${catBrands.length} marque(s) associée(s) • ${catProds.length} article(s) en catalogue</small>
            </div>
            <div class="btn-group">
                <button class="btn btn-outline" onclick="openBrandModal('${selectedCategory.replace(/'/g, "\\'")}')"><i class="fa-solid fa-tag"></i> + Marque</button>
                <button class="btn btn-outline" onclick="openCategoryModal('${selectedCategory.replace(/'/g, "\\'")}')"><i class="fa-solid fa-pen"></i> Modifier</button>
                <button class="btn btn-danger-outline" onclick="deleteCategory('${selectedCategory.replace(/'/g, "\\'")}')"><i class="fa-regular fa-trash-can"></i> Supprimer</button>
            </div>
        </div>
        <strong>Marques disponibles dans cette catégorie</strong>
        <div class="brand-tags">
            ${catBrands.length ? catBrands.map(b => `<span class="brand-tag">${b}</span>`).join("") : "<small style='color:#64748b'>Aucune marque enregistrée dans cette catégorie</small>"}
        </div>
        <strong>Produits associés</strong>
        <table class="data-table mt-10">
            <thead><tr><th>ARTICLE</th><th>MARQUE</th><th>PRIX</th><th>STOCK</th></tr></thead>
            <tbody>
                ${catProds.length ? catProds.map(p => `<tr>
                    <td><strong>${p.name}</strong></td>
                    <td>${p.brand}</td>
                    <td>${formatMoney(p.sellPrice)}</td>
                    <td><strong>${p.stock}</strong></td>
                </tr>`).join("") : `<tr><td colspan="4" style="color:#64748b;">Aucun produit dans cette catégorie.</td></tr>`}
            </tbody>
        </table>
    `;
}

function selectCategory(cat) {
    selectedCategory = cat;
    renderCategories();
}

function openCategoryModal(oldName = "") {
    document.getElementById("cat-modal-title").textContent = oldName ? "Modifier la catégorie" : "Nouvelle catégorie";
    document.getElementById("cat-edit-old-name").value = oldName;
    document.getElementById("cat-name-input").value = oldName;
    document.getElementById("category-modal").classList.remove("hidden");
}

document.getElementById("btn-open-cat-modal").addEventListener("click", () => openCategoryModal());

document.getElementById("category-form").addEventListener("submit", e => {
    e.preventDefault();
    const oldName = document.getElementById("cat-edit-old-name").value;
    const newName = document.getElementById("cat-name-input").value.trim();
    if (!newName) return;

    if (oldName) {
        const idx = db.categories.indexOf(oldName);
        if (idx !== -1) db.categories[idx] = newName;
        db.categoryBrands[newName] = db.categoryBrands[oldName] || [];
        if (oldName !== newName) delete db.categoryBrands[oldName];
        db.products.forEach(p => { if (p.category === oldName) p.category = newName; });
        selectedCategory = newName;
        logHistory("Modification", `Catégorie renommée : ${oldName} → ${newName}`);
    } else if (!db.categories.includes(newName)) {
        db.categories.push(newName);
        db.categoryBrands[newName] = [];
        selectedCategory = newName;
        logHistory("Entrée", `Nouvelle catégorie créée : ${newName}`);
    }

    saveDB();
    closeModal("category-modal");
    renderAll();
});

function deleteCategory(cat) {
    // Produits actifs de la catégorie qui ont encore du stock (> 0)
    const prodsWithStock = getActiveProducts().filter(p => p.category === cat && p.stock > 0);

    if (prodsWithStock.length > 0) {
        alert(`Impossible de supprimer cette catégorie : ${prodsWithStock.length} produit(s) ont encore du stock.`);
        return;
    }

    const catProds = getActiveProducts().filter(p => p.category === cat);
    const confirmMsg = catProds.length > 0
        ? `Tous les produits de "${cat}" ont un stock de 0. Supprimer la catégorie et retirer ces ${catProds.length} produit(s) en rupture ?`
        : `Voulez-vous vraiment supprimer la catégorie "${cat}" ?`;

    if (!confirm(confirmMsg)) {
        return;
    }

    // Si des produits de cette catégorie avaient déjà été vendus, on les archive pour protéger les factures ; sinon on les supprime
    catProds.forEach(p => {
        if (hasProductBeenSold(p.id)) {
            p.archived = true;
        } else {
            db.products = db.products.filter(item => item.id !== p.id);
        }
    });

    db.categories = db.categories.filter(c => c !== cat);
    delete db.categoryBrands[cat];
    if (selectedCategory === cat) {
        selectedCategory = db.categories[0] || "";
    }

    logHistory("Suppression", `Catégorie supprimée : ${cat}`);
    saveDB();
    renderAll();
}


function openBrandModal(preselectedCat = "") {
    if (!db.categories.length) {
        alert("Veuillez d'abord créer une catégorie.");
        return;
    }
    const sel = document.getElementById("brand-category-select");
    sel.innerHTML = db.categories.map(c => `<option value="${c}" ${c === preselectedCat ? 'selected' : ''}>${c}</option>`).join("");
    document.getElementById("brand-name-input").value = "";
    document.getElementById("brand-modal").classList.remove("hidden");
}

document.getElementById("btn-open-brand-modal").addEventListener("click", () => openBrandModal(selectedCategory));

document.getElementById("brand-form").addEventListener("submit", e => {
    e.preventDefault();
    const cat = document.getElementById("brand-category-select").value;
    const brand = document.getElementById("brand-name-input").value.trim();
    if (!cat || !brand) return;

    if (!db.categoryBrands[cat]) db.categoryBrands[cat] = [];
    if (!db.categoryBrands[cat].includes(brand)) {
        db.categoryBrands[cat].push(brand);
        logHistory("Entrée", `Nouvelle marque ajoutée : ${brand} (Catégorie : ${cat})`);
        saveDB();
    }
    selectedCategory = cat;
    closeModal("brand-modal");
    renderAll();
});

// =========================================================================
