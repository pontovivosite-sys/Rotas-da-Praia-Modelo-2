/* ==========================================================================
   ROTA DAS PRAIAS — Controlador Completo do Painel do Lojista
   ========================================================================== */

(function () {
  "use strict";

  const S = window.ROTA_STORE;
  if (!S) return;

  const STATUS_META = {
    nova: { label: "Nova Solicitação", cls: "status-nova" },
    confirmada: { label: "Confirmada", cls: "status-confirmada" },
    em_andamento: { label: "Em Andamento", cls: "status-em_andamento" },
    concluida: { label: "Concluída", cls: "status-concluida" },
    cancelada: { label: "Cancelada", cls: "status-cancelada" }
  };

  const state = {
    activeTab: "reservas",
    bookingFilter: "all",
    bookingSearch: "",
    tourSearch: "",
    customerSearch: ""
  };

  const mainEl = document.getElementById("adminMain");
  const brandSlot = document.getElementById("adminBrandSlot");
  const pinBtn = document.getElementById("adminPinBtn");
  const lockBtn = document.getElementById("adminLockBtn");

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function fmtBRL(v) {
    return Number(v || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });
  }

  function fmtDateBR(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || "-";
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  }

  function todayISO() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toast(msg) {
    const el = document.getElementById("adminToast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("is-visible"), 3000);
  }

  function refreshTopBrand() {
    if (brandSlot) {
      brandSlot.innerHTML = S.getLogoMarkup("admin");
    }
  }

  function readFileAsDataUrl(file, maxWidth = 900) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        if (file.type === "image/svg+xml" || file.size < 180000) {
          resolve(reader.result);
          return;
        }
        const img = new Image();
        img.onload = () => {
          const ratio = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * ratio);
          canvas.height = Math.round(img.height * ratio);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const mime = file.type === "image/png" ? "image/png" : "image/jpeg";
          resolve(canvas.toDataURL(mime, 0.86));
        };
        img.onerror = () => resolve(reader.result);
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function downloadFile(filename, content, mime = "text/plain;charset=utf-8") {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ------------------------------------------------------------------------
     PIN Lock Screen
     ------------------------------------------------------------------------ */
  function renderLockScreen(errorMsg = "") {
    pinBtn?.classList.add("hidden");
    lockBtn?.classList.add("hidden");

    mainEl.innerHTML = `
      <div class="lock-screen">
        <div class="lock-card">
          <div class="lock-icon"><i class="fas fa-shield-halved"></i></div>
          <h1>Painel do Lojista</h1>
          <p>Digite seu PIN de acesso para gerenciar reservas, roteiros, financeiro e a logomarca da <strong>Rota das Praias</strong>.</p>
          ${errorMsg ? `<div class="form-error">${esc(errorMsg)}</div>` : ""}
          <form id="unlockForm" class="form-grid" style="grid-template-columns:1fr;text-align:left;">
            <div class="field-group">
              <label for="unlockPinInput">PIN de Acesso</label>
              <input type="password" id="unlockPinInput" placeholder="Digite o PIN..." autofocus required>
            </div>
            <button type="submit" class="btn btn-green btn-full">
              <i class="fas fa-unlock-keyhole"></i> Entrar no Painel
            </button>
          </form>
          <span class="pin-hint"><i class="fas fa-circle-info"></i> PIN inicial padrão: <strong>1234</strong> (alterável no topo)</span>
        </div>
      </div>`;

    document.getElementById("unlockForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = document.getElementById("unlockPinInput")?.value.trim();
      if (val === S.getPin()) {
        S.unlock();
        toast("Bem-vindo ao Painel do Lojista!");
        renderApp();
      } else {
        renderLockScreen("PIN incorreto. Tente novamente (padrão: 1234).");
      }
    });
  }

  /* ------------------------------------------------------------------------
     Dashboard Shell & Tabs
     ------------------------------------------------------------------------ */
  function renderApp() {
    refreshTopBrand();
    if (!S.isUnlocked()) {
      renderLockScreen();
      return;
    }

    pinBtn?.classList.remove("hidden");
    lockBtn?.classList.remove("hidden");

    const bookings = S.getBookings();
    const tours = S.getTours(true);
    const newCount = bookings.filter((b) => b.status === "nova").length;

    mainEl.innerHTML = `
      <div class="dashboard-wrap">
        <div class="container">
          <div class="dash-hero-strip">
            <div>
              <h2>Gestão da Agência — ${esc(S.getBrand().name)}</h2>
              <p>Controle reservas de passeios e transfers, atualize preços/roteiros, finanças e a identidade visual do site.</p>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button type="button" class="btn btn-green" id="btnNewBooking">
                <i class="fas fa-calendar-plus"></i> Nova Reserva
              </button>
              <button type="button" class="btn btn-orange" id="btnNewTour">
                <i class="fas fa-plus"></i> Novo Roteiro
              </button>
            </div>
          </div>

          <nav class="dash-tabs" aria-label="Abas do Painel">
            <button type="button" class="dash-tab ${state.activeTab === "reservas" ? "is-active" : ""}" data-tab="reservas">
              <i class="fas fa-calendar-check"></i> Reservas &amp; Agenda
              ${newCount ? `<span class="tab-badge">${newCount} nova${newCount > 1 ? "s" : ""}</span>` : ""}
            </button>
            <button type="button" class="dash-tab ${state.activeTab === "roteiros" ? "is-active" : ""}" data-tab="roteiros">
              <i class="fas fa-map-location-dot"></i> Roteiros (${tours.length})
            </button>
            <button type="button" class="dash-tab ${state.activeTab === "financeiro" ? "is-active" : ""}" data-tab="financeiro">
              <i class="fas fa-chart-line"></i> Financeiro &amp; Frota
            </button>
            <button type="button" class="dash-tab ${state.activeTab === "clientes" ? "is-active" : ""}" data-tab="clientes">
              <i class="fas fa-users"></i> Clientes
            </button>
            <button type="button" class="dash-tab ${state.activeTab === "identidade" ? "is-active" : ""}" data-tab="identidade">
              <i class="fas fa-palette"></i> Identidade &amp; Logo
            </button>
          </nav>

          <div id="tabContentArea"></div>
        </div>
      </div>`;

    document.getElementById("btnNewBooking")?.addEventListener("click", () => openBookingModal());
    document.getElementById("btnNewTour")?.addEventListener("click", () => openTourModal());

    mainEl.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.dataset.tab;
        renderApp();
      });
    });

    const area = document.getElementById("tabContentArea");
    if (state.activeTab === "reservas") renderBookingsTab(area);
    else if (state.activeTab === "roteiros") renderToursTab(area);
    else if (state.activeTab === "financeiro") renderFinanceTab(area);
    else if (state.activeTab === "clientes") renderCustomersTab(area);
    else if (state.activeTab === "identidade") renderIdentityTab(area);
  }

  /* ------------------------------------------------------------------------
     TAB 1: RESERVAS & AGENDA
     ------------------------------------------------------------------------ */
  function renderBookingsTab(container) {
    const all = S.getBookings();
    const novas = all.filter((b) => b.status === "nova").length;
    const confirmadas = all.filter((b) => b.status === "confirmada" || b.status === "em_andamento").length;
    const concluidas = all.filter((b) => b.status === "concluida").length;
    const receitaAtiva = all
      .filter((b) => b.status !== "cancelada")
      .reduce((acc, b) => acc + Number(b.amount || 0), 0);

    const filtered = all.filter((b) => {
      const okStatus = state.bookingFilter === "all" || b.status === state.bookingFilter;
      const q = state.bookingSearch.trim().toLowerCase();
      const okSearch =
        !q ||
        `${b.id} ${b.customerName} ${b.tourTitle} ${b.hotel} ${b.customerPhone} ${b.notes}`
          .toLowerCase()
          .includes(q);
      return okStatus && okSearch;
    });

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div>
            <div class="kpi-card__label">Novas Solicitações</div>
            <div class="kpi-card__value">${novas}</div>
            <div class="kpi-card__sub">Aguardando confirmação</div>
          </div>
          <span class="kpi-card__icon kpi-icon--orange"><i class="fas fa-bell"></i></span>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-card__label">Confirmadas / Agenda</div>
            <div class="kpi-card__value">${confirmadas}</div>
            <div class="kpi-card__sub">Passeios &amp; transfers ativos</div>
          </div>
          <span class="kpi-card__icon kpi-icon--blue"><i class="fas fa-calendar-day"></i></span>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-card__label">Passeios Concluídos</div>
            <div class="kpi-card__value">${concluidas}</div>
            <div class="kpi-card__sub">Histórico realizado</div>
          </div>
          <span class="kpi-card__icon kpi-icon--green"><i class="fas fa-circle-check"></i></span>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-card__label">Receita Prevista</div>
            <div class="kpi-card__value">${fmtBRL(receitaAtiva)}</div>
            <div class="kpi-card__sub">Excluindo canceladas</div>
          </div>
          <span class="kpi-card__icon kpi-icon--green"><i class="fas fa-sack-dollar"></i></span>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-card__head">
          <div>
            <h3>Agenda de Reservas &amp; Orçamentos</h3>
            <p>Todas as solicitações feitas pelo site ou cadastradas manualmente aparecem aqui.</p>
          </div>
          <button type="button" class="btn btn-white btn-sm" id="exportBookingsCsv">
            <i class="fas fa-file-csv"></i> Exportar CSV
          </button>
        </div>

        <div class="toolbar-row">
          <div class="chip-group">
            ${[
              ["all", `Todas (${all.length})`],
              ["nova", "Novas"],
              ["confirmada", "Confirmadas"],
              ["em_andamento", "Em Andamento"],
              ["concluida", "Concluídas"],
              ["cancelada", "Canceladas"]
            ]
              .map(
                ([k, lbl]) =>
                  `<button type="button" class="chip-btn ${state.bookingFilter === k ? "is-active" : ""}" data-bk-filter="${k}">${lbl}</button>`
              )
              .join("")}
          </div>

          <div class="search-input-box">
            <i class="fas fa-magnifying-glass"></i>
            <input type="search" id="bkSearchInput" value="${esc(state.bookingSearch)}" placeholder="Buscar cliente, roteiro, hotel...">
          </div>
        </div>

        <div class="bookings-list">
          ${
            filtered.length
              ? filtered
                  .map((b) => {
                    const st = STATUS_META[b.status] || STATUS_META.nova;
                    const phoneClean = (b.customerPhone || "").replace(/\D/g, "");
                    const waLink = phoneClean
                      ? `https://wa.me/${phoneClean.startsWith("55") ? phoneClean : "55" + phoneClean}?text=${encodeURIComponent(
                          `Olá ${b.customerName}! Aqui é o Maycsom da Rota das Praias confirmando sua reserva (${b.id}) para ${b.tourTitle} no dia ${fmtDateBR(b.date)} (${b.travelers} passageiro(s)).`
                        )}`
                      : `https://wa.me/${S.getBrand().whatsappNumber}`;
                    return `
                    <div class="booking-row">
                      <div>
                        <div class="booking-id-line">
                          <span class="booking-code">${esc(b.id)}</span>
                          <span class="status-pill ${st.cls}">${st.label}</span>
                          <span class="mini-tag"><i class="fas fa-globe"></i> ${esc(b.source || "Site")}</span>
                          ${b.customerId ? `<span class="mini-tag" style="background:var(--base-soft);color:var(--base-dark);"><i class="fas fa-user-check"></i> Cadastrado</span>` : ""}
                        </div>
                        <div class="booking-tour-name">${esc(b.tourTitle)}</div>
                        <div class="booking-meta">
                          <span><i class="fas fa-user"></i> <strong>${esc(b.customerName)}</strong></span>
                          <span><i class="fas fa-hotel"></i> ${esc(b.hotel)}</span>
                        </div>
                        ${b.notes ? `<div style="font-size:12.5px;color:var(--text);margin-top:6px;"><i class="far fa-note-sticky" style="color:var(--primary);margin-right:5px;"></i>${esc(b.notes)}</div>` : ""}
                        ${b.guideReply ? `<div style="font-size:12.5px;color:var(--base-dark);background:var(--base-soft);padding:6px 10px;border-radius:8px;margin-top:6px;"><i class="fas fa-comment-dots" style="margin-right:5px;"></i><strong>Recado no site:</strong> ${esc(b.guideReply)}</div>` : ""}
                      </div>

                      <div class="booking-meta" style="flex-direction:column;gap:6px;">
                        <span><i class="far fa-calendar"></i> <strong>${fmtDateBR(b.date)}</strong></span>
                        <span><i class="fas fa-users"></i> ${b.travelers} passageiro(s)</span>
                        <span><i class="fas fa-car-side"></i> ${esc(b.vehicle)}</span>
                      </div>

                      <div class="booking-price">
                        ${b.amount ? fmtBRL(b.amount) : "A combinar"}
                        <small>${esc(b.paymentMethod || "Pix")}</small>
                      </div>

                      <div class="booking-actions">
                        <select class="booking-status-select" data-status-id="${esc(b.id)}" aria-label="Alterar status">
                          ${Object.entries(STATUS_META)
                            .map(([k, m]) => `<option value="${k}" ${b.status === k ? "selected" : ""}>${m.label}</option>`)
                            .join("")}
                        </select>
                        <div class="booking-icon-bar">
                          <a class="icon-mini-btn icon-mini-btn--wa" href="${waLink}" target="_blank" rel="noopener" title="Confirmar no WhatsApp"><i class="fab fa-whatsapp"></i></a>
                          <button type="button" class="icon-mini-btn" data-voucher-id="${esc(b.id)}" title="Imprimir Voucher"><i class="fas fa-print"></i></button>
                          <button type="button" class="icon-mini-btn" data-edit-bk="${esc(b.id)}" title="Editar Reserva"><i class="fas fa-pen"></i></button>
                          <button type="button" class="icon-mini-btn icon-mini-btn--del" data-del-bk="${esc(b.id)}" title="Excluir"><i class="fas fa-trash"></i></button>
                        </div>
                      </div>
                    </div>`;
                  })
                  .join("")
              : `<div style="text-align:center;padding:36px 20px;color:var(--text);">Nenhuma reserva encontrada com esse filtro.</div>`
          }
        </div>
      </div>`;

    container.querySelectorAll("[data-bk-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.bookingFilter = btn.dataset.bkFilter;
        renderBookingsTab(container);
      });
    });

    const searchInp = document.getElementById("bkSearchInput");
    searchInp?.addEventListener("input", (e) => {
      state.bookingSearch = e.target.value;
      renderBookingsTab(container);
      const nextInp = document.getElementById("bkSearchInput");
      if (nextInp) {
        nextInp.focus();
        nextInp.setSelectionRange(nextInp.value.length, nextInp.value.length);
      }
    });

    container.querySelectorAll("[data-status-id]").forEach((sel) => {
      sel.addEventListener("change", () => {
        S.updateBooking(sel.dataset.statusId, { status: sel.value });
        toast(`Status da reserva ${sel.dataset.statusId} atualizado!`);
        renderApp();
      });
    });

    container.querySelectorAll("[data-edit-bk]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const bk = S.getBookings().find((x) => x.id === btn.dataset.editBk);
        if (bk) openBookingModal(bk);
      });
    });

    container.querySelectorAll("[data-del-bk]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (confirm(`Deseja excluir a reserva ${btn.dataset.delBk}?`)) {
          S.deleteBooking(btn.dataset.delBk);
          toast("Reserva excluída.");
          renderApp();
        }
      });
    });

    container.querySelectorAll("[data-voucher-id]").forEach((btn) => {
      btn.addEventListener("click", () => printVoucher(btn.dataset.voucherId));
    });

    document.getElementById("exportBookingsCsv")?.addEventListener("click", () => {
      const rows = [
        ["Codigo", "Status", "Data", "Cliente", "WhatsApp", "Hotel", "Roteiro", "Passageiros", "Veiculo", "Valor", "Pagamento", "Observacoes"],
        ...all.map((b) => [
          b.id,
          STATUS_META[b.status]?.label || b.status,
          fmtDateBR(b.date),
          b.customerName,
          b.customerPhone,
          b.hotel,
          b.tourTitle,
          b.travelers,
          b.vehicle,
          b.amount,
          b.paymentMethod,
          (b.notes || "").replace(/[\r\n]+/g, " ")
        ])
      ];
      const csv = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\n");
      downloadFile(`reservas-rota-das-praias-${todayISO()}.csv`, "\uFEFF" + csv, "text/csv;charset=utf-8");
      toast("Planilha CSV de reservas exportada!");
    });
  }

  function printVoucher(id) {
    const b = S.getBookings().find((x) => x.id === id);
    const brand = S.getBrand();
    if (!b) return;
    const win = window.open("", "_blank", "width=680,height=760");
    if (!win) {
      toast("Permita pop-ups para imprimir o voucher.");
      return;
    }
    win.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><title>Voucher ${esc(b.id)} — ${esc(brand.name)}</title>
      <style>
        body{font-family:'Segoe UI',sans-serif;padding:34px;color:#1D231F;max-width:600px;margin:0 auto;}
        .head{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #63AB45;padding-bottom:16px;margin-bottom:22px;}
        .tag{background:#F7921E;color:#fff;padding:6px 14px;border-radius:30px;font-weight:700;font-size:13px;}
        .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:20px;}
        .box{background:#F3F8F6;padding:12px 14px;border-radius:10px;}
        .box small{display:block;color:#595959;font-size:11px;text-transform:uppercase;font-weight:700;}
        .box strong{font-size:15px;}
        .note{border-left:4px solid #F7921E;background:#fff8ef;padding:12px 14px;margin-bottom:24px;}
        .foot{font-size:12px;color:#595959;border-top:1px solid #ddd;padding-top:14px;display:flex;justify-content:space-between;}
      </style></head><body>
      <div class="head">
        <div><h2 style="margin:0;color:#63AB45;">${esc(brand.name)}</h2><small>${esc(brand.city)} · Guia Credenciado ${esc(brand.guide)}</small></div>
        <span class="tag">VOUCHER ${esc(b.id)}</span>
      </div>
      <h3 style="margin:0 0 16px;">${esc(b.tourTitle)}</h3>
      <div class="grid">
        <div class="box"><small>Cliente</small><strong>${esc(b.customerName)}</strong></div>
        <div class="box"><small>Data Agendada</small><strong>${fmtDateBR(b.date)}</strong></div>
        <div class="box"><small>Passageiros</small><strong>${b.travelers} pessoa(s)</strong></div>
        <div class="box"><small>Veículo</small><strong>${esc(b.vehicle)}</strong></div>
        <div class="box"><small>Hotel / Embarque</small><strong>${esc(b.hotel)}</strong></div>
        <div class="box"><small>Valor / Pagamento</small><strong>${b.amount ? fmtBRL(b.amount) : "A combinar"} (${esc(b.paymentMethod)})</strong></div>
      </div>
      ${b.notes ? `<div class="note"><strong>Observações:</strong> ${esc(b.notes)}</div>` : ""}
      <div class="foot"><span>WhatsApp: ${esc(brand.phoneDisplay)}</span><span>Instagram: ${esc(brand.instagramHandle)}</span></div>
      <script>window.onload=()=>window.print();</script>
      </body></html>`);
    win.document.close();
  }

  /* ------------------------------------------------------------------------
     TAB 2: ROTEIROS & PREÇOS (FULL CRUD SYNCED WITH SITE)
     ------------------------------------------------------------------------ */
  function renderToursTab(container) {
    const tours = S.getTours(true);
    const q = state.tourSearch.trim().toLowerCase();
    const filtered = tours.filter(
      (t) => !q || `${t.title} ${t.shortLocation} ${t.priceTag}`.toLowerCase().includes(q)
    );

    container.innerHTML = `
      <div class="panel-card">
        <div class="panel-card__head">
          <div>
            <h3>Catálogo de Roteiros &amp; Passeios (${tours.length})</h3>
            <p>Edite valores, fotos, paradas ou pause qualquer passeio — tudo reflete imediatamente no site.</p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-white btn-sm" id="resetToursBtn">
              <i class="fas fa-rotate-left"></i> Restaurar Padrão
            </button>
            <button type="button" class="btn btn-green btn-sm" id="addTourBtnInner">
              <i class="fas fa-plus"></i> Adicionar Roteiro
            </button>
          </div>
        </div>

        <div class="toolbar-row">
          <div class="search-input-box" style="max-width:420px;">
            <i class="fas fa-magnifying-glass"></i>
            <input type="search" id="tourSearchInput" value="${esc(state.tourSearch)}" placeholder="Filtrar roteiro por nome ou destino...">
          </div>
          <span style="font-size:13px;color:var(--text);font-weight:700;">
            Ativos no site: <strong style="color:var(--base);">${tours.filter((t) => t.active !== false).length}</strong> de ${tours.length}
          </span>
        </div>

        <div class="tours-admin-grid">
          ${filtered
            .map((t) => {
              const active = t.active !== false;
              return `
              <article class="tour-admin-card ${active ? "" : "is-paused"}">
                <div class="tour-admin-card__img">
                  <img src="${esc(t.image)}" alt="${esc(t.title)}" loading="lazy">
                  <span class="tour-admin-card__status">${active ? "Ativo no Site" : "Pausado"}</span>
                </div>
                <div class="tour-admin-card__body">
                  <h4>${esc(t.title)}</h4>
                  <div class="tour-admin-card__sub"><i class="fas fa-location-dot" style="color:var(--base);margin-right:4px;"></i>${esc(t.shortLocation)}</div>
                  <div class="tour-admin-card__tags">
                    <span class="mini-tag" style="background:var(--primary-soft);color:var(--primary-dark);">${esc(t.priceTag)}</span>
                    <span class="mini-tag">${esc(t.duration)}</span>
                    <span class="mini-tag">${(t.stops || []).length} paradas</span>
                  </div>
                  <div class="tour-admin-card__actions">
                    <button type="button" class="btn btn-white btn-sm" data-toggle-tour="${esc(t.id)}">
                      <i class="fas ${active ? "fa-eye-slash" : "fa-eye"}"></i> ${active ? "Pausar" : "Ativar"}
                    </button>
                    <div style="display:flex;gap:6px;">
                      <button type="button" class="icon-mini-btn" data-edit-tour="${esc(t.id)}" title="Editar roteiro"><i class="fas fa-pen"></i></button>
                      <button type="button" class="icon-mini-btn icon-mini-btn--del" data-del-tour="${esc(t.id)}" title="Excluir roteiro"><i class="fas fa-trash"></i></button>
                    </div>
                  </div>
                </div>
              </article>`;
            })
            .join("")}
        </div>
      </div>`;

    document.getElementById("addTourBtnInner")?.addEventListener("click", () => openTourModal());
    document.getElementById("resetToursBtn")?.addEventListener("click", () => {
      if (confirm("Restaurar todos os 13 roteiros originais da Rota das Praias?")) {
        S.resetToursToDefault();
        toast("Roteiros padrão restaurados!");
        renderApp();
      }
    });

    const inp = document.getElementById("tourSearchInput");
    inp?.addEventListener("input", (e) => {
      state.tourSearch = e.target.value;
      renderToursTab(container);
      const next = document.getElementById("tourSearchInput");
      if (next) {
        next.focus();
        next.setSelectionRange(next.value.length, next.value.length);
      }
    });

    container.querySelectorAll("[data-toggle-tour]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const list = S.getTours(true).map((t) =>
          t.id === btn.dataset.toggleTour ? { ...t, active: t.active === false } : t
        );
        S.saveTours(list);
        toast("Visibilidade do roteiro atualizada no site!");
        renderApp();
      });
    });

    container.querySelectorAll("[data-edit-tour]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tour = S.getTours(true).find((t) => t.id === btn.dataset.editTour);
        if (tour) openTourModal(tour);
      });
    });

    container.querySelectorAll("[data-del-tour]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (confirm("Remover este roteiro do catálogo?")) {
          S.deleteTour(btn.dataset.delTour);
          toast("Roteiro removido.");
          renderApp();
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     TAB 3: FINANCEIRO & FROTA
     ------------------------------------------------------------------------ */
  function renderFinanceTab(container) {
    const bookings = S.getBookings().filter((b) => b.status !== "cancelada");
    const expenses = S.getExpenses();

    const revenue = bookings.reduce((s, b) => s + Number(b.amount || 0), 0);
    const totalExp = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const profit = revenue - totalExp;
    const avgTicket = bookings.length ? revenue / bookings.length : 0;

    // Top tours by revenue
    const byTour = {};
    bookings.forEach((b) => {
      byTour[b.tourTitle] = (byTour[b.tourTitle] || 0) + Number(b.amount || 0);
    });
    const topTours = Object.entries(byTour).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const maxTourVal = topTours[0]?.[1] || 1;

    // Payment breakdown
    const byPay = {};
    bookings.forEach((b) => {
      const k = b.paymentMethod || "Pix";
      byPay[k] = (byPay[k] || 0) + Number(b.amount || 0);
    });
    const payEntries = Object.entries(byPay).sort((a, b) => b[1] - a[1]);
    const maxPayVal = payEntries[0]?.[1] || 1;

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div>
            <div class="kpi-card__label">Faturamento (Ativo)</div>
            <div class="kpi-card__value">${fmtBRL(revenue)}</div>
            <div class="kpi-card__sub">${bookings.length} reserva(s) válida(s)</div>
          </div>
          <span class="kpi-card__icon kpi-icon--green"><i class="fas fa-arrow-trend-up"></i></span>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-card__label">Despesas da Frota</div>
            <div class="kpi-card__value">${fmtBRL(totalExp)}</div>
            <div class="kpi-card__sub">${expenses.length} lançamento(s)</div>
          </div>
          <span class="kpi-card__icon kpi-icon--red"><i class="fas fa-gas-pump"></i></span>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-card__label">Lucro Líquido Estimado</div>
            <div class="kpi-card__value" style="color:${profit >= 0 ? "var(--base-dark)" : "var(--danger)"};">${fmtBRL(profit)}</div>
            <div class="kpi-card__sub">Receitas − Despesas</div>
          </div>
          <span class="kpi-card__icon kpi-icon--blue"><i class="fas fa-wallet"></i></span>
        </div>
        <div class="kpi-card">
          <div>
            <div class="kpi-card__label">Ticket Médio</div>
            <div class="kpi-card__value">${fmtBRL(avgTicket)}</div>
            <div class="kpi-card__sub">Por reserva / transfer</div>
          </div>
          <span class="kpi-card__icon kpi-icon--orange"><i class="fas fa-receipt"></i></span>
        </div>
      </div>

      <div class="two-col-grid">
        <div class="panel-card">
          <div class="panel-card__head">
            <div><h3>Ranking de Roteiros por Receita</h3><p>Quais passeios geram mais faturamento.</p></div>
          </div>
          <div class="bar-list">
            ${
              topTours.length
                ? topTours
                    .map(
                      ([name, val]) => `
                    <div>
                      <div class="bar-item__head"><span>${esc(name)}</span><strong>${fmtBRL(val)}</strong></div>
                      <div class="bar-track"><div class="bar-fill" style="width:${Math.max(8, Math.round((val / maxTourVal) * 100))}%"></div></div>
                    </div>`
                    )
                    .join("")
                : `<p style="color:var(--text);font-size:14px;">Cadastre valores nas reservas para ver o ranking.</p>`
            }
          </div>
        </div>

        <div class="panel-card">
          <div class="panel-card__head">
            <div><h3>Formas de Pagamento</h3><p>Distribuição entre Pix, cartões e dinheiro.</p></div>
          </div>
          <div class="bar-list">
            ${
              payEntries.length
                ? payEntries
                    .map(
                      ([pay, val]) => `
                    <div>
                      <div class="bar-item__head"><span>${esc(pay)}</span><strong>${fmtBRL(val)}</strong></div>
                      <div class="bar-track"><div class="bar-fill" style="width:${Math.max(8, Math.round((val / maxPayVal) * 100))}%"></div></div>
                    </div>`
                    )
                    .join("")
                : `<p style="color:var(--text);font-size:14px;">Sem movimentações ainda.</p>`
            }
          </div>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-card__head">
          <div>
            <h3>Controle de Despesas (Combustível, Frota &amp; Parceiros)</h3>
            <p>Mantenha o caixa dos veículos Onix Sedan e Spin sempre atualizado.</p>
          </div>
          <button type="button" class="btn btn-orange btn-sm" id="btnAddExpense">
            <i class="fas fa-plus"></i> Nova Despesa
          </button>
        </div>

        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Data</th>
                <th>Categoria</th>
                <th>Descrição</th>
                <th>Pagamento</th>
                <th>Valor</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${
                expenses.length
                  ? expenses
                      .map(
                        (e) => `
                    <tr>
                      <td>${fmtDateBR(e.date)}</td>
                      <td><span class="mini-tag">${esc(e.category)}</span></td>
                      <td><strong>${esc(e.description)}</strong></td>
                      <td>${esc(e.paymentMethod)}</td>
                      <td style="color:var(--danger);font-weight:800;">− ${fmtBRL(e.amount)}</td>
                      <td>
                        <button type="button" class="icon-mini-btn icon-mini-btn--del" data-del-exp="${esc(e.id)}" title="Excluir despesa">
                          <i class="fas fa-trash"></i>
                        </button>
                      </td>
                    </tr>`
                      )
                      .join("")
                  : `<tr><td colspan="6" style="text-align:center;color:var(--text);">Nenhuma despesa registrada.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </div>`;

    document.getElementById("btnAddExpense")?.addEventListener("click", () => {
      document.getElementById("expDate").value = todayISO();
      document.getElementById("expDesc").value = "";
      document.getElementById("expAmount").value = "";
      openModal("expenseModal");
    });

    container.querySelectorAll("[data-del-exp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (confirm("Remover esta despesa?")) {
          S.deleteExpense(btn.dataset.delExp);
          toast("Despesa excluída.");
          renderApp();
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     TAB 4: CLIENTES
     ------------------------------------------------------------------------ */
  function renderCustomersTab(container) {
    const registered = S.getCustomers ? S.getCustomers() : [];
    const bookings = S.getBookings();
    const map = new Map();

    registered.forEach((c) => {
      const key = S.normalizePhone(c.phone) || (c.email || c.name).toLowerCase();
      map.set(key, {
        id: c.id,
        name: c.name,
        phone: c.phone,
        email: c.email || "",
        hotel: c.hotel || "—",
        registered: true,
        trips: 0,
        spent: 0,
        lastDate: c.createdAt ? c.createdAt.slice(0, 10) : ""
      });
    });

    bookings.forEach((b) => {
      const key = S.normalizePhone(b.customerPhone) || (b.customerEmail || b.customerName).toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          id: b.customerId || "",
          name: b.customerName,
          phone: b.customerPhone,
          email: b.customerEmail || "",
          hotel: b.hotel,
          registered: Boolean(b.customerId),
          trips: 0,
          spent: 0,
          lastDate: b.date
        });
      }
      const c = map.get(key);
      c.trips += 1;
      if (b.hotel && b.hotel !== "A confirmar (Natal/RN)") c.hotel = b.hotel;
      if (b.status !== "cancelada") c.spent += Number(b.amount || 0);
      if (b.date && (!c.lastDate || b.date > c.lastDate)) c.lastDate = b.date;
    });

    const q = state.customerSearch.trim().toLowerCase();
    const list = Array.from(map.values()).filter(
      (c) => !q || `${c.name} ${c.phone} ${c.email} ${c.hotel}`.toLowerCase().includes(q)
    );

    container.innerHTML = `
      <div class="panel-card">
        <div class="panel-card__head">
          <div>
            <h3>Base de Clientes &amp; Viajantes (${list.length})</h3>
            <p>Inclui todos os clientes cadastrados no site (${registered.length}) e quem fez solicitações de passeio.</p>
          </div>
          <div class="search-input-box">
            <i class="fas fa-magnifying-glass"></i>
            <input type="search" id="custSearchInput" value="${esc(state.customerSearch)}" placeholder="Buscar por nome, e-mail, WhatsApp ou hotel...">
          </div>
        </div>

        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Tipo</th>
                <th>WhatsApp / E-mail</th>
                <th>Hotel / Referência</th>
                <th>Pedidos</th>
                <th>Total Acumulado</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              ${
                list.length
                  ? list
                      .map((c) => {
                        const digits = (c.phone || "").replace(/\D/g, "");
                        const wa = digits
                          ? `https://wa.me/${digits.startsWith("55") ? digits : "55" + digits}`
                          : `https://wa.me/${S.getBrand().whatsappNumber}`;
                        return `
                        <tr>
                          <td><strong>${esc(c.name)}</strong></td>
                          <td>
                            <span class="mini-tag" style="${c.registered ? "background:var(--base-soft);color:var(--base-dark);" : ""}">
                              ${c.registered ? "Conta no Site" : "Pedido Avulso"}
                            </span>
                          </td>
                          <td>
                            <div>${esc(c.phone || "—")}</div>
                            ${c.email ? `<small style="color:var(--text);">${esc(c.email)}</small>` : ""}
                          </td>
                          <td>${esc(c.hotel)}</td>
                          <td><span class="mini-tag">${c.trips} pedido(s)</span></td>
                          <td><strong>${fmtBRL(c.spent)}</strong></td>
                          <td>
                            <a href="${wa}" target="_blank" rel="noopener" class="btn btn-green btn-sm">
                              <i class="fab fa-whatsapp"></i> Chamar
                            </a>
                          </td>
                        </tr>`;
                      })
                      .join("")
                  : `<tr><td colspan="7" style="text-align:center;color:var(--text);">Nenhum cliente encontrado.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </div>`;

    const inp = document.getElementById("custSearchInput");
    inp?.addEventListener("input", (e) => {
      state.customerSearch = e.target.value;
      renderCustomersTab(container);
      const next = document.getElementById("custSearchInput");
      if (next) {
        next.focus();
        next.setSelectionRange(next.value.length, next.value.length);
      }
    });
  }

  /* ------------------------------------------------------------------------
     TAB 5: IDENTIDADE VISUAL, UPLOAD DE LOGOMARCA & BACKUP
     ------------------------------------------------------------------------ */
  function renderIdentityTab(container) {
    const b = S.getBrand();

    container.innerHTML = `
      <div class="two-col-grid">
        <!-- Upload & Live Preview da Logomarca -->
        <div class="panel-card">
          <div class="panel-card__head">
            <div>
              <h3>Logomarca Oficial do Site</h3>
              <p>Envie o arquivo PNG, JPG, SVG ou WebP da sua logo — ela atualiza cabeçalho, rodapé, preloader e painel automaticamente.</p>
            </div>
          </div>

          <label class="logo-uploader-box" id="logoDropZone" for="logoFileInput">
            <input type="file" id="logoFileInput" accept="image/*" class="hidden">
            <div style="font-size:34px;color:var(--base);margin-bottom:8px;"><i class="fas fa-cloud-arrow-up"></i></div>
            <strong style="display:block;font-size:15px;">Clique aqui ou arraste a logomarca</strong>
            <span style="font-size:13px;color:var(--text);">Recomendado: PNG transparente ou circular de alta resolução</span>
          </label>

          <div class="form-grid" style="margin-top:18px;">
            <div class="field-group">
              <label for="logoHeightRange">Altura da Logo no Topo (<span id="logoHeightVal">${b.logoHeight || 62}px</span>)</label>
              <input type="range" id="logoHeightRange" min="40" max="76" value="${b.logoHeight || 62}">
            </div>
            <div class="field-group" style="justify-content:center;">
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-top:16px;">
                <input type="checkbox" id="showWordmarkCheck" ${b.showLogoWordmark !== false ? "checked" : ""} style="width:18px;height:18px;accent-color:var(--base);">
                <span>Mostrar texto ao lado da logo</span>
              </label>
            </div>
          </div>

          <div class="logo-preview-stage">
            <div class="logo-preview-tile logo-preview-tile--light">
              <div id="logoPreviewLight">${S.getLogoMarkup("default")}</div>
              <small>Prévia no Cabeçalho</small>
            </div>
            <div class="logo-preview-tile logo-preview-tile--dark">
              <div id="logoPreviewDark">${S.getLogoMarkup("light")}</div>
              <small>Prévia no Rodapé</small>
            </div>
          </div>

          ${
            b.logoDataUrl
              ? `<div style="margin-top:16px;text-align:right;">
                   <button type="button" class="btn btn-danger-soft btn-sm" id="removeLogoBtn">
                     <i class="fas fa-trash"></i> Remover Logo Personalizada
                   </button>
                 </div>`
              : ""
          }
        </div>

        <!-- Dados da Agência e Contatos -->
        <div class="panel-card">
          <div class="panel-card__head">
            <div>
              <h3>Dados da Agência &amp; Contatos</h3>
              <p>Atualize WhatsApp, Instagram, nome do guia e frota exibidos em todo o site.</p>
            </div>
          </div>

          <form id="brandSettingsForm" class="form-grid">
            <div class="field-group">
              <label for="setBrandName">Nome da Agência</label>
              <input type="text" id="setBrandName" value="${esc(b.name)}" required>
            </div>
            <div class="field-group">
              <label for="setBrandSub">Subtítulo / Cidade</label>
              <input type="text" id="setBrandSub" value="${esc(b.subtitle)}">
            </div>
            <div class="field-group">
              <label for="setGuide">Guia Responsável</label>
              <input type="text" id="setGuide" value="${esc(b.guide)}">
            </div>
            <div class="field-group">
              <label for="setPhoneDisplay">Telefone Exibido</label>
              <input type="text" id="setPhoneDisplay" value="${esc(b.phoneDisplay)}" required>
            </div>
            <div class="field-group">
              <label for="setWaNumber">Número WhatsApp (com 55 + DDD)</label>
              <input type="text" id="setWaNumber" value="${esc(b.whatsappNumber)}" required>
            </div>
            <div class="field-group">
              <label for="setInstaHandle">Instagram (@)</label>
              <input type="text" id="setInstaHandle" value="${esc(b.instagramHandle)}">
            </div>
            <div class="field-group field-group--full">
              <label for="setInstaUrl">Link do Instagram</label>
              <input type="url" id="setInstaUrl" value="${esc(b.instagramUrl)}">
            </div>
            <div class="field-group field-group--full">
              <label for="setGoogleUrl">Link das Avaliações no Google Maps</label>
              <input type="url" id="setGoogleUrl" value="${esc(b.googleReviewsUrl)}">
            </div>
            <div class="field-group field-group--full">
              <label for="setFleet">Descrição da Frota</label>
              <input type="text" id="setFleet" value="${esc(b.fleet)}">
            </div>
            <div class="field-group--full" style="display:flex;justify-content:flex-end;gap:10px;margin-top:6px;">
              <button type="submit" class="btn btn-green"><i class="fas fa-floppy-disk"></i> Salvar Configurações</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Backup & Restauração -->
      <div class="panel-card">
        <div class="panel-card__head" style="margin-bottom:0;">
          <div>
            <h3>Backup &amp; Restauração dos Dados</h3>
            <p>Exporte todas as reservas, roteiros, despesas e logo em um arquivo JSON ou restaure em outro dispositivo.</p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-white btn-sm" id="exportBackupBtn">
              <i class="fas fa-download"></i> Baixar Backup JSON
            </button>
            <label class="btn btn-orange btn-sm" for="importBackupInput" style="cursor:pointer;">
              <i class="fas fa-upload"></i> Restaurar Backup
              <input type="file" id="importBackupInput" accept="application/json" class="hidden">
            </label>
          </div>
        </div>
      </div>`;

    async function handleLogoFile(file) {
      if (!file) return;
      const dataUrl = await readFileAsDataUrl(file, 600);
      S.saveBrand({ logoDataUrl: dataUrl });
      toast("Logomarca aplicada com sucesso no site e no painel!");
      renderApp();
    }

    const fileInput = document.getElementById("logoFileInput");
    fileInput?.addEventListener("change", (e) => handleLogoFile(e.target.files?.[0]));

    const dropZone = document.getElementById("logoDropZone");
    dropZone?.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropZone.classList.add("is-dragover");
    });
    dropZone?.addEventListener("dragleave", () => dropZone.classList.remove("is-dragover"));
    dropZone?.addEventListener("drop", (e) => {
      e.preventDefault();
      dropZone.classList.remove("is-dragover");
      handleLogoFile(e.dataTransfer.files?.[0]);
    });

    const range = document.getElementById("logoHeightRange");
    range?.addEventListener("input", (e) => {
      const h = Number(e.target.value);
      document.getElementById("logoHeightVal").textContent = `${h}px`;
      S.saveBrand({ logoHeight: h });
      document.getElementById("logoPreviewLight").innerHTML = S.getLogoMarkup("default");
      document.getElementById("logoPreviewDark").innerHTML = S.getLogoMarkup("light");
      refreshTopBrand();
    });

    document.getElementById("showWordmarkCheck")?.addEventListener("change", (e) => {
      S.saveBrand({ showLogoWordmark: e.target.checked });
      document.getElementById("logoPreviewLight").innerHTML = S.getLogoMarkup("default");
      document.getElementById("logoPreviewDark").innerHTML = S.getLogoMarkup("light");
      refreshTopBrand();
    });

    document.getElementById("removeLogoBtn")?.addEventListener("click", () => {
      S.saveBrand({ logoDataUrl: "" });
      toast("Logo personalizada removida.");
      renderApp();
    });

    document.getElementById("brandSettingsForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      S.saveBrand({
        name: document.getElementById("setBrandName").value.trim(),
        subtitle: document.getElementById("setBrandSub").value.trim(),
        guide: document.getElementById("setGuide").value.trim(),
        phoneDisplay: document.getElementById("setPhoneDisplay").value.trim(),
        whatsappNumber: document.getElementById("setWaNumber").value.replace(/\D/g, ""),
        instagramHandle: document.getElementById("setInstaHandle").value.trim(),
        instagramUrl: document.getElementById("setInstaUrl").value.trim(),
        googleReviewsUrl: document.getElementById("setGoogleUrl").value.trim(),
        fleet: document.getElementById("setFleet").value.trim()
      });
      toast("Configurações salvas e sincronizadas com o site!");
      renderApp();
    });

    document.getElementById("exportBackupBtn")?.addEventListener("click", () => {
      const json = JSON.stringify(S.exportBackup(), null, 2);
      downloadFile(`backup-rota-das-praias-${todayISO()}.json`, json, "application/json");
      toast("Backup JSON baixado!");
    });

    document.getElementById("importBackupInput")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          S.importBackup(parsed);
          toast("Backup restaurado com sucesso!");
          renderApp();
        } catch {
          toast("Arquivo de backup inválido.");
        }
      };
      reader.readAsText(file);
    });
  }

  /* ------------------------------------------------------------------------
     Modals Handlers (Booking, Tour, Expense, PIN)
     ------------------------------------------------------------------------ */
  function openModal(id) {
    document.getElementById(id)?.classList.remove("hidden");
  }

  function closeModals() {
    document.querySelectorAll(".modal-overlay").forEach((m) => m.classList.add("hidden"));
  }

  function openBookingModal(existing = null) {
    const sel = document.getElementById("bkTour");
    const tours = S.getTours(true);
    sel.innerHTML = tours.map((t) => `<option value="${esc(t.title)}">${esc(t.title)}</option>`).join("");

    document.getElementById("bookingModalTitle").textContent = existing
      ? `Editar Reserva ${existing.id}`
      : "Nova Reserva / Agendamento";
    document.getElementById("bkId").value = existing?.id || "";
    document.getElementById("bkCustomer").value = existing?.customerName || "";
    document.getElementById("bkPhone").value = existing?.customerPhone || "";
    if (existing?.tourTitle) sel.value = existing.tourTitle;
    document.getElementById("bkDate").value = existing?.date || todayISO();
    document.getElementById("bkTravelers").value = existing?.travelers || 2;
    document.getElementById("bkVehicle").value = existing?.vehicle || "Chevrolet Onix Sedan (4 lugares)";
    document.getElementById("bkHotel").value = existing?.hotel || "";
    document.getElementById("bkAmount").value = existing?.amount || "";
    document.getElementById("bkPayment").value = existing?.paymentMethod || "Pix";
    document.getElementById("bkStatus").value = existing?.status || "confirmada";
    document.getElementById("bkNotes").value = existing?.notes || "";
    const replyInput = document.getElementById("bkGuideReply");
    if (replyInput) replyInput.value = existing?.guideReply || "";
    openModal("bookingModal");
  }

  function openTourModal(existing = null) {
    document.getElementById("tourModalTitle").textContent = existing ? "Editar Roteiro" : "Novo Roteiro";
    document.getElementById("trId").value = existing?.id || "";
    document.getElementById("trTitle").value = existing?.title || "";
    document.getElementById("trLocation").value = existing?.shortLocation || "";
    document.getElementById("trCategory").value = existing?.category || "praias";
    document.getElementById("trPrice").value = existing?.priceTag || "Privativo · Consulte";
    document.getElementById("trDuration").value = existing?.duration || "Dia Inteiro";
    document.getElementById("trBadge1").value = existing?.badgePrimary || "Destaque";
    document.getElementById("trBadge2").value = existing?.badgeSecondary || "Privativo";
    document.getElementById("trCapacity").value = existing?.capacity || "Até 4 ou 6 pessoas";
    document.getElementById("trImage").value = existing?.image || "assets/img/hero-natal.jpg";
    document.getElementById("trImageFile").value = "";
    document.getElementById("trSummary").value = existing?.summary || "";
    document.getElementById("trStops").value = (existing?.stops || []).join("\n");
    document.getElementById("trNotes").value = existing?.notes || "";
    openModal("tourModal");
  }

  function bindGlobalEvents() {
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-close-modal]") || e.target.classList.contains("modal-overlay")) {
        closeModals();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModals();
    });

    pinBtn?.addEventListener("click", () => {
      document.getElementById("pinFormError")?.classList.add("hidden");
      document.getElementById("currentPinInput").value = "";
      document.getElementById("newPinInput").value = "";
      openModal("pinModal");
    });

    lockBtn?.addEventListener("click", () => {
      S.lock();
      toast("Painel bloqueado.");
      renderApp();
    });

    document.getElementById("changePinForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const cur = document.getElementById("currentPinInput").value.trim();
      const nxt = document.getElementById("newPinInput").value.trim();
      const err = document.getElementById("pinFormError");
      if (cur !== S.getPin()) {
        err.textContent = "PIN atual incorreto.";
        err.classList.remove("hidden");
        return;
      }
      S.setPin(nxt);
      closeModals();
      toast("PIN atualizado com sucesso!");
    });

    document.getElementById("bookingForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const id = document.getElementById("bkId").value;
      const payload = {
        customerName: document.getElementById("bkCustomer").value.trim(),
        customerPhone: document.getElementById("bkPhone").value.replace(/\D/g, ""),
        tourTitle: document.getElementById("bkTour").value,
        date: document.getElementById("bkDate").value,
        travelers: Number(document.getElementById("bkTravelers").value) || 2,
        vehicle: document.getElementById("bkVehicle").value,
        hotel: document.getElementById("bkHotel").value.trim() || "A confirmar",
        amount: Number(document.getElementById("bkAmount").value) || 0,
        paymentMethod: document.getElementById("bkPayment").value,
        status: document.getElementById("bkStatus").value,
        notes: document.getElementById("bkNotes").value.trim(),
        guideReply: document.getElementById("bkGuideReply")?.value.trim() || ""
      };
      if (id) {
        S.updateBooking(id, payload);
        toast(`Reserva ${id} atualizada e sincronizada com o site do cliente!`);
      } else {
        S.addBooking({ ...payload, source: "Painel" });
        toast("Nova reserva registrada na agenda!");
      }
      closeModals();
      renderApp();
    });

    document.getElementById("trImageFile")?.addEventListener("change", async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const dataUrl = await readFileAsDataUrl(f, 900);
      document.getElementById("trImage").value = dataUrl;
      toast("Foto carregada! Clique em Salvar no Site.");
    });

    document.getElementById("tourForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const stops = document
        .getElementById("trStops")
        .value.split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      S.upsertTour({
        id: document.getElementById("trId").value || "",
        title: document.getElementById("trTitle").value.trim(),
        shortLocation: document.getElementById("trLocation").value.trim(),
        category: document.getElementById("trCategory").value,
        priceTag: document.getElementById("trPrice").value.trim(),
        duration: document.getElementById("trDuration").value.trim(),
        badgePrimary: document.getElementById("trBadge1").value.trim(),
        badgeSecondary: document.getElementById("trBadge2").value.trim(),
        capacity: document.getElementById("trCapacity").value.trim(),
        image: document.getElementById("trImage").value.trim() || "assets/img/hero-natal.jpg",
        summary: document.getElementById("trSummary").value.trim(),
        stops: stops.length ? stops : ["Paradas combinadas com o guia credenciado"],
        notes: document.getElementById("trNotes").value.trim(),
        rating: "5.0",
        reviewsLabel: "Guia Credenciado"
      });
      closeModals();
      toast("Roteiro salvo e sincronizado com o site!");
      renderApp();
    });

    document.getElementById("expenseForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      S.addExpense({
        date: document.getElementById("expDate").value,
        category: document.getElementById("expCategory").value,
        description: document.getElementById("expDesc").value.trim(),
        amount: Number(document.getElementById("expAmount").value) || 0,
        paymentMethod: document.getElementById("expPayment").value
      });
      closeModals();
      toast("Despesa registrada!");
      renderApp();
    });

    // Live sync across tabs if a customer registers or submits a reservation on index.html
    window.addEventListener("storage", (e) => {
      if (S.isUnlocked()) {
        renderApp();
        if (e.key === S.KEYS.BOOKINGS) {
          toast("Novo pedido ou atualização recebida do site!");
        } else if (e.key === S.KEYS.CUSTOMERS) {
          toast("Novo cliente cadastrado pelo site!");
        }
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindGlobalEvents();
    renderApp();
  });
})();
