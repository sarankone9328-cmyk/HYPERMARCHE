// =========================================================================
// 3. TABLEAU DE BORD DYNAMIQUE
// =========================================================================
function renderDashboard() {
    const activeProds = getActiveProducts();
    const todayISO = getNow().isoDate;
    const todayInvoices = db.invoices.filter(i => i.date === todayISO);

    const caJour = todayInvoices.reduce((s, i) => s + i.totalTTC, 0);
    const caTotal = db.invoices.reduce((s, i) => s + i.totalTTC, 0);
    const totalVentes = db.invoices.length;
    const panierMoyen = totalVentes > 0 ? caTotal / totalVentes : 0;

    const totalStockUnits = activeProds.reduce((s, p) => s + p.stock, 0);
    const valeurStock = activeProds.reduce((s, p) => s + (p.stock * p.sellPrice), 0);

    const availableProds = activeProds.filter(p => p.stock > 0);
    const lowProducts = activeProds.filter(p => p.stock > 0 && p.stock <= p.alert);
    const outProducts = activeProds.filter(p => p.stock === 0);
    const brands = getAllBrands();

    document.getElementById("kpi-ca-jour").textContent = formatMoney(caJour);
    document.getElementById("kpi-ca-total").textContent = formatMoney(caTotal);
    document.getElementById("kpi-total-ventes").textContent = `${totalVentes} tickets`;
    document.getElementById("kpi-panier-moyen").textContent = `Panier moyen : ${formatMoney(panierMoyen)}`;
    document.getElementById("kpi-valeur-stock").textContent = formatMoney(valeurStock);
    document.getElementById("kpi-quantite-stock").textContent = `Quantité totale : ${totalStockUnits} unités`;

    document.getElementById("kpi-total-produits").textContent = activeProds.length;
    document.getElementById("kpi-disponibles-info").textContent =
        `${availableProds.length} disponibles • ${db.categories.length} catégories • ${brands.length} marques`;
    document.getElementById("kpi-stock-faible").textContent = lowProducts.length;
    document.getElementById("kpi-rupture").textContent = outProducts.length;
    document.getElementById("alert-badge-count").textContent = lowProducts.length + outProducts.length;

    const dayLabels = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
    const last7Days = [];
    for (let offset = 6; offset >= 0; offset--) {
        const d = new Date();
        d.setDate(d.getDate() - offset);
        const pad = n => String(n).padStart(2, "0");
        const iso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        const label = offset === 0 ? "Auj." : dayLabels[d.getDay()];
        const daySum = db.invoices.filter(inv => inv.date === iso).reduce((s, inv) => s + inv.totalTTC, 0);
        last7Days.push({ label, value: daySum, isToday: offset === 0 });
    }

    const total7Days = last7Days.reduce((s, d) => s + d.value, 0);
    const max7Days = Math.max(...last7Days.map(d => d.value), 1);
    document.getElementById("chart-7days-total").textContent = `Total : ${formatMoney(total7Days)}`;
    document.getElementById("weekly-bar-chart").innerHTML = last7Days.map(d => {
        const h = d.value > 0 ? Math.max(Math.round((d.value / max7Days) * 145), 10) : 4;
        return `<div class="bar-col">
            <div class="bar-fill ${d.isToday ? 'highlight' : ''}" style="height:${h}px" title="${d.label} : ${formatMoney(d.value)}"></div>
            <span>${d.label}</span>
        </div>`;
    }).join("");

    const catSales = {};
    db.invoices.forEach(inv => {
        inv.items.forEach(it => {
            const cat = it.category || "Autres";
            catSales[cat] = (catSales[cat] || 0) + it.subtotal;
        });
    });
    const catEntries = Object.entries(catSales).sort((a, b) => b[1] - a[1]);
    const colors = ["#0a2240", "#0f5298", "#16a34a", "#d97706", "#6366f1"];
    document.getElementById("donut-center-pct").textContent = caTotal > 0 ? "100%" : "0%";
    document.getElementById("donut-cat-count").textContent = `${db.categories.length} rayons`;

    if (!catEntries.length) {
        document.getElementById("category-legend").innerHTML = `<li style="color:#64748b">Aucune vente enregistrée</li>`;
    } else {
        document.getElementById("category-legend").innerHTML = catEntries.slice(0, 5).map(([cat, amount], idx) => {
            const pct = Math.round((amount / caTotal) * 100);
            return `<li><span><i class="dot" style="background:${colors[idx % colors.length]}"></i>${cat}</span><strong>${pct} %</strong></li>`;
        }).join("");
    }

    const salesMap = {};
    db.invoices.forEach(inv => inv.items.forEach(it => {
        if (!salesMap[it.name]) salesMap[it.name] = { qty: 0, rev: 0 };
        salesMap[it.name].qty += it.qty;
        salesMap[it.name].rev += it.subtotal;
    }));
    const topArr = Object.entries(salesMap).sort((a, b) => b[1].rev - a[1].rev).slice(0, 4);
    document.getElementById("top-products-list").innerHTML = topArr.length ? topArr.map(([name, info]) => `
        <div class="mini-item">
            <div><strong>${name}</strong><small>${info.qty} unités vendues</small></div>
            <strong>${formatMoney(info.rev)}</strong>
        </div>
    `).join("") : "<small style='color:#64748b'>Aucune vente enregistrée.</small>";

    document.getElementById("recent-sales-list").innerHTML = db.invoices.length ? db.invoices.slice(0, 4).map(inv => `
        <div class="mini-item">
            <div><strong>${inv.number}</strong><small>${inv.time} • ${inv.clientName || inv.cashier} • ${inv.items.reduce((s, x) => s + x.qty, 0)} art.</small></div>
            <strong>${formatMoney(inv.totalTTC)}</strong>
        </div>
    `).join("") : "<small style='color:#64748b'>Aucune vente récente.</small>";

    const alerts = [...outProducts, ...lowProducts].slice(0, 5);
    document.getElementById("stock-alerts-list").innerHTML = alerts.length ? alerts.map(p => `
        <div class="mini-item">
            <div><strong>${p.name}</strong><small>${p.brand} • Seuil : ${p.alert}</small></div>
            <span class="status-badge ${p.stock === 0 ? 'status-out' : 'status-low'}">
                ${p.stock === 0 ? 'Rupture de stock' : `${p.stock} / ${p.alert}`}
            </span>
        </div>
    `).join("") : "<small class='text-green'>Aucune alerte de stock.</small>";
}

// =========================================================================
