// =========================================================================
// 7. GESTION DES VENTES & NOM DU CLIENT OBLIGATOIRE
// =========================================================================
function renderPOS() {
    const activeProds = getActiveProducts();
    const search = document.getElementById("pos-search").value.toLowerCase();
    const pills = ["Tous", ...db.categories];

    document.getElementById("pos-category-pills").innerHTML = pills.map(c =>
        `<button class="pill-btn ${posCategoryFilter === c ? 'active' : ''}" onclick="setPosCategory('${c.replace(/'/g, "\\'")}')">${c}</button>`
    ).join("");

    const filtered = activeProds.filter(p => {
        const matchCat = posCategoryFilter === "Tous" || p.category === posCategoryFilter;
        const matchSearch = p.name.toLowerCase().includes(search) ||
            (p.brand || "").toLowerCase().includes(search) ||
            (p.code || "").includes(search);
        return matchCat && matchSearch;
    });

    document.getElementById("pos-products-grid").innerHTML = filtered.length ? filtered.map(p => {
        const isOut = p.stock <= 0;
        const pillClass = isOut ? "out" : p.stock <= p.alert ? "low" : "";
        const pillLabel = isOut ? "Rupture" : `${p.stock}`;
        const clickAttr = isOut ? "" : `onclick="addToCart(${p.id})"`;

        return `<div class="pos-prod-card ${isOut ? 'disabled' : ''}" ${clickAttr}>
            <div class="pos-card-top">
                <div>
                    <strong>${p.name}</strong><br>
                    <small style="color:#64748b">${p.brand} • ${p.category}</small>
                </div>
                <span class="stock-pill ${pillClass}">${pillLabel}</span>
            </div>
            <div class="pos-card-bottom">
                <code>${p.code.slice(-6)}</code>
                <strong>${formatMoney(p.sellPrice)}</strong>
            </div>
        </div>`;
    }).join("") : `<p style="color:#64748b; grid-column:span 2;">Aucun produit disponible dans cette sélection.</p>`;

    renderCart();
}

function setPosCategory(cat) {
    posCategoryFilter = cat;
    renderPOS();
}

function addToCart(prodId) {
    const prod = db.products.find(p => p.id === prodId && !p.archived);
    if (!prod || prod.stock <= 0) return;

    const existing = cart.find(item => item.id === prodId);
    if (existing) {
        if (existing.qty + 1 > prod.stock) {
            alert(`Stock maximum disponible : ${prod.stock}`);
            return;
        }
        existing.qty += 1;
    } else {
        cart.push({ id: prod.id, name: prod.name, category: prod.category, price: prod.sellPrice, qty: 1 });
    }
    renderCart();
}

function updateCartQty(prodId, delta) {
    const item = cart.find(i => i.id === prodId);
    const prod = db.products.find(p => p.id === prodId && !p.archived);
    if (!item || !prod) return;

    const nextQty = item.qty + delta;
    if (nextQty <= 0) {
        cart = cart.filter(i => i.id !== prodId);
    } else if (nextQty > prod.stock) {
        alert(`Stock insuffisant ! Maximum disponible : ${prod.stock}`);
        return;
    } else {
        item.qty = nextQty;
    }
    renderCart();
}

function renderCart() {
    const totalArticles = cart.reduce((s, i) => s + i.qty, 0);
    document.getElementById("cart-items-badge").textContent = `${totalArticles} article(s)`;

    const container = document.getElementById("cart-items-list");
    if (!cart.length) {
        container.innerHTML = `<div class="empty-cart" style="color:#64748b; text-align:center; padding:24px 0;">Le panier est vide. Cliquez sur un produit disponible pour l'ajouter.</div>`;
    } else {
        container.innerHTML = cart.map(item => `
            <div class="cart-row">
                <div style="flex:1">
                    <strong>${item.name}</strong><br>
                    <small style="color:#64748b">${formatMoney(item.price)} / unité</small>
                </div>
                <div class="qty-stepper">
                    <button onclick="updateCartQty(${item.id}, -1)">-</button>
                    <strong>${item.qty}</strong>
                    <button onclick="updateCartQty(${item.id}, 1)">+</button>
                </div>
                <strong style="min-width:85px; text-align:right;">${formatMoney(item.price * item.qty)}</strong>
            </div>
        `).join("");
    }

    const totalTTC = cart.reduce((s, i) => s + (i.price * i.qty), 0);
    const totalHT = Math.round(totalTTC / 1.18);
    const tva = totalTTC - totalHT;

    document.getElementById("cart-subtotal").textContent = formatMoney(totalHT);
    document.getElementById("cart-tva").textContent = formatMoney(tva);
    document.getElementById("cart-total").textContent = formatMoney(totalTTC);
}

document.querySelectorAll(".pay-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".pay-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        selectedPayment = btn.dataset.method;
    });
});

document.getElementById("btn-validate-sale").addEventListener("click", () => {
    const clientInput = document.getElementById("sale-client-name");
    const clientName = clientInput ? clientInput.value.trim() : "";

    if (!clientName) {
        alert("Veuillez renseigner le nom du client avant de valider la facture.");
        if (clientInput) clientInput.focus();
        return;
    }

    if (!cart.length) {
        alert("Veuillez ajouter au moins un article au panier.");
        return;
    }

    for (const item of cart) {
        const prod = db.products.find(p => p.id === item.id && !p.archived);
        if (!prod || item.qty > prod.stock) {
            alert(`Stock insuffisant pour ${item.name}.`);
            return;
        }
    }

    cart.forEach(item => {
        const prod = db.products.find(p => p.id === item.id);
        prod.stock -= item.qty;
    });

    const now = getNow();
    const totalTTC = cart.reduce((s, i) => s + (i.price * i.qty), 0);
    const totalQty = cart.reduce((s, i) => s + i.qty, 0);
    const nextNum = `FAC-${new Date().getFullYear()}-${String(1000 + db.invoices.length + 1).padStart(4, "0")}`;

    const newInvoice = {
        number: nextNum,
        date: now.isoDate,
        time: now.time,
        clientName,
        cashier: db.cashier,
        payment: selectedPayment,
        items: cart.map(i => ({
            productId: i.id,
            name: i.name,
            category: i.category,
            qty: i.qty,
            price: i.price,
            subtotal: i.price * i.qty
        })),
        totalTTC
    };

    db.invoices.unshift(newInvoice);
    selectedInvoiceNum = nextNum;
    logHistory("Vente", `Facture ${nextNum} • Client : ${clientName} • ${totalQty} article(s) • ${formatMoney(totalTTC)} (${selectedPayment})`);

    cart = [];
    if (clientInput) clientInput.value = "";
    saveDB();
    switchView("invoices");
});

// =========================================================================
