// =========================================================================
// 6. GESTION DES STOCKS
// =========================================================================
function renderStocks() {
    const activeProds = getActiveProducts();
    const totalUnits = activeProds.reduce((s, p) => s + p.stock, 0);
    const okCount = activeProds.filter(p => p.stock > p.alert).length;
    const lowCount = activeProds.filter(p => p.stock > 0 && p.stock <= p.alert).length;
    const outCount = activeProds.filter(p => p.stock === 0).length;

    document.getElementById("stk-total-units").textContent = `${totalUnits} unités`;
    document.getElementById("stk-ok-refs").textContent = `${okCount} réf.`;
    document.getElementById("stk-low-refs").textContent = `${lowCount} réf.`;
    document.getElementById("stk-out-refs").textContent = `${outCount} réf.`;

    const filtered = activeProds.filter(p => {
        if (stockFilter === "normal") return p.stock > p.alert;
        if (stockFilter === "low") return p.stock > 0 && p.stock <= p.alert;
        if (stockFilter === "out") return p.stock === 0;
        return true;
    });

    document.getElementById("stocks-table-body").innerHTML = filtered.length ? filtered.map(p => {
        let badge = `<span class="status-badge status-ok">• Disponible</span>`;
        if (p.stock === 0) badge = `<span class="status-badge status-out">• Rupture de stock</span>`;
        else if (p.stock <= p.alert) badge = `<span class="status-badge status-low">• Stock faible</span>`;

        return `<tr>
            <td><strong>${p.name}</strong></td>
            <td>${p.category}</td>
            <td>${p.brand}</td>
            <td><strong class="${p.stock === 0 ? 'text-red' : p.stock <= p.alert ? 'text-amber' : ''}">${p.stock}</strong></td>
            <td>${p.alert}</td>
            <td>${formatMoney(p.sellPrice)}</td>
            <td><strong>${formatMoney(p.stock * p.sellPrice)}</strong></td>
            <td>${badge}</td>
        </tr>`;
    }).join("") : `<tr><td colspan="8" style="text-align:center; color:#64748b; padding:24px;">Aucun produit dans cette catégorie de stock.</td></tr>`;
}

function openStockModal(type) {
    const activeProds = getActiveProducts();
    if (!activeProds.length) {
        alert("Aucun produit enregistré. Ajoutez d'abord un produit dans la rubrique « Produits ».");
        return;
    }
    document.getElementById("stock-move-type").value = type;
    document.getElementById("stock-modal-title").textContent = type === "ENTREE" ? "Entrée en stock / Réapprovisionnement" : "Sortie manuelle de stock";
    document.getElementById("stock-prod-select").innerHTML = activeProds.map(p =>
        `<option value="${p.id}">${p.name} (${p.brand}) — Stock : ${p.stock}</option>`
    ).join("");
    document.getElementById("stock-form").reset();
    document.getElementById("stock-move-type").value = type;
    document.getElementById("stock-modal").classList.remove("hidden");
}

document.getElementById("btn-stock-in").addEventListener("click", () => openStockModal("ENTREE"));
document.getElementById("btn-stock-out").addEventListener("click", () => openStockModal("SORTIE"));

document.getElementById("stock-form").addEventListener("submit", e => {
    e.preventDefault();
    const type = document.getElementById("stock-move-type").value;
    const prodId = Number(document.getElementById("stock-prod-select").value);
    const qty = Number(document.getElementById("stock-move-qty").value);
    const reason = document.getElementById("stock-move-reason").value.trim() || (type === "ENTREE" ? "Réapprovisionnement" : "Sortie manuelle");

    const prod = db.products.find(p => p.id === prodId && !p.archived);
    if (!prod) return;

    if (type === "SORTIE" && qty > prod.stock) {
        alert(`Stock insuffisant ! Quantité disponible : ${prod.stock}`);
        return;
    }

    const oldStock = prod.stock;
    if (type === "ENTREE") {
        prod.stock += qty;
        logHistory("Entrée", `Réapprovisionnement ${prod.name} : +${qty} unités (Stock : ${oldStock} → ${prod.stock}) • ${reason}`);
    } else {
        prod.stock -= qty;
        logHistory("Sortie", `Sortie de stock ${prod.name} : -${qty} unités (Stock : ${oldStock} → ${prod.stock}) • ${reason}`);
    }

    saveDB();
    closeModal("stock-modal");
    renderAll();
});

// =========================================================================
