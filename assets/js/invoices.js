// =========================================================================
// 8. GESTION DES FACTURES & IMPRESSION A4
// =========================================================================
function renderInvoices() {
    const search = document.getElementById("inv-search").value.toLowerCase();
    const dateFilter = document.getElementById("inv-date-filter").value;

    const filtered = db.invoices.filter(inv => {
        const client = (inv.clientName || "").toLowerCase();
        const matchSearch = inv.number.toLowerCase().includes(search) ||
            inv.cashier.toLowerCase().includes(search) ||
            client.includes(search);
        const matchDate = !dateFilter || inv.date === dateFilter;
        return matchSearch && matchDate;
    });

    if (filtered.length && !filtered.some(i => i.number === selectedInvoiceNum)) {
        selectedInvoiceNum = filtered[0].number;
    }

    document.getElementById("invoices-cards-container").innerHTML = filtered.length ? filtered.map(inv => `
        <div class="inv-card ${inv.number === selectedInvoiceNum ? 'active' : ''}" onclick="selectInvoice('${inv.number}')">
            <div>
                <strong>${inv.number}</strong> • <span style="color:#0f5298; font-weight:600;">${inv.clientName || "Client comptoir"}</span><br>
                <small style="color:#64748b">${inv.date} • ${inv.time} • ${inv.cashier}</small>
            </div>
            <div style="text-align:right">
                <strong>${formatMoney(inv.totalTTC)}</strong><br>
                <span class="status-badge status-ok" style="font-size:11px;">${inv.payment}</span>
            </div>
        </div>
    `).join("") : `<div class="card"><p style="color:#64748b;">Aucune facture enregistrée.</p></div>`;

    const activeInv = db.invoices.find(i => i.number === selectedInvoiceNum);
    const preview = document.getElementById("invoice-a4-preview");
    if (!activeInv) {
        preview.innerHTML = `<p style="color:#64748b; text-align:center; padding:40px 0;">Aucune facture à afficher.</p>`;
        return;
    }

    const totalHT = Math.round(activeInv.totalTTC / 1.18);
    const tva = activeInv.totalTTC - totalHT;
    const logoHtml = db.company.logo ? `<img src="${db.company.logo}" alt="Logo">` : `<i class="fa-solid fa-store"></i>`;

    preview.innerHTML = `
        <div class="a4-top">
            <div class="a4-company">
                <div class="logo-box">${logoHtml}</div>
                <div>
                    <h3>${db.company.name}</h3>
                    <p style="color:#64748b; font-size:12px;">${db.company.address}</p>
                    <p style="color:#64748b; font-size:12px;">Tél. : ${db.company.phone} • ${db.company.email}</p>
                    <p style="color:#64748b; font-size:11px;">RCCM : ${db.company.rccm}</p>
                </div>
            </div>
            <div class="a4-meta">
                <span class="pill-blue-light">FACTURE OFFICIELLE</span>
                <p style="margin-top:8px; font-weight:700;">${activeInv.number}</p>
                <p style="font-size:12px; color:#64748b;">${activeInv.date} • ${activeInv.time}</p>
                <p style="font-size:12px; color:#1e293b; font-weight:600;">Client : ${activeInv.clientName || "Client comptoir"}</p>
                <p style="font-size:12px; color:#64748b;">Caissier(ère) : ${activeInv.cashier}</p>
            </div>
        </div>

        <table class="a4-table">
            <thead>
                <tr>
                    <th>DÉSIGNATION</th>
                    <th>QTÉ</th>
                    <th>P.U.</th>
                    <th style="text-align:right;">TOTAL</th>
                </tr>
            </thead>
            <tbody>
                ${activeInv.items.map(it => `
                    <tr>
                        <td><strong>${it.name}</strong></td>
                        <td>${it.qty}</td>
                        <td>${formatMoney(it.price)}</td>
                        <td style="text-align:right;"><strong>${formatMoney(it.subtotal)}</strong></td>
                    </tr>
                `).join("")}
            </tbody>
        </table>

        <div class="a4-totals">
            <div><span style="color:#64748b;">Total HT</span><span>${formatMoney(totalHT)}</span></div>
            <div><span style="color:#64748b;">TVA (18 %)</span><span>${formatMoney(tva)}</span></div>
            <div class="grand-total"><span>Total TTC</span><span>${formatMoney(activeInv.totalTTC)}</span></div>
        </div>

        <div class="a4-footer">${db.company.footer}</div>
    `;
}

function selectInvoice(num) {
    selectedInvoiceNum = num;
    renderInvoices();
}

document.getElementById("btn-print-invoice").addEventListener("click", () => window.print());

// =========================================================================
