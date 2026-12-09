/* ==========================================================================
   ROTA DAS PRAIAS — Store Compartilhado (Site Público <-> Painel do Lojista)
   Persiste configurações, logomarca, roteiros, reservas, clientes cadastrados,
   sessão do cliente e despesas operacionais com sincronização entre abas.
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    BRAND: "rota_praias_brand_v1",
    TOURS: "rota_praias_tours_v1",
    BOOKINGS: "rota_praias_bookings_v1",
    CUSTOMERS: "rota_praias_customers_v1",
    CUSTOMER_SESSION: "rota_praias_customer_session_v1",
    EXPENSES: "rota_praias_expenses_v1",
    PIN: "rota_praias_admin_pin_v1",
    SESSION: "rota_praias_admin_session_v1"
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function todayISO(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function normalizePhone(phone) {
    const digits = String(phone || "").replace(/\D/g, "");
    if (!digits) return "";
    return digits.startsWith("55") && digits.length >= 12 ? digits.slice(2) : digits;
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return clone(fallback);
      return JSON.parse(raw);
    } catch {
      return clone(fallback);
    }
  }

  function writeJSON(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  const DEFAULT_LOGO_PATH = "assets/img/logo-rota-das-praias.png";

  function getDefaultBrand() {
    const base = (window.ROTA_DATA && window.ROTA_DATA.brand) || {};
    return {
      name: base.name || "Rota das Praias",
      subtitle: "Natal · RN",
      fullName: base.fullName || "Rota das Praias — Agência de Passeios & Transfer",
      guide: base.guide || "Maycsom",
      city: base.city || "Natal - Rio Grande do Norte",
      phoneDisplay: base.phoneDisplay || "(84) 99425-4426",
      whatsappNumber: base.whatsappNumber || "5584994254426",
      instagramHandle: base.instagramHandle || "@_rotadaspraias",
      instagramUrl:
        base.instagramUrl ||
        "https://www.instagram.com/_rotadaspraias?utm_source=qr&xtok=MTNtZ3VqZzl6YnFtbg==",
      googleReviewsUrl:
        base.googleReviewsUrl ||
        "https://www.google.com/maps/place/ROTA+DAS+PRAIAS+AG%C3%8ANCIA+DE+PASSEIOS/@-5.63688,-35.2301275,17z/data=!4m8!3m7!1s0x7b3a79845d0f4bf:0xacf701cf8f5a0976!8m2!3d-5.63688!4d-35.2301275!9m1!1b1!16s%2Fg%2F11sck0ktpx",
      fleet:
        base.fleet ||
        "Chevrolet Onix Sedan (4 lugares) e Spin (6 lugares) — climatizados e higienizados",
      logoDataUrl: "",
      logoHeight: 62,
      showLogoWordmark: true
    };
  }

  function getDefaultTours() {
    const raw = (window.ROTA_DATA && window.ROTA_DATA.tours) || [];
    return raw.map((t, i) => ({
      ...clone(t),
      active: t.active !== false,
      order: i + 1
    }));
  }

  function getSeedCustomers() {
    return [
      {
        id: "CLI-101",
        name: "Camila Ferreira",
        phone: "11988421102",
        email: "camila.ferreira@email.com",
        hotel: "Wish Natal — Via Costeira",
        password: "1234",
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString()
      },
      {
        id: "CLI-102",
        name: "Fernanda Almeida",
        phone: "31994558891",
        email: "fernanda.almeida@email.com",
        hotel: "Praiamar Natal Hotel — Ponta Negra",
        password: "1234",
        createdAt: new Date(Date.now() - 86400000 * 1).toISOString()
      }
    ];
  }

  function getSeedBookings() {
    return [
      {
        id: "RP-1001",
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        updatedAt: new Date(Date.now() - 86400000).toISOString(),
        customerId: "CLI-101",
        customerName: "Camila Ferreira",
        customerPhone: "5511988421102",
        customerEmail: "camila.ferreira@email.com",
        hotel: "Wish Natal — Via Costeira",
        tourId: "praia-da-pipa",
        tourTitle: "Praia da Pipa Completa",
        date: todayISO(1),
        travelers: 4,
        vehicle: "Chevrolet Onix Sedan (4 lugares)",
        amount: 450,
        paymentMethod: "Pix",
        status: "confirmada",
        source: "Site (Cliente Cadastrado)",
        notes: "Casal + 2 amigos. Interesse no passeio de lancha para golfinhos.",
        guideReply: "Reserva confirmada! Buscaremos vocês às 08h00 na recepção do Wish Natal."
      },
      {
        id: "RP-1002",
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        updatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        customerId: "",
        customerName: "Eduardo & Família",
        customerPhone: "5521997103344",
        customerEmail: "",
        hotel: "Serhs Natal Grand Hotel",
        tourId: "transfer-aeroporto",
        tourTitle: "Transfer Aeroporto de Natal 24h",
        date: todayISO(0),
        travelers: 5,
        vehicle: "Chevrolet Spin (6 lugares)",
        amount: 220,
        paymentMethod: "Pix",
        status: "em_andamento",
        source: "WhatsApp",
        notes: "Voo GOL 1652 — chegada às 23h40. 4 malas grandes.",
        guideReply: "Motorista a caminho do Aeroporto Internacional de Natal com placa Rota das Praias."
      },
      {
        id: "RP-1003",
        createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
        updatedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
        customerId: "CLI-102",
        customerName: "Fernanda Almeida",
        customerPhone: "5531994558891",
        customerEmail: "fernanda.almeida@email.com",
        hotel: "Praiamar Natal Hotel — Ponta Negra",
        tourId: "maracajau",
        tourTitle: "Maracajaú — Passeio de Catamarã",
        date: todayISO(3),
        travelers: 2,
        vehicle: "Chevrolet Onix Sedan (4 lugares)",
        amount: 380,
        paymentMethod: "Cartão de Crédito",
        status: "nova",
        source: "Site (Cliente Cadastrado)",
        notes: "Aguardando confirmação do horário da maré baixa.",
        guideReply: ""
      },
      {
        id: "RP-1004",
        createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
        updatedAt: new Date(Date.now() - 86400000).toISOString(),
        customerId: "",
        customerName: "Rodrigo & Patrícia",
        customerPhone: "5541996227780",
        customerEmail: "",
        hotel: "Hotel Vogal Luxury — Ponta Negra",
        tourId: "litoral-sul",
        tourTitle: "Litoral Sul — Passeio das Águas",
        date: todayISO(-1),
        travelers: 2,
        vehicle: "Chevrolet Onix Sedan (4 lugares)",
        amount: 350,
        paymentMethod: "Pix",
        status: "concluida",
        source: "Site",
        notes: "Passeio finalizado com parada na Lagoa de Arituba e Cajueiro.",
        guideReply: "Obrigado por viajar com a Rota das Praias! Esperamos vocês em breve."
      }
    ];
  }

  function getSeedExpenses() {
    return [
      {
        id: "EXP-201",
        date: todayISO(-1),
        category: "Combustível",
        description: "Abastecimento completo Onix Sedan (Roteiro Litoral Sul)",
        paymentMethod: "Pix",
        amount: 145.0
      },
      {
        id: "EXP-202",
        date: todayISO(0),
        category: "Higienização",
        description: "Lavagem e higienização interna Spin 6 lugares",
        paymentMethod: "Dinheiro",
        amount: 75.0
      }
    ];
  }

  /* ------------------------------------------------------------------------
     Public API
     ------------------------------------------------------------------------ */
  const STORE = {
    KEYS: STORAGE_KEYS,
    normalizePhone,

    getBrand() {
      const defaults = getDefaultBrand();
      const saved = readJSON(STORAGE_KEYS.BRAND, {});
      return { ...defaults, ...saved };
    },

    saveBrand(patch) {
      const current = this.getBrand();
      const next = { ...current, ...patch };
      writeJSON(STORAGE_KEYS.BRAND, next);
      return next;
    },

    getTours(includeInactive = false) {
      let list = readJSON(STORAGE_KEYS.TOURS, null);
      if (!Array.isArray(list) || !list.length) {
        list = getDefaultTours();
      }
      return includeInactive ? list : list.filter((t) => t.active !== false);
    },

    saveTours(tours) {
      writeJSON(STORAGE_KEYS.TOURS, tours);
      return tours;
    },

    upsertTour(tourObj) {
      const tours = this.getTours(true);
      const idx = tours.findIndex((t) => t.id === tourObj.id);
      if (idx >= 0) {
        tours[idx] = { ...tours[idx], ...tourObj };
      } else {
        const slug =
          tourObj.id ||
          (tourObj.title || "novo-roteiro")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") +
            "-" +
            String(Date.now()).slice(-4);
        tours.unshift({
          ...tourObj,
          id: slug,
          active: tourObj.active !== false
        });
      }
      this.saveTours(tours);
      return tours;
    },

    deleteTour(tourId) {
      const tours = this.getTours(true).filter((t) => t.id !== tourId);
      this.saveTours(tours);
      return tours;
    },

    resetToursToDefault() {
      const defaults = getDefaultTours();
      this.saveTours(defaults);
      return defaults;
    },

    /* ----------------------------------------------------------------------
       Customer Registration, Login & Session
       ---------------------------------------------------------------------- */
    getCustomers() {
      let list = readJSON(STORAGE_KEYS.CUSTOMERS, null);
      if (!Array.isArray(list)) {
        list = getSeedCustomers();
        writeJSON(STORAGE_KEYS.CUSTOMERS, list);
      }
      return list;
    },

    saveCustomers(list) {
      writeJSON(STORAGE_KEYS.CUSTOMERS, list);
      return list;
    },

    registerCustomer({ name, phone, email = "", hotel = "", password }) {
      const customers = this.getCustomers();
      const normPhone = normalizePhone(phone);
      const normEmail = String(email || "").trim().toLowerCase();

      if (!name || !normPhone || !password) {
        return { ok: false, error: "Preencha nome, WhatsApp e senha." };
      }
      if (normPhone.length < 10) {
        return { ok: false, error: "Informe um WhatsApp válido com DDD (ex: 84 99999-9999)." };
      }
      if (String(password).trim().length < 4) {
        return { ok: false, error: "A senha deve ter pelo menos 4 caracteres." };
      }

      const exists = customers.find(
        (c) =>
          normalizePhone(c.phone) === normPhone ||
          (normEmail && c.email && c.email.toLowerCase() === normEmail)
      );
      if (exists) {
        return {
          ok: false,
          error: "Já existe uma conta cadastrada com esse WhatsApp ou e-mail. Faça login na aba Entrar."
        };
      }

      const customer = {
        id: `CLI-${101 + customers.length + Math.floor(Math.random() * 5)}`,
        name: String(name).trim(),
        phone: normPhone,
        email: normEmail,
        hotel: String(hotel || "").trim(),
        password: String(password).trim(),
        createdAt: new Date().toISOString()
      };

      customers.unshift(customer);
      this.saveCustomers(customers);
      this.setCurrentCustomer(customer.id);
      return { ok: true, customer };
    },

    loginCustomer(identifier, password) {
      const customers = this.getCustomers();
      const raw = String(identifier || "").trim();
      const normPhone = normalizePhone(raw);
      const normEmail = raw.toLowerCase();
      const pass = String(password || "").trim();

      const found = customers.find((c) => {
        const phoneMatch = normPhone && normalizePhone(c.phone) === normPhone;
        const emailMatch = normEmail && c.email && c.email.toLowerCase() === normEmail;
        return phoneMatch || emailMatch;
      });

      if (!found) {
        return { ok: false, error: "Conta não encontrada. Verifique o WhatsApp/e-mail ou cadastre-se." };
      }
      if (found.password !== pass) {
        return { ok: false, error: "Senha incorreta. Tente novamente." };
      }

      this.setCurrentCustomer(found.id);
      return { ok: true, customer: found };
    },

    updateCustomerProfile(customerId, patch) {
      const list = this.getCustomers().map((c) => {
        if (c.id !== customerId) return c;
        return {
          ...c,
          name: patch.name !== undefined ? String(patch.name).trim() : c.name,
          phone: patch.phone !== undefined ? normalizePhone(patch.phone) : c.phone,
          email: patch.email !== undefined ? String(patch.email).trim().toLowerCase() : c.email,
          hotel: patch.hotel !== undefined ? String(patch.hotel).trim() : c.hotel
        };
      });
      this.saveCustomers(list);
      return list.find((c) => c.id === customerId) || null;
    },

    setCurrentCustomer(customerId) {
      if (!customerId) {
        localStorage.removeItem(STORAGE_KEYS.CUSTOMER_SESSION);
      } else {
        localStorage.setItem(STORAGE_KEYS.CUSTOMER_SESSION, customerId);
      }
    },

    getCurrentCustomer() {
      const id = localStorage.getItem(STORAGE_KEYS.CUSTOMER_SESSION);
      if (!id) return null;
      return this.getCustomers().find((c) => c.id === id) || null;
    },

    logoutCustomer() {
      localStorage.removeItem(STORAGE_KEYS.CUSTOMER_SESSION);
    },

    /* ----------------------------------------------------------------------
       Bookings / Pedidos (Shared Site <-> Painel do Lojista)
       ---------------------------------------------------------------------- */
    getBookings() {
      let list = readJSON(STORAGE_KEYS.BOOKINGS, null);
      if (!Array.isArray(list)) {
        list = getSeedBookings();
        writeJSON(STORAGE_KEYS.BOOKINGS, list);
      }
      return list;
    },

    saveBookings(list) {
      writeJSON(STORAGE_KEYS.BOOKINGS, list);
      return list;
    },

    getBookingsForCustomer(customer) {
      if (!customer) return [];
      const normPhone = normalizePhone(customer.phone);
      return this.getBookings().filter((b) => {
        if (b.customerId && b.customerId === customer.id) return true;
        if (normPhone && normalizePhone(b.customerPhone) === normPhone) return true;
        if (customer.email && b.customerEmail && b.customerEmail.toLowerCase() === customer.email.toLowerCase()) {
          return true;
        }
        return false;
      });
    },

    findBookingsByQuery(query) {
      const raw = String(query || "").trim();
      if (!raw) return [];
      const upper = raw.toUpperCase();
      const normPhone = normalizePhone(raw);

      return this.getBookings().filter((b) => {
        if (String(b.id || "").toUpperCase() === upper) return true;
        if (String(b.id || "").toUpperCase().includes(upper) && upper.startsWith("RP")) return true;
        if (normPhone.length >= 8 && normalizePhone(b.customerPhone).endsWith(normPhone)) return true;
        return false;
      });
    },

    addBooking(payload) {
      const list = this.getBookings();
      const maxExisting = list.reduce((max, b) => {
        const num = parseInt(String(b.id || "").replace(/\D/g, ""), 10);
        return Number.isFinite(num) && num > max ? num : max;
      }, 1000);
      const nextCode = `RP-${maxExisting + 1}`;
      const nowIso = new Date().toISOString();

      const item = {
        id: payload.id || nextCode,
        createdAt: nowIso,
        updatedAt: nowIso,
        customerId: payload.customerId || "",
        customerName: (payload.customerName || "Cliente Site").trim(),
        customerPhone: String(payload.customerPhone || "").replace(/\D/g, ""),
        customerEmail: (payload.customerEmail || "").trim().toLowerCase(),
        hotel: (payload.hotel || "A confirmar (Natal/RN)").trim(),
        tourId: payload.tourId || "",
        tourTitle: payload.tourTitle || "Roteiro Personalizado",
        date: payload.date || todayISO(2),
        travelers: Number(payload.travelers) || 2,
        vehicle:
          payload.vehicle ||
          (Number(payload.travelers) > 4
            ? "Chevrolet Spin (6 lugares)"
            : "Chevrolet Onix Sedan (4 lugares)"),
        amount: Number(payload.amount) || 0,
        paymentMethod: payload.paymentMethod || "Pix",
        status: payload.status || "nova",
        source: payload.source || "Site",
        notes: (payload.notes || "").trim(),
        guideReply: (payload.guideReply || "").trim()
      };
      list.unshift(item);
      this.saveBookings(list);
      return item;
    },

    updateBooking(id, patch) {
      const nowIso = new Date().toISOString();
      const list = this.getBookings().map((b) =>
        b.id === id ? { ...b, ...patch, updatedAt: nowIso } : b
      );
      this.saveBookings(list);
      return list;
    },

    deleteBooking(id) {
      const list = this.getBookings().filter((b) => b.id !== id);
      this.saveBookings(list);
      return list;
    },

    /* ----------------------------------------------------------------------
       Expenses
       ---------------------------------------------------------------------- */
    getExpenses() {
      let list = readJSON(STORAGE_KEYS.EXPENSES, null);
      if (!Array.isArray(list)) {
        list = getSeedExpenses();
        writeJSON(STORAGE_KEYS.EXPENSES, list);
      }
      return list;
    },

    addExpense(exp) {
      const list = this.getExpenses();
      const item = {
        id: `EXP-${Date.now().toString().slice(-5)}`,
        date: exp.date || todayISO(0),
        category: exp.category || "Combustível",
        description: (exp.description || "").trim(),
        paymentMethod: exp.paymentMethod || "Pix",
        amount: Number(exp.amount) || 0
      };
      list.unshift(item);
      writeJSON(STORAGE_KEYS.EXPENSES, list);
      return item;
    },

    deleteExpense(id) {
      const list = this.getExpenses().filter((e) => e.id !== id);
      writeJSON(STORAGE_KEYS.EXPENSES, list);
      return list;
    },

    /* PIN Management (Default: 1234) */
    getPin() {
      return localStorage.getItem(STORAGE_KEYS.PIN) || "1234";
    },

    setPin(newPin) {
      localStorage.setItem(STORAGE_KEYS.PIN, String(newPin).trim());
    },

    isUnlocked() {
      return sessionStorage.getItem(STORAGE_KEYS.SESSION) === "unlocked";
    },

    unlock() {
      sessionStorage.setItem(STORAGE_KEYS.SESSION, "unlocked");
    },

    lock() {
      sessionStorage.removeItem(STORAGE_KEYS.SESSION);
    },

    /* Backup & Restore */
    exportBackup() {
      return {
        exportedAt: new Date().toISOString(),
        brand: this.getBrand(),
        tours: this.getTours(true),
        customers: this.getCustomers(),
        bookings: this.getBookings(),
        expenses: this.getExpenses()
      };
    },

    importBackup(data) {
      if (!data || typeof data !== "object") return false;
      if (data.brand) writeJSON(STORAGE_KEYS.BRAND, data.brand);
      if (Array.isArray(data.tours)) writeJSON(STORAGE_KEYS.TOURS, data.tours);
      if (Array.isArray(data.customers)) writeJSON(STORAGE_KEYS.CUSTOMERS, data.customers);
      if (Array.isArray(data.bookings)) writeJSON(STORAGE_KEYS.BOOKINGS, data.bookings);
      if (Array.isArray(data.expenses)) writeJSON(STORAGE_KEYS.EXPENSES, data.expenses);
      return true;
    },

    /* Render Brand Logo HTML (Uses custom uploaded logo if present, else official logo-rota-das-praias.png) */
    getLogoMarkup(variant = "default") {
      const brand = this.getBrand();
      const isLight = variant === "light";
      const isPreloader = variant === "preloader";
      const isAdmin = variant === "admin";
      const logoSrc = brand.logoDataUrl || DEFAULT_LOGO_PATH;

      if (isPreloader) {
        return `<img src="${logoSrc}" alt="${brand.name}" class="brand-custom-logo brand-custom-logo--preloader">`;
      }

      const nameParts = (brand.name || "Rota das Praias").trim().split(/\s+/);
      const lastWord = nameParts.length > 1 ? nameParts.pop() : "";
      const firstWords = nameParts.join(" ");

      const wordmark = brand.showLogoWordmark
        ? `<span class="brand-mark__text">
            <span class="brand-mark__name">${firstWords}${lastWord ? ` <em>${lastWord}</em>` : ""}</span>
            <span class="brand-mark__sub">${brand.subtitle || "Natal · RN"}</span>
          </span>`
        : "";

      const baseH = Number(brand.logoHeight) || 62;
      const h = isAdmin ? Math.min(48, baseH) : isLight ? Math.max(64, baseH) : baseH;
      return `
        <span class="brand-mark ${isLight ? "brand-mark--light" : ""}">
          <img src="${logoSrc}" alt="${brand.name}" class="brand-custom-logo" style="height:${h}px;">
          ${wordmark}
        </span>`;
    }
  };

  window.ROTA_STORE = STORE;
})();
