/* Calculadora de la reforma: lo que se ve en la página. Las cuentas están en calculo.js; los textos de los pasos, en relato.js.
   Diseño: el del equipo en Stitch (14-dic). Las clases son de Tailwind (estilo/): se escriben completas, sin armarlas por partes.
   Nada sale del navegador: no hay cookies, ni almacenamiento, ni pedidos a otros sitios. La tarjeta para compartir
   se dibuja aquí mismo, en un lienzo, y solo sale del celular si la persona la comparte. */
{
  "use strict";
  const C = window.Calculo, F = C.FUENTES, R = window.Relato;
  const NOMBRE = "¿Quién paga?";
  // La dirección pública (vuelta 13). Si cambia (un dominio propio, por ejemplo), se cambia solo aquí y en las etiquetas og: de index.html.
  const ENLACE_PUBLICO = "https://quienpaga.github.io/", ENLACE_CORTO = "quienpaga.github.io";
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  // ---------- formato ----------
  const miles = n => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const pesos = n => (n < -0.5 ? "−" : "") + "$" + miles(n);
  const mas = n => (n < -0.5 ? "−" : "+") + "$" + miles(n);
  const unos = n => "$" + miles(Math.round(n / 1000) * 1000);
  const dec = (n, d = 1) => n.toFixed(d).replace(".", ",").replace(/,0+$/, "");
  const millones = n => "$" + dec(n / 1e6) + " millones";
  // Ventas del año en millones, sin decimales y con punto de miles: $144 millones, $1.800 millones.
  const millonesAno = n => "$" + miles(Math.round(n / 1e6)) + " millones";
  // Lo que se paga de cada $100 con una tarifa: 0,012 → "$1,20"; 0,02 → "$2".
  const porCien = t => "$" + dec(100 * t, 2);
  // Millones con punto de miles y un decimal: $1.870,6 millones.
  const millonesD = n => { const d = Math.round(Math.abs(n) / 1e5); return "$" + miles(Math.floor(d / 10)) + (d % 10 ? "," + (d % 10) : "") + " millones"; };
  // Espacio que no se parte entre la cifra y su unidad ("40 %" no deja el "%" solo en la línea de abajo).
  const nb = s => s.replace(/(\d) (%|UVT)/g, "$1\u00a0$2");
  const ic = (nombre, clase = "") => `<span class="ms ${clase}" data-icono="${nombre}" aria-hidden="true"></span>`;
  const mayus = s => s[0].toUpperCase() + s.slice(1);
  const origen = (...ids) => origenCon("", ...ids);
  // El detalle técnico (lecturas alternas, por qué hay un rango) va dentro del "¿De dónde sale?", no a la vista.
  const origenQue = (que, nota, ...ids) => !que ? origenCon(nota, ...ids)
    : `<details class="fuente"><summary>Qué es y de dónde sale</summary><div><p class="que"><b>En palabras sencillas.</b> ${que}</p>${nota ? `<p>${nota}</p>` : ""}${[...new Set(ids)].map(id => `<p><b>${F[id].titulo}.</b> ${F[id].texto}</p>`).join("")}</div></details>`;
  const origenCon = (nota, ...ids) => `<details class="fuente"><summary>¿De dónde sale?</summary><div>${nota ? `<p>${nota}</p>` : ""}${[...new Set(ids)].map(id => `<p><b>${F[id].titulo}.</b> ${F[id].texto}</p>`).join("")}</div></details>`;

  // ---------- estado ----------
  // Vuelta 14 (15-dic): sale "Lo que baja" (veterinario y bici, pedido del equipo) y entra el recibo de la luz (ponencia, art. 76).
  const CAMPOS = ["sueldo", "cuota", "pareja", "apps", "portatil", "celular", "boletas", "eeuu", "china", "galones", "acpm",
                  "cervezas", "trago", "cajetillas", "airbnb", "carro", "kwh", "ventas"];
  const POR_DEFECTO = { cuota: C.CUOTA_POR_PERSONA, portatil: 2000000, celular: 900000, boletas: 400000, eeuu: 300000, china: 400000, galones: 12, acpm: 40,
                        cervezas: 6, trago: 80000, cajetillas: 3, airbnb: 800000, carro: 80000000, kwh: 150 };
  const SIN_MILES = new Set(["galones", "acpm", "cervezas", "cajetillas", "kwh"]);
  const leer = id => Number(($("#" + id).value || "").replace(/\D/g, "")) || 0;
  const valorInicial = id => POR_DEFECTO[id] ? (SIN_MILES.has(id) ? String(POR_DEFECTO[id]) : miles(POR_DEFECTO[id])) : "";
  let tipo = "empleado", personas = 0, ejemplo = null;
  // La barra del celular sale solo cuando la persona ya tocó algo y la factura no está a la vista.
  let tocado = false, facturaVisible = false;
  const barra = () => { $("#barra").classList.toggle("oculto", !tocado || facturaVisible); document.body.classList.toggle("con-barra", tocado); };
  // Con un caso de ejemplo, la página habla en tercera persona: así nadie cree que ya le calcularon lo suyo.
  const voz = () => ejemplo === null
    ? { te: "te", tu: "tu", tus: "tus", pagarias: "pagarías", dejarias: "dejarías", entra: "te entra", aTi: "te costaría a ti", tendrias: "Tendrías", recibes: "recibes", pagan: "te pagan",
        pagas: "pagas", ganas: "ganas", sigues: "Lo sigues", paraTi: "para ti", sueldo: "tu sueldo", vendes: "vendes" }
    : { te: "le", tu: "su", tus: "sus", pagarias: "pagaría", dejarias: "dejaría", entra: "le entra", aTi: "le costaría a la persona del ejemplo", tendrias: "Tendría", recibes: "recibe", pagan: "le pagan",
        pagas: "paga", ganas: "gana", sigues: "Lo sigue", paraTi: "en este ejemplo", sueldo: "su sueldo", vendes: "vende" };
  const cosas = new Set();

  function entrada() {
    const si = (cosa, valor) => cosas.has(cosa) ? valor : 0;
    // Con "Tengo un negocio" no hay sueldo: lo que se pone son las ventas del negocio (vuelta 16).
    return { tipo, sueldo: tipo === "negocio" ? 0 : leer("sueldo"), personas: tipo === "empleado" ? personas : 0, pareja: leer("pareja"), cuota: leer("cuota"),
             ventas: tipo === "negocio" ? leer("ventas") : 0, actividad: $("#actividad").value,
             moto: cosas.has("moto") ? $("#moto").value : "no", portatil: si("portatil", leer("portatil")), celular: si("celular", leer("celular")),
             boletas: si("boletas", leer("boletas")), comprasEEUU: si("internet", leer("eeuu")), comprasChina: si("internet", leer("china")),
             galones: si("gasolina", leer("galones")), acpm: si("acpm", leer("acpm")),
             apps: tipo === "empleado" ? leer("apps") : 0, cervezas: si("cerveza", leer("cervezas")), trago: si("trago", leer("trago")),
             cajetillas: si("cigarrillo", leer("cajetillas")), airbnb: si("airbnb", leer("airbnb")), carro: si("carro", leer("carro")),
             luz: si("luz", leer("kwh")) };
  }
  // Lo que te entra en un año, solo para comparar: 12 sueldos y la prima con contrato; 12 pagos en los demás casos.
  const ingresoAno = e => (e.tipo === "empleado" ? 13 : 12) * e.sueldo;

  // ---------- deslizadores del perfil (cada uno va pegado a su casilla) ----------
  function pintarRango(r) {
    const min = +r.min, max = +r.max;
    r.style.setProperty("--pct", `${Math.max(0, Math.min(100, 100 * (+r.value - min) / (max - min)))}%`);
  }
  function sincronizarRangos() {
    $$("input[type=range][data-para]").forEach(r => { r.value = String(Math.min(+r.max, Math.max(+r.min, leer(r.dataset.para)))); pintarRango(r); });
  }

  // ---------- personas tipo ----------
  const PERSONAS = window.Casos.PERSONAS;
  const EMOJI_CASO = { domiciliario: "motorcycle", "recien-graduada": "laptop", tecnico: "hammer_and_wrench", "con-dos-hijos": "baby_bottle",
                       profesional: "briefcase", contratista: "page_facing_up", "vendedora-informal": "shopping_cart", estudiante: "graduation_cap" };
  // Los casos sin emoji propio llevan un ícono de Material Symbols (letras/), como la tienda (vuelta 16).
  const ICONO_CASO = { tendera: "storefront" };
  const emo = (nombre, clase = "w-6 h-6") => `<img src="emoji/${nombre}.webp" alt="" width="48" height="48" class="${clase}" decoding="async">`;

  const COSAS = ["luz", "moto", "gasolina", "acpm", "cerveza", "trago", "cigarrillo", "internet", "portatil", "celular", "boletas", "carro", "airbnb"];
  function ponerCosa(cosa, activa) {
    if (activa) cosas.add(cosa); else cosas.delete(cosa);
    $(`#compras [data-cosa="${cosa}"]`).setAttribute("aria-pressed", String(activa));
    $("#d-" + cosa).classList.toggle("oculto", !activa);
  }

  function ponerPersona(i) {
    const p = PERSONAS[i];
    for (const id of CAMPOS) $("#" + id).value = valorInicial(id);
    $("#moto").value = "100-200";
    for (const c of COSAS) ponerCosa(c, c in p.cosas);
    for (const [c, v] of Object.entries(p.cosas)) {
      if (c === "moto") $("#moto").value = v;
      else if (c === "gasolina") $("#galones").value = v;
      else if (c === "acpm") $("#acpm").value = v;
      else if (c === "cerveza") $("#cervezas").value = v;
      else if (c === "cigarrillo") $("#cajetillas").value = v;
      else if (c === "luz") $("#kwh").value = v;
      else if (c === "internet") { $("#china").value = v.china ? miles(v.china) : ""; $("#eeuu").value = v.eeuu ? miles(v.eeuu) : ""; }
      else $("#" + c).value = miles(v);
    }
    personas = p.personas || 0;
    $("#apps").value = p.apps ? miles(p.apps) : "";
    $("#sueldo").value = p.sueldo ? miles(p.sueldo) : "";
    $("#ventas").value = p.negocio ? miles(p.negocio.ventas) : "";
    $("#actividad").value = p.negocio ? p.negocio.actividad : "tienda";
    ejemplo = i;
    $$("#ejemplos button").forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
    ponerTipo(p.tipo, true);
  }

  function dejarEjemplo() {
    if (ejemplo === null) return;
    ejemplo = null;
    $$("#ejemplos button").forEach(b => b.setAttribute("aria-pressed", "false"));
  }

  const ETIQUETA_SUELDO = {
    empleado: "¿Cuánto ganas al mes, antes de descuentos?",
    independiente: "¿Cuánto te pagan al mes, antes de descuentos?",
    informal: "¿Cuánto te entra al mes, más o menos? (opcional: solo para comparar)",
    ninguno: "¿Cuánto te entra al mes? (opcional: mesada o trabajos sueltos)",
    negocio: "¿Cuánto vende tu negocio al mes?",
  };
  function ponerTipo(t, desdeEjemplo) {
    tipo = t;
    if (!desdeEjemplo) dejarEjemplo();
    $$("#tipo button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tipo === t)));

    $("#campo-apps").classList.toggle("oculto", t !== "empleado");
    $("#campo-sueldo").classList.toggle("oculto", t === "negocio");
    $("#campo-negocio").classList.toggle("oculto", t !== "negocio");
    $("#etiqueta-sueldo").textContent = ETIQUETA_SUELDO[t];
    pintar();
  }

  // ---------- la factura ----------
  const EMOJI = { salud: "stethoscope", renta: "receipt", cuota: "baby_bottle", soat: "motorcycle", portatil: "laptop", celular: "mobile_phone",
                  boletas: "admission_tickets", compras: "globe_showing_americas", china: "package", gasolina: "fuel_pump", acpm: "delivery_truck", "i-trabajador": "bust_in_silhouette",
                  cerveza: "beer_mug", trago: "tumbler_glass", cigarrillo: "cigarette", airbnb: "bed", carro: "automobile", veterinario: "dog_face", bici: "bicycle",
                  luz: "receipt", simple: "shopping_cart" };
  const PILL = { pelea: "pill pill-pelea", anuncio: "pill pill-anuncio", nadie: "pill pill-nadie", otra: "pill pill-anuncio", ponencia: "pill pill-pelea", gobierno: "pill pill-anuncio", cayo: "pill pill-cayo" };

  // Todo lo de la factura está en el texto aprobado en primer debate: lo dice una vez la cabeza de la factura, no cada renglón (14-dic).
  // Lo que se pelea (o no) va en una línea corta: primero la etiqueta, después la fuente.
  // "Qué es": una o dos frases en palabras sencillas por renglón (pedido del equipo, 17-dic: un botón de información que explique).
  const QUE_ES = {
    salud: "Lo que pagas cada mes para la salud (la EPS): un porcentaje de lo que ganas. La reforma sube ese porcentaje desde cierto sueldo: entre más ganas, más alto.",
    renta: "El impuesto sobre lo que te entra en el año, después de descuentos. Hoy se empieza a pagar desde $57,1 millones al año; con la reforma, desde $37,7 millones, así que más gente lo paga.",
    cuota: "La plata que la caja de compensación le da cada mes al trabajador con contrato por cada hijo o persona a cargo. Hoy la recibe quien gana hasta 4 salarios mínimos; la reforma la deja hasta 2.",
    soat: "El seguro obligatorio de la moto. Hoy las motos de hasta 200 c.c. pagan la mitad; la reforma les quitaba esa rebaja.",
    portatil: "El IVA es el impuesto que va dentro del precio de lo que compras. Hoy los computadores de hasta $2,6 millones no lo pagan; con la reforma pagan 19 %.",
    celular: "El IVA es el impuesto que va dentro del precio de lo que compras. Hoy los celulares de hasta $1,15 millones no lo pagan; con la reforma pagan 19 %.",
    boletas: "El IVA es el impuesto que va dentro del precio. Hoy ninguna boleta de cine, concierto o partido lo paga; con la reforma, las de más de $209.496 pagan 19 %.",
    compras: "Hoy lo que compras por internet en Estados Unidos, hasta 200 dólares, no paga IVA por el tratado de libre comercio. La reforma quita esa regla: pagas 19 %.",
    china: "Las compras que llegan de China (Shein, Temu, AliExpress) ya pagan IVA de 19 % hoy, porque no hay tratado de libre comercio. La reforma no les cambia eso.",
    gasolina: "La gasolina paga hoy un IVA bajo, de 5 %. La reforma lo sube a 19 %: unos $1.417 más por galón.",
    acpm: "El ACPM (diésel) se vende hoy más barato que en el mercado internacional porque el Gobierno pone la diferencia. La reforma lo sube poco a poco hasta ese precio.",
    cerveza: "La cerveza paga un impuesto dentro del precio. La reforma le suma una parte fija por cada grado de alcohol: unos $160 más por una de 330 ml a 4 grados.",
    trago: "El trago paga hoy un IVA de 5 %. La reforma lo sube a 19 %.",
    cigarrillo: "Cada cajetilla paga un impuesto fijo dentro del precio. La reforma lo sube de $4.446 a $9.500.",
    airbnb: "Un impuesto nuevo de 16 % al alojamiento que reservas por Airbnb o Booking, cuando quien arrienda es una persona que no cobra IVA.",
    carro: "Los carros nuevos pagan un impuesto dentro del precio. La reforma lo sube de 8 % a 10 % (y de 16 % a 18 % en los más caros).",
    luz: "Un cobro nuevo de unos $29 por cada kWh que gastes. El kWh es la medida de la energía que sale en tu recibo.",
    simple: "El régimen simple es una forma de pagar impuestos para negocios pequeños: un porcentaje de todo lo que vendes. La reforma sube ese porcentaje en varios grupos.",
    "i-trabajador": "Quien trabaja sin contrato ni planilla no paga salud ni renta por lo que gana, así que esa parte de la reforma no le llega. Le llega por lo que compra.",
  };

  function renglon({ id, igual = false, baja = false, pendiente = false, nombre, detalle, valor, sub, extra = "", nota = "", fuentes, actividad = null }) {
    const t0 = igual && !(R.TRAMITE[id] && R.TRAMITE[id].estado === "cayo") ? null : R.TRAMITE[id];
    const t = t0 && t0.soloActividad && t0.soloActividad !== actividad ? null : t0;   // la nota del simple es solo para tiendas
    const caja = igual ? "bg-light-surface-container text-light-on-surface-variant" : baja ? "bg-approved-container text-on-approved-container"
      : pendiente ? "bg-pending-container text-on-pending-container" : "bg-light-secondary-container text-light-on-secondary-container";
    return `<li class="renglon" id="mov-${id}">
      <div class="flex items-start gap-2.5">
        <span class="w-9 h-9 rounded flex items-center justify-center shrink-0 ${caja}">${emo(EMOJI[id] || "receipt")}</span>
        <div class="flex-1 min-w-0 flow-root">
          <div class="float-right ml-3 text-right"><span class="font-mono text-mono-lg tabular-nums block ${igual ? "text-light-on-surface-variant" : baja ? "text-approved" : pendiente ? "text-on-pending-container" : "text-light-secondary"}">${valor}</span><span class="font-mono text-mono-sm text-light-on-surface-variant">${sub}</span></div>
          <div class="font-title text-title-md text-light-on-surface">${nombre}</div>
          <div class="font-body text-body-md text-light-on-surface-variant">${detalle}</div>
        </div>
      </div>
      ${extra ? `<p class="extra font-body text-body-md text-light-on-surface">${extra}</p>` : ""}${t ? `<p class="tramite"><span class="${PILL[t.estado] || "pill pill-pelea"}">${t.etiqueta}</span> ${t.texto}</p>` : ""}${origenQue(QUE_ES[id], nota, ...fuentes)}</li>`;
  }

  function renglonHTML(l, e, declarar) {
    const cero = { valor: "$0", sub: "no cambia" };
    switch (l.id) {
      case "salud": {
        const d = l.reforma - l.hoy, sube = d > 0.5;
        return renglon({ id: "salud", igual: !sube, nombre: "Salud",
          detalle: sube ? `${pesos(l.hoy)} → ${pesos(l.reforma)} al mes (del ${dec(l.tasaHoy * 100)} % al ${dec(l.tasaRef * 100)} %)`
                        : (e.tipo === "independiente" ? "Para el contratista solo sube desde unos $8,75 millones al mes." : "Hasta 2 salarios mínimos ($3,5 millones) no sube."),
          ...(sube ? { valor: mas(12 * d), sub: `${mas(d)} al mes` } : cero),
          nota: sube && l.porTramos !== null ? `Si el porcentaje se cobrara solo sobre la parte del sueldo de cada tramo, serían ${mas(l.porTramos)} al mes.` : "",
          fuentes: [l.fuente] });
      }
      case "renta": {
        const rango = l.max - l.min > 0.5, d = l.min - l.hoy, sube = Math.abs(d) > 0.5;
        const fuentes = ["renta"];
        let extra = "", nota = "";
        if (rango) {
          const partes = [];
          if (l.dependeDelTope) { partes.push("de la cifra del tope para declarar"); fuentes.push("tope"); }
          if (l.depende72) { partes.push("de si se quita el descuento de 72 UVT por persona a cargo"); fuentes.push("dep72"); }
          extra = `Si se confirma lo pendiente: <b>${mas(l.max - l.hoy)}</b> al año.`;
          nota = `El rango depende ${partes.join(" y ")}, que ${partes.length > 1 ? "están" : "está"} por confirmar. En el total va lo más bajo.`;
        } else if (declarar && declarar.reforma && !declarar.hoy) fuentes.push("tope");
        if (l.apps > 0) { fuentes.push("apps"); extra += `${extra ? " " : ""}Cuenta ${pesos(l.apps)} al mes por apps, aparte del sueldo.`; }
        return renglon({ id: "renta", igual: !(sube || rango), nombre: "Renta",
          detalle: !rango && l.hoy < 0.5 && l.reforma < 0.5 ? `no ${voz().pagas}, ni hoy ni con la reforma` : `${pesos(l.hoy)} → ${rango ? `${pesos(l.min)} a ${pesos(l.max)}` : pesos(l.reforma)} al año`,
          ...(sube ? { valor: mas(d), sub: `${mas(d / 12)} al mes` } : cero), extra, nota, fuentes });
      }
      case "cuota": {
        const d = l.hoy - l.reforma, pierde = d > 0.5;
        const v = voz(), quienes = e.personas === 1 ? `${v.tu} hijo o persona a cargo` : `${v.tus} ${e.personas} hijos o personas a cargo`;
        return renglon({ id: "cuota", igual: !pierde, pendiente: pierde, nombre: "Subsidio de la caja",
          detalle: `por ${quienes}: ${pesos(l.hoy)} → ${pesos(l.reforma)} al mes`,
          ...(pierde ? { valor: mas(12 * d), sub: "al año, por confirmar" } : cero),
          nota: pierde ? "Desde 2027 solo lo reciben quienes ganan hasta 2 salarios mínimos ($3,5 millones) y cuyo hogar no pasa de 3 ($5,3 millones)."
            : l.hoy === 0 ? `Hoy no lo ${v.recibes}: es para quienes ganan hasta 4 salarios mínimos ($7 millones), con un hogar de hasta 6 ($10,5 millones).`
            : `${v.sigues} recibiendo: ${v.ganas} hasta 2 salarios mínimos y el hogar no pasa de 3.`,
          fuentes: ["cuota"] });
      }
      case "soat": {
        // Vuelta 16: las dos plenarias lo quitaron (16-dic). El renglón queda para decir que ya no sube y cuánto habría subido.
        const d = l.habria || 0;
        return renglon({ id: "soat", igual: true, nombre: `SOAT de ${voz().tu} moto`,
          detalle: d > 0 ? `${l.nombre}: la rebaja de hoy sigue. Sin ella, habría subido unos ${unos(d)} al año` : `${l.nombre}: hoy no tiene rebaja`,
          valor: "$0", sub: d > 0 ? "ya no sube" : "no cambia", fuentes: ["soat"] });
      }
      case "portatil": case "celular": {
        const cosa = l.id === "portatil" ? "portátil" : "celular";
        return renglon({ id: l.id, igual: !l.cambia, nombre: `IVA del ${cosa}`,
          detalle: l.cambia ? `de ${pesos(l.precio)}: hoy sin IVA → 19 %` : `de ${pesos(l.precio)}: cuesta más de ${pesos(l.tope)} y ya paga IVA hoy`,
          ...(l.cambia ? { valor: mas(l.reforma), sub: "una vez" } : cero), fuentes: ["iva_aparatos"] });
      }
      case "boletas":
        return renglon({ id: "boletas", nombre: "IVA de las boletas", detalle: `${pesos(l.gasto)} al año en boletas de más de $209.496: hoy sin IVA → 19 %`,
          valor: mas(l.reforma), sub: "al año", fuentes: ["iva_boletas"] });
      case "compras":
        return renglon({ id: "compras", nombre: "IVA de compras a Estados Unidos",
          detalle: `${pesos(l.gasto)} al año en envíos de hasta 200 dólares: hoy sin IVA → 19 %`,
          valor: `+${unos(l.reforma)}`, sub: "al año", fuentes: ["iva_compras"] });
      case "china":
        return renglon({ id: "china", igual: true, nombre: "Shein, Temu, AliExpress",
          detalle: `${pesos(l.gasto)} al año: estas compras ya pagan IVA de 19 % hoy`, ...cero, fuentes: ["iva_china"] });
      case "acpm":
        return renglon({ id: "acpm", pendiente: true, nombre: "Precio del ACPM",
          detalle: `${l.galones} ${l.galones === 1 ? "galón" : "galones"} al mes: unos $${miles(C.ACPM_POR_GALON)} más por galón cuando llegue al precio internacional (2028). Hoy, unos $11.300`,
          valor: `+${unos(l.reforma)}`, sub: "al año, por confirmar", fuentes: ["acpm"] });
      case "gasolina":
        return renglon({ id: "gasolina", nombre: "IVA de la gasolina",
          detalle: `${l.galones} ${l.galones === 1 ? "galón" : "galones"} al mes: del 5 % al 19 %, unos $${miles(C.GASOLINA_POR_GALON)} más por galón`,
          valor: mas(l.reforma), sub: "al año", fuentes: ["gasolina"] });
      case "cerveza":
        return renglon({ id: "cerveza", nombre: "Cerveza", detalle: `${l.cantidad} a la semana: unos $${miles(C.POR_CERVEZA)} más cada una`,
          valor: `+${unos(l.reforma)}`, sub: "al año", fuentes: ["cerveza"] });
      case "trago":
        return renglon({ id: "trago", nombre: "IVA del trago", detalle: `${pesos(l.gasto)} al mes en trago: del 5 % al 19 %`,
          valor: `+${unos(l.reforma)}`, sub: "al año", fuentes: ["trago"] });
      case "cigarrillo":
        return renglon({ id: "cigarrillo", nombre: "Impuesto del cigarrillo",
          detalle: `${l.cantidad} ${l.cantidad === 1 ? "cajetilla" : "cajetillas"} a la semana: de $${miles(C.CAJETILLA.hoy)} a $${miles(C.CAJETILLA.reforma)} por cajetilla`,
          valor: `+${unos(l.reforma)}`, sub: "al año", fuentes: ["cigarrillo"] });
      case "airbnb":
        return renglon({ id: "airbnb", nombre: "Airbnb y parecidos", detalle: `${pesos(l.gasto)} al año: 16 % nuevo, desde 2027`,
          valor: mas(l.reforma), sub: "al año", fuentes: ["airbnb"] });
      case "carro":
        return renglon({ id: "carro", nombre: "Impuesto del carro nuevo", detalle: `de ${pesos(l.precio)}: del 8 % al 10 %, desde 2027`,
          valor: `+${unos(l.reforma)}`, sub: "una vez", fuentes: ["carro"] });
      case "luz":
        return renglon({ id: "luz", pendiente: true, nombre: "Recibo de la luz",
          detalle: `${miles(l.kwh)} kWh al mes: unos $${miles(C.LUZ_POR_KWH)} más por kWh, desde julio de 2027, antes de subsidios`,
          valor: mas(l.anualPorConfirmar), sub: "al año, por confirmar", fuentes: ["luz"] });
      case "simple": {
        const v = voz(), g = C.SIMPLE[l.actividad], ventas = `${g.corto}, ${millones(l.ventas)} al mes`;
        const nombre = `Impuesto de ${v.tu} negocio`;
        if (l.tasaHoy === null || l.tasaRef === null) return renglon({ id: "simple", igual: true, nombre,
          detalle: l.tasaRef === null ? `${ventas}: con esas ventas no puede estar en el régimen simple, ni hoy ni con la reforma`
            : `${ventas}: hoy no puede estar en el régimen simple (hasta $5.237 millones al año); con la reforma podría, con ${dec(100 * l.tasaRef)} %`,
          valor: "$0", sub: "no se compara", fuentes: ["simple"] });
        const d = l.anualAprobado, sube = d > 0.5, pct = 100 * (l.tasaRef / l.tasaHoy - 1);
        return renglon({ id: "simple", igual: !sube, nombre,
          detalle: sube ? `${ventas}: del ${dec(100 * l.tasaHoy)} % al ${dec(100 * l.tasaRef)} % de lo que ${v.vendes}`
            : `${ventas}: con esas ventas sigue en ${dec(100 * l.tasaHoy)} %`,
          ...(sube ? { valor: mas(d), sub: `${mas(d / 12)} al mes` } : cero),
          extra: sube ? `<b>Sube ${dec(pct, 0)} %${pct >= 99.5 ? ": más del doble" : pct >= 80 ? ": casi el doble" : ""}.</b> De cada $100 que ${v.vendes}, hoy ${v.pagas} ${porCien(l.tasaHoy)}; con la reforma ${v.pagarias} ${porCien(l.tasaRef)}. Se cobra sobre lo que se vende, no sobre la ganancia.` : "",
          actividad: l.actividad, fuentes: ["simple"] });
      }
      case "veterinario":
        return renglon({ id: "veterinario", baja: true, nombre: "IVA del veterinario", detalle: `${pesos(l.gasto)} al año: hoy 19 % → sin IVA`,
          valor: `−${unos(-l.anualAprobado)}`, sub: "al año", fuentes: ["veterinario"] });
      case "bici": {
        if (l.cambia) return renglon({ id: "bici", baja: true, nombre: "IVA de la bici", detalle: `de ${pesos(l.precio)}: hoy 5 % → sin IVA`,
          valor: `−${unos(-l.anualAprobado)}`, sub: "una vez", fuentes: ["bici"] });
        return renglon({ id: "bici", igual: true, nombre: "IVA de la bici",
          detalle: l.precio <= C.TOPE_BICI.hoy ? `de ${pesos(l.precio)}: hoy ya no paga IVA` : `de ${pesos(l.precio)}: cuesta más de $26,2 millones y sigue pagando IVA`,
          ...cero, fuentes: ["bici"] });
      }
    }
    return "";
  }

  function renglonInformal(e) {
    return renglon({ id: "i-trabajador", igual: true, nombre: e.tipo === "informal" ? "Salud y renta" : "Salud, renta y subsidio",
      detalle: `${e.tipo === "informal" ? "sin contrato ni planilla" : "sin sueldo fijo"}, no ${voz().te} cambian`,
      valor: "$0", sub: "no cambia", fuentes: ["informal"] });
  }

  // ---------- el resultado: la cifra grande, los días de trabajo y en qué se va ----------
  // Los días de trabajo, en cuadros: uno por día de sueldo (relato.js, diasDeTrabajo).
  function diasHTML(a, e) {
    const d = R.diasDeTrabajo(a, e.sueldo), v = voz();
    const total = d.dias > 30 ? Math.min(60, Math.ceil(d.dias)) : 30;
    const cuadros = Array.from({ length: total }, (_, i) => {
      const lleno = Math.max(0, Math.min(1, d.dias - i));
      if (lleno >= 0.99) return `<span class="h-3.5 rounded-sm bg-light-secondary"></span>`;
      if (lleno > 0.02) return `<span class="h-3.5 rounded-sm bg-light-surface-container-high overflow-hidden"><span class="block h-full bg-light-secondary" style="width:${Math.round(lleno * 100)}%"></span></span>`;
      return `<span class="h-3.5 rounded-sm bg-light-surface-container-high"></span>`;
    }).join("");
    return `<div class="caja-baja">
      <div class="flex justify-between items-baseline gap-2 flex-wrap"><span class="etiqueta">En días de trabajo</span><strong class="font-mono text-mono-sm text-light-secondary tabular-nums">${d.texto}${d.propio ? "" : " de salario mínimo"}</strong></div>
      <div class="grid gap-1" style="grid-template-columns:repeat(15,minmax(0,1fr))" aria-hidden="true">${cuadros}</div>
      <p class="ayuda">Cada cuadro es un día de ${d.propio ? v.sueldo : "salario mínimo"}${d.dias > 60 ? "; no caben todos" : ""}.</p></div>`;
  }

  // En qué se va: una barra partida, del renglón más grande al más chico. Al tocar una parte se marca su renglón.
  const TONOS = ["#AC3400", "#D9622B", "#F09A6B", "#7A2500", "#F5C2A5", "#5D1800", "#E07B47"];
  function repartoHTML(r) {
    const act = r.lineas.filter(l => l.anualAprobado > 0.5).sort((x, y) => y.anualAprobado - x.anualAprobado);
    if (act.length < 2) return "";
    const tot = act.reduce((t, l) => t + l.anualAprobado, 0);
    const partes = act.map((l, i) => `<button type="button" class="h-full rounded-sm" style="width:${Math.max(4, 100 * l.anualAprobado / tot).toFixed(1)}%;background:${TONOS[i % TONOS.length]}" data-resaltar="${l.id}" aria-label="${mayus(R.NOMBRE_CORTO[l.id] || l.id)}: ${pesos(l.anualAprobado)} al año"></button>`).join("");
    const leyenda = act.map((l, i) => `<span class="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant"><span class="w-2.5 h-2.5 rounded-sm" style="background:${TONOS[i % TONOS.length]}"></span>${mayus(R.NOMBRE_CORTO[l.id] || l.id)}: ${dec(100 * l.anualAprobado / tot, 0)} %</span>`).join("");
    return `<div class="flex flex-col gap-2">
      <div class="flex justify-between gap-2 font-label text-label-sm text-light-on-surface-variant"><span>En qué se va</span><span>Toca una parte para verla en la factura</span></div>
      <div class="h-5 w-full bg-light-surface-container rounded-sm p-0.5 flex gap-0.5 overflow-hidden">${partes}</div>
      <div class="flex flex-wrap gap-x-3 gap-y-1">${leyenda}</div></div>`;
  }

  function avisoHTML() {
    if (ejemplo === null) return "";
    const p = PERSONAS[ejemplo];
    return `<div class="bg-pending-container border border-pending/40 rounded-md p-3.5 flex items-center justify-between gap-3 flex-wrap">
      <p class="font-body text-body-md text-on-pending-container">Ejemplo: <strong>${p.nombre.toLowerCase()}</strong>, ${p.que}.</p>
      <button type="button" id="limpiar" class="min-h-[40px] px-3.5 py-1.5 rounded-full bg-light-surface-container-lowest border border-pending text-on-pending-container font-label text-label-sm hover:bg-light-surface">Usar mis datos</button></div>`;
  }

  function titularHTML(r, e) {
    if (!r.lineas.length) return `<div class="flex flex-col gap-1"><span class="font-label text-label-lg text-light-on-surface-variant">Tu cuenta</span>
      <div class="font-display text-display-lg-mobile sm:text-display-md text-light-on-surface-variant">Todavía vacía</div></div>
      <p class="ayuda">Elige un ejemplo o pon ${e.tipo === "empleado" || e.tipo === "independiente" ? "tu sueldo y " : e.tipo === "negocio" ? "lo que vende tu negocio y " : ""}lo que tienes o compras.</p>`;
    const a = r.ano.aprobado, p = r.ano.porConfirmar, v = voz(), cobra = a > 0.5, ahorra = a < -0.5;
    const chips = [];
    if (cobra && (e.tipo === "empleado" || e.tipo === "independiente") && r.renta && Math.abs(r.mes.aprobado) > 0.5)
      chips.push(`<span class="px-3 py-1.5 rounded bg-light-surface-container-low font-mono text-mono-sm text-light-on-surface tabular-nums">De eso, <strong>${pesos(r.mes.aprobado)}</strong> cada mes</span>`);
    else if (cobra) chips.push(`<span class="px-3 py-1.5 rounded bg-light-surface-container-low font-mono text-mono-sm text-light-on-surface tabular-nums">Son unos <strong>${pesos(a / 12)}</strong> al mes</span>`);
    if (p > 0.5) chips.push(`<span class="px-3 py-1.5 rounded bg-pending-container text-on-pending-container font-mono text-mono-sm tabular-nums">Si se aprueba lo pendiente: ${pesos(a + p)} al año</span>`);
    return `<div class="flex flex-col gap-1">
        <span class="font-label text-label-lg text-light-on-surface-variant">${ejemplo === null ? `La reforma te ${ahorra ? "ahorraría" : "costaría"}` : `En el ejemplo, la reforma le ${ahorra ? "ahorraría" : "costaría"}`}</span>
        <div class="flex items-baseline flex-wrap gap-x-2"><span class="font-display text-[42px] leading-[46px] tracking-[-0.03em] font-extrabold sm:text-display-lg tabular-nums ${cobra ? "text-light-secondary" : ahorra ? "text-approved" : "text-light-on-surface-variant"}">${cobra ? pesos(a) : ahorra ? pesos(-a) : "$0"}</span><span class="font-title text-title-lg text-light-on-surface-variant">al año</span></div>
      </div>
      ${chips.length ? `<div class="flex flex-wrap gap-2">${chips.join("")}</div>` : ""}
      ${cobra ? "" : ahorra ? `<p class="ayuda">${r.ano.cobra > 0.5 ? `En esta cuenta, lo que la reforma ${v.te} baja pesa más que lo que ${v.te} sube.` : `En esta cuenta, la reforma solo ${v.te} baja impuestos.`}</p>` : p > 0.5 ? `<p class="ayuda">Con lo ya aprobado, la reforma no ${v.te} cobra más. Lo pendiente depende de lo que voten las plenarias.</p>` : `<p class="ayuda">En esta cuenta, la reforma no ${v.te} cobra más.</p>`}
      ${cobra ? diasHTML(a, e) : ""}${cobra ? repartoHTML(r) : ""}`;
  }

  function totalesHTML(r) {
    if (!r.lineas.length) return "";
    const a = r.ano.aprobado, p = r.ano.porConfirmar, v = voz();
    const suma = arr => arr.reduce((t, l) => t + (l.anualAprobado || 0), 0);
    const recibir = suma(r.lineas.filter(l => RECIBIR.has(l.id))), menos = r.ano.rebaja;
    const pagar = suma(r.lineas.filter(l => !RECIBIR.has(l.id) && l.anualAprobado > 0));
    const fila = (t, b, clase = "") => `<div class="flex justify-between items-baseline gap-2 ${clase}"><span>${t}</span><b class="font-mono tabular-nums">${b}</b></div>`;
    let html = `<div class="px-gutter-md py-3 bg-light-surface-container-low border-t border-light-outline-variant flex flex-col gap-1.5">`;
    if ([recibir, pagar, menos].filter(x => x > 0.5).length > 1) {
      if (pagar > 0.5) html += fila(`${mayus(v.pagarias)} de más`, mas(pagar), "font-body text-body-md text-light-on-surface-variant");
      if (recibir > 0.5) html += fila(`${mayus(v.dejarias)} de recibir`, mas(recibir), "font-body text-body-md text-light-on-surface-variant");
      if (menos > 0.5) html += fila(`${mayus(v.pagarias)} de menos`, mas(-menos), "font-body text-body-md text-approved");
    }
    html += `<div class="flex justify-between items-baseline gap-2"><span class="font-title text-title-md text-light-on-surface">TOTAL AL AÑO</span><strong class="font-mono text-mono-lg tabular-nums ${a < -0.5 ? "text-approved" : "text-light-secondary"}">${Math.abs(a) > 0.5 ? mas(a) : "$0"}</strong></div>`;
    if (p > 0.5) html += fila("Por confirmar, al año", mas(p), "font-body text-body-md text-on-pending-container");
    return html + "</div>";
  }

  function declararHTML(d, e) {
    if (!d) return "";
    const v = voz();
    const resp = d.hoy && d.reforma ? "Sí, hoy y con la reforma." : !d.hoy && !d.reforma ? "No, ni hoy ni con la reforma."
      : d.reforma ? "Hoy no; con la reforma, sí." : "Hoy sí; con la reforma, no.";
    const ingresos = e.tipo === "empleado" ? `Con sueldo, prima${e.apps > 0 ? ", cesantías y lo de las apps" : " y cesantías"} ${v.recibes} ${millones(d.ingresosTope)} al año.` : `En el año ${v.pagan} ${millones(d.ingresosTope)}.`;
    const cambia = d.reforma && !d.hoy;
    const tarjeta = (titulo, si, regla, resaltar) => `<div class="p-3 rounded border ${resaltar ? "bg-pending-container border-pending" : "bg-light-surface-container-low border-light-outline-variant"}">
        <span class="font-mono text-mono-sm text-light-on-surface-variant block">${titulo}</span>
        <strong class="font-title text-title-md text-light-on-surface block mt-0.5">${si}</strong>
        <p class="ayuda mt-1">${regla}</p></div>`;
    return `<section class="caja gap-3" aria-labelledby="t-declarar">
      <h3 id="t-declarar" class="font-title text-title-md text-light-on-surface">¿${v.tendrias} que declarar renta? ${resp}</h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${tarjeta("HOY", d.hoy ? "Declara" : "No declara", `Declara quien pasa de ${millones(d.topeHoy)} al año.`, false)}
        ${tarjeta("CON LA REFORMA", d.reforma ? (d.hoy ? "Declara" : "Pasa a declarar") : "No declara", `Declara quien pasa de ${millones(d.topeRef)}${d.porRenta && !d.hoy ? " o tiene más de $37,7 millones de renta después de descuentos" : ""}.`, cambia)}
      </div>
      <p class="ayuda">${ingresos} Declarar es llenar el formulario de la DIAN una vez al año; lo que se paga ya está en la factura.</p>
      ${cambia ? origen("tope") : ""}</section>`;
  }

  // ---------- los más ricos, a escala ----------
  const [PISO, TECHO] = C.RICOS.promedioPatrimonio;
  const CON_PATRIMONIO = `los ${miles(C.RICOS.contribuyentesPatrimonio)} que tienen más de $3.771 millones en bienes`;

  // La frase de arriba da el dato; el dibujo de abajo hace la comparación (así no se repite).
  function fraseRicos() {
    return `A ${CON_PATRIMONIO}, la reforma les perdonaría el impuesto al patrimonio: más de $27 millones al año a cada uno, en promedio.`;
  }

  // Uno de los más ricos (la gema) = N personas como tú (vuelta 12, pedido del equipo del 15-dic). Es una equivalencia de plata:
  // lo que la reforma le perdona a uno en patrimonio (la cifra baja del promedio, $27 millones) contado en lo que te cobra de más.
  function cuadrosHTML(r) {
    const a = r.ano.aprobado, conCuenta = a > 0.5 && PISO / a >= 2;
    const n = conCuenta ? Math.floor(PISO / a) : Math.floor(PISO / C.SM), TOPE = 200, ver = Math.min(n, TOPE);
    const como = ejemplo === null ? "tú" : "la del ejemplo";
    const figura = conCuenta ? ic("person", "lleno text-light-secondary text-[22px] sm:text-[28px]") : ic("payments", "text-light-secondary text-[22px] sm:text-[28px]");
    const uno = `<div class="flex sm:flex-col items-center gap-3 sm:gap-1 sm:w-40 shrink-0 sm:text-center">
        <span class="w-16 h-16 rounded-lg bg-light-tertiary-container ring-2 ring-light-tertiary flex items-center justify-center shrink-0"><img src="emoji/gem_stone.webp" alt="" width="44" height="44" class="w-11 h-11" decoding="async"></span>
        <span class="flex flex-col"><b class="font-display text-headline-lg-mobile text-light-tertiary leading-none">1</b><span class="font-label text-label-lg text-light-on-surface">de los ${miles(C.RICOS.contribuyentesPatrimonio)} más ricos</span>
        <span class="font-mono text-mono-sm text-light-tertiary">la reforma le perdonaría $27 millones al año</span></span></div>`;
    const igual = `<b class="font-display text-headline-lg-mobile text-light-on-surface self-center sm:mt-4 sm:self-start" aria-hidden="true">=</b>`;
    const ellos = `<div class="flex-1 min-w-0 flex flex-col gap-2">
        <div class="flex items-baseline gap-2 flex-wrap"><b class="font-display text-headline-lg-mobile text-light-secondary leading-none">${miles(n)}</b><span class="font-label text-label-lg text-light-on-surface">${conCuenta ? `personas como ${como}` : "salarios mínimos de un mes"}</span></div>
        <div class="flex flex-wrap" role="img" aria-label="${miles(n)} ${conCuenta ? "figuras de personas" : "billetes"}">${figura.repeat(ver)}</div>${n > TOPE ? `<p class="ayuda">Y ${miles(n - TOPE)} más.</p>` : ""}
        <span class="font-mono text-mono-sm text-light-secondary">${conCuenta ? `la reforma le cobraría a cada una ${pesos(a)} más al año` : "cada uno, $" + miles(C.SM)}</span></div>`;
    return `<div class="flex flex-col sm:flex-row gap-3 sm:gap-4">${uno}${igual}${ellos}</div>
      <p class="ayuda">${conCuenta ? "" : "Pon tus datos para verlo en personas como tú. "}Contamos la cifra baja del promedio del impuesto al patrimonio, $27 millones. Es una comparación de plata: no decimos que una pague la otra.</p>`;
  }

  // ---------- simulador de una gran fortuna (calculo.js, ricos) ----------
  // Los deslizadores van de 0 a 1000 en escala logarítmica: así caben $3.000 y $200.000 millones en la misma barra.
  const PAT = { min: 3000e6, max: 200000e6 }, DIV = { min: 10e6, max: 10000e6 };
  const redondo = x => { if (x <= 0) return 0; const p = Math.pow(10, Math.floor(Math.log10(x)) - 1); return Math.round(x / p) * p; };
  const desdeRango = (t, R0) => redondo(R0.min * Math.pow(R0.max / R0.min, t / 1000));
  const haciaRango = (x, R0) => Math.round(1000 * Math.log(x / R0.min) / Math.log(R0.max / R0.min));
  let simPat = 20000e6, simDiv = 2000e6;

  function pintarSimulador() {
    const s = C.ricos(simPat, simDiv), a = ultima ? ultima.r.ano.aprobado : 0, v = voz();
    $("#pat-valor").textContent = `$${miles(simPat / 1e6)} millones`;
    $("#div-valor").textContent = simDiv > 0 ? `$${miles(simDiv / 1e6)} millones` : "$0";
    $("#pat-rango").value = String(Math.max(0, Math.min(1000, haciaRango(simPat, PAT))));
    $("#div-rango").value = simDiv > 0 ? String(Math.max(1, Math.min(1000, haciaRango(simDiv, DIV)))) : "0";
    [$("#pat-rango"), $("#div-rango")].forEach(pintarRango);
    $$("#presets button").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.pat * 1e6 === simPat && +b.dataset.div * 1e6 === simDiv)));
    const perdona = s.menos > 0.5, cobra = s.menos < -0.5;
    $("#sim-que").textContent = cobra ? "Lo que la reforma le cobra de más al año" : "Lo que la reforma le perdona al año";
    $("#sim-total").textContent = perdona || cobra ? millonesD(s.menos) : "$0";
    $("#sim-total").classList.toggle("text-light-secondary", cobra); $("#sim-total").classList.toggle("text-light-tertiary", !cobra);
    const chip = (t, clase) => `<span class="px-2.5 py-1 rounded bg-light-surface-container-lowest font-mono text-mono-sm tabular-nums ${clase}">${t}</span>`;
    const chips = [];
    chips.push(chip(s.menosPatrimonio > 0.5 ? `Patrimonio: le perdona ${millonesD(s.menosPatrimonio)}` : "Patrimonio: hoy no paga", "text-light-tertiary"));
    if (simDiv > 0) chips.push(chip(s.menosDividendos > 0.5 ? `Dividendos: le perdona ${millonesD(s.menosDividendos)}`
      : s.menosDividendos < -0.5 ? `Dividendos: le cobra ${millonesD(s.menosDividendos)} más` : "Dividendos: igual", s.menosDividendos < -0.5 ? "text-light-secondary" : "text-light-tertiary"));
    if (perdona) chips.push(chip(s.menos >= 12 * C.SM ? `Unos ${dec(s.menos / (12 * C.SM), 0)} salarios mínimos de un año` : `Unos ${dec(s.menos / C.SM, 0)} salarios mínimos de un mes`, "text-light-on-surface"));
    $("#sim-desglose").innerHTML = chips.join("");
    const n = a > 0.5 && perdona ? Math.floor(s.menos / a) : 0;
    const anosSM = perdona ? s.menos / (12 * C.SM) : 0;
    // En vidas de trabajo (pedido del equipo, 17-dic: ponerlo en algo común): 40 años de salario mínimo, 12 pagos de $1.750.905.
    const vidas = anosSM / 40;
    const enMinimos = vidas >= 1 ? ` Alguien con el salario mínimo tendría que trabajar <b>${vidas >= 2 ? `${miles(Math.floor(vidas))} vidas enteras` : "una vida entera"}</b> (40 años cada una) para ganarse lo que le perdonan en un solo año.` : "";
    $("#sim-veces").innerHTML = nb(n >= 2 ? `Es <b>${miles(n)} veces</b> lo que ${v.aTi}.${enMinimos}` : perdona && enMinimos ? enMinimos.trim() :
      cobra ? "A quien recibe dividendos medianos la reforma le cobra algo más que hoy; a los que más reciben, mucho menos."
      : simPat <= C.RICOS.umbralPatrimonio && simDiv === 0 ? "Con menos de $3.771 millones no se paga impuesto al patrimonio, ni hoy ni con la reforma." : "");
  }

  // ---------- negocios del régimen simple: cuánto les sube a los de su actividad (vuelta 16, pedido del equipo del 16-dic) ----------
  // La tabla del art. 908 para la actividad del negocio, de cada $100 vendidos, con su rango marcado. Sin adjetivos de más:
  // "casi el doble" solo donde sube 80 % o más, y "más del doble" desde 100 %.
  const RANGOS_SIMPLE = [[0, 6000], [6000, 15000], [15000, 30000], [30000, 100000], [100000, 130000]];
  function notaSimpleHTML(l) {
    const g = C.SIMPLE[l.actividad], u = l.ventasAno / C.UVT, v = voz();
    const M = x => "$" + miles(Math.round(x * C.UVT / 1e6));
    const filas = RANGOS_SIMPLE.map(([a, b], i) => {
      const hoy = g.hoy[i] ? g.hoy[i][1] : null, ref = g.reforma[i][1], pct = hoy ? 100 * (ref / hoy - 1) : null;
      return { a, b, hoy, ref, pct, aqui: u >= a && u < b, rango: a === 0 ? `Hasta ${M(b)} M` : `${M(a)} a ${M(b)} M`,
               cambio: hoy === null ? "nuevo" : pct < 0.5 ? "igual" : `+${dec(pct, 0)} %` };
    });
    const primera = filas[0], grandes = filas.filter(f => f.pct !== null && f.pct >= 80);
    const mayor = filas.filter(f => f.pct !== null).sort((x, y) => y.pct - x.pct)[0];
    let resumen = primera.pct >= 0.5 ? `A los que venden hasta ${M(primera.b)} millones al año les sube ${dec(primera.pct, 0)} %.` : `A los que venden hasta ${M(primera.b)} millones al año no les cambia.`;
    if (grandes.length) resumen += ` A los que venden entre ${M(grandes[0].a)} y ${M(grandes[grandes.length - 1].b)} millones, ${grandes.every(f => f.pct >= 99.5) ? "más del doble" : "casi el doble o más"}.`;
    else if (mayor.pct >= 0.5 && mayor !== primera) resumen += ` La subida más grande, ${dec(mayor.pct, 0)} %, es para los que venden de ${mayor.rango.replace(" M", " millones")} al año.`;
    else if (mayor.pct < 0.5) resumen = "En los rangos de hoy la tarifa no cambia: la reforma solo agrega uno nuevo para negocios más grandes.";
    const celda = t => t === null ? "—" : "$" + (100 * t).toFixed(2).replace(".", ",");   // con dos decimales, para que se alineen
    const fila = f => `<tr class="${f.aqui ? "bg-light-secondary-container text-light-on-secondary-container font-bold" : "border-t border-light-outline-variant"}">
        <td class="py-1.5 pl-2 pr-1">${f.rango}${f.aqui ? ` <span class="ml-1 px-1.5 rounded-sm bg-light-secondary text-light-on-secondary font-label text-label-sm">${ejemplo === null ? "tú" : "ejemplo"}</span>` : ""}</td>
        <td class="py-1.5 px-1 text-right">${celda(f.hoy)}</td><td class="py-1.5 px-1 text-right">${celda(f.ref)}</td>
        <td class="py-1.5 pl-1 pr-2 text-right ${f.pct !== null && f.pct >= 80 ? "text-light-secondary font-bold" : ""}">${f.cambio}</td></tr>`;
    return `<div class="caja-baja">
      <p class="font-body text-body-md text-light-on-surface flex gap-2">${ic("storefront", "text-light-primary mt-0.5")}<span><b>¿Cuánto les sube a los negocios como ${ejemplo === null ? "el tuyo" : "este"}?</b> ${g.nombre}: lo que pagan de cada $100 que venden en el año, con el ICA incluido.</span></p>
      <div class="overflow-x-auto"><table class="w-full font-mono text-mono-sm tabular-nums text-light-on-surface">
        <thead><tr class="font-label text-label-sm text-light-on-surface-variant"><th class="pb-1 pl-2 pr-1 text-left font-semibold">Si venden al año</th><th class="pb-1 px-1 text-right font-semibold">Hoy</th><th class="pb-1 px-1 text-right font-semibold">Reforma</th><th class="pb-1 pl-1 pr-2 text-right font-semibold">Cambio</th></tr></thead>
        <tbody>${filas.map(fila).join("")}</tbody></table></div>
      <p class="font-body text-body-md text-light-on-surface">${resumen}</p>
      <p class="ayuda">El último rango es nuevo: hoy, quien vende más de $5.237 millones al año no puede estar en el régimen simple. ${v.te === "te" ? "Tu" : "Su"} tarifa sale de todo lo vendido en el año, no de la ganancia.</p>
      <p class="ayuda">El régimen simple es voluntario: en 2024 seguían en él unos 132.000 negocios de todo el país y de todas las actividades (El Tiempo, 7-oct-2024). La subida no les llega a los negocios que no se inscribieron; les llega a los que se formalizaron, y hace más caro formalizarse para los más pequeños.</p></div>`;
  }

  // Primero lo que sube con lo aprobado, luego lo que está por confirmar y al final lo que no cambia.
  const orden = l => (l.anualAprobado > 0.5 ? 0 : l.anualPorConfirmar > 0.5 ? 1 : 2);
  // Lo que no es un cobro sino una plata que se deja de recibir va en su propio grupo de la factura.
  const RECIBIR = new Set(["cuota"]);

  // ---------- pintar todo ----------
  let ultima = null, resaltado = null;
  function pintar() {
    const e = entrada();
    const r = C.calcular(e);
    ultima = { e, r };
    $("#personas-n").textContent = personas;
    $("#ayuda-sueldo").textContent = e.sueldo > 0
      ? `Son ${dec(e.sueldo / C.SM)} salarios mínimos de 2026 ($1.750.905).` : "El salario mínimo de 2026 es $1.750.905.";
    $("#sueldo-sm").textContent = `${dec(e.sueldo / C.SM)} MÍNIMOS`;
    $("#sueldo-sm").classList.toggle("oculto", !(e.sueldo > 0));
    $$("#rapidos button").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.v === e.sueldo)));
    $$("#rapidos-ventas button").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.v === e.ventas)));
    $("#ventas-ano").textContent = `$${miles(Math.round(12 * e.ventas / 1e6))} M AL AÑO`;
    $("#ventas-ano").classList.toggle("oculto", !(e.ventas > 0));
    $("#campo-cuota").classList.toggle("oculto", personas === 0 || tipo !== "empleado");
    $("#campo-pareja").classList.toggle("oculto", personas === 0 || tipo !== "empleado");
    // Personas a cargo (17-dic): se preguntan a todos; solo cambian la cuenta de quien tiene contrato laboral.
    const notaFamilia = personas === 0 ? ""
      : tipo === "empleado" ? "Si pagas renta, la reforma te quita el descuento de $3,8 millones al año por cada una (hasta 4). El de hasta 10 % del sueldo sigue."
      : "Sin contrato laboral, las personas a cargo no cambian esta cuenta: la ley solo deja restarlas de la renta a quien tiene contrato (Estatuto Tributario, arts. 336 y 387), y el subsidio de la caja es para los trabajadores con contrato.";
    $("#familia-nota").textContent = notaFamilia;
    $("#familia-nota").classList.toggle("oculto", !notaFamilia);
    sincronizarRangos();
    $("#ejemplo-aviso").innerHTML = avisoHTML();
    $("#ejemplo-aviso").classList.toggle("oculto", ejemplo === null);
    $("#titular-cuenta").innerHTML = nb(titularHTML(r, e));
    $("#cuenta .ticket").classList.toggle("oculto", !r.lineas.length);   // sin renglones, la factura vacía solo estorba
    const lineas = r.lineas.slice().sort((x, y) => orden(x) - orden(y)), v = voz();
    const baja = lineas.filter(l => l.anualAprobado < -0.5), recibir = lineas.filter(l => RECIBIR.has(l.id));
    const pagar = lineas.filter(l => !RECIBIR.has(l.id) && !(l.anualAprobado < -0.5));
    const grupo = t => `<li class="grupo">${t}</li>`, varios = recibir.length || baja.length;
    const renglones = (varios && pagar.length ? grupo(`Lo que ${v.pagarias} de más`) : "")
      + (e.tipo === "informal" || e.tipo === "ninguno" ? renglonInformal(e) : "") + pagar.map(l => renglonHTML(l, e, r.declarar)).join("")
      + (recibir.length ? grupo(`Lo que ${v.dejarias} de recibir`) + recibir.map(l => renglonHTML(l, e, r.declarar)).join("") : "")
      + (baja.length ? grupo(`Lo que ${v.pagarias} de menos`) + baja.map(l => renglonHTML(l, e, r.declarar)).join("") : "");
    // La misma nota del trámite (portátil y celular) va una sola vez, en el primer renglón que la lleva.
    const vistas = new Set();
    const sinRepetir = (renglones || "").replace(/<p class="tramite">[\s\S]*?<\/p>/g, m => vistas.has(m) ? "" : (vistas.add(m), m));
    $("#renglones").innerHTML = nb(sinRepetir) || "";
    if (resaltado && $("#mov-" + resaltado)) $("#mov-" + resaltado).classList.add("resaltado"); else resaltado = null;
    $("#totales").innerHTML = nb(totalesHTML(r));
    $("#declarar").innerHTML = nb(declararHTML(r.declarar, e));
    const negocio = r.lineas.find(l => l.id === "simple" && l.tasaHoy !== null && l.tasaRef !== null);
    $("#nota-simple").innerHTML = negocio ? nb(notaSimpleHTML(negocio)) : "";
    $("#nota-iva").innerHTML = r.lineas.some(l => ["portatil", "celular", "boletas", "compras", "gasolina", "trago"].includes(l.id) && l.anualAprobado > 0.5)
      ? nb(`<div class="caja-baja"><p class="font-body text-body-md text-light-on-surface flex gap-2">${ic("info", "text-light-primary mt-0.5")}<span><b>¿Y la devolución del IVA?</b> La de hoy sigue. La reforma agrega un piloto, IVA Cero, para una muestra de personas en pobreza o vulnerabilidad: puede tardar 18 meses en arrancar.</span></p>${origen("iva_cero")}</div>`) : "";
    // El presidente prometió quitar el SOAT y el ACPM (9-dic), pero siguen en el texto que se va a votar (pedido del equipo, 15-dic).
    // Vuelta 14: la ponencia para segundo debate (14-dic) los deja igual, arts. 20 y 22 (cotejo del hilo del debate).
    // Vuelta 16 (16-dic): las dos plenarias quitaron el SOAT; el Senado quitó el ACPM y falta la Cámara.
    const conSoat = r.lineas.some(l => l.id === "soat" && l.habria > 0), conAcpm = r.lineas.some(l => l.id === "acpm");
    const partes = [];
    if (conSoat) partes.push("<b>Lo del SOAT de las motos ya se cayó:</b> las plenarias del Senado y la Cámara lo quitaron el 16 de diciembre, así que esta cuenta ya no lo suma.");
    if (conAcpm) partes.push("<b>Lo del ACPM (diésel) lo quitó el Senado</b> el 16 de diciembre. Falta la Cámara; si lo deja, se decide en la conciliación. Por eso va aparte, por confirmar.");
    $("#nota-promesa").innerHTML = partes.length ? nb(`<div class="caja-baja"><p class="font-body text-body-md text-light-on-surface flex gap-2">${ic("info", "text-light-primary mt-0.5")}<span>El presidente prometió el 9-dic quitar lo del SOAT y lo del ACPM. ${partes.join(" ")}<small class="block mt-1 text-light-on-surface-variant">El Tiempo, El Espectador y Valora Analitik, 16-dic. Falta el texto oficial de lo que aprueben las plenarias.</small></span></p></div>`) : "";
    pintarPasos(r, e);
    $("#frase-ricos").textContent = nb(fraseRicos(r));
    $("#cuadros").innerHTML = nb(cuadrosHTML(r));
    pintarSimulador();
    $("#barra-total").textContent = Math.abs(r.ano.aprobado) > 0.5 ? pesos(Math.abs(r.ano.aprobado)) : "$0";
    $("#t-escala").textContent = ejemplo === null ? "Uno de ellos frente a personas como tú" : "Uno de ellos frente a personas como la del ejemplo";
    $("#factura-para").textContent = `Lo que cambia ${voz().paraTi}`;
    $("#barra-que").textContent = ejemplo === null ? `La reforma te ${r.ano.aprobado < -0.5 ? "ahorraría" : "costaría"} al año` : "En el ejemplo, al año";
    $("#tarjeta-btn-txt").textContent = !r.lineas.length ? "Compartir la calculadora" : ejemplo !== null ? "Compartir este ejemplo" : r.ano.aprobado > 0.5 ? "Compartir lo que me cobra" : "Compartir mi cuenta";
    $("#whatsapp").href = "https://wa.me/?text=" + encodeURIComponent(r.lineas.length ? textoWhatsApp() : TEXTO + " " + enlace());
    barra();
  }

  // ---------- explícamelo en 4 pasos (relato.js): una banda a la vista, debajo de la cuenta (vuelta 11) ----------
  // En el celular es un carrusel que se desliza de lado; en pantalla grande, las cuatro tarjetas en fila.
  const MODO = { concreto: "En días de trabajo", pictorico: "En cuadritos", abstracto: "En cifras", accion: "Qué se puede hacer" };
  const EMOJI_PASO = { concreto: "spiral_calendar", pictorico: "coin", abstracto: "balance_scale", accion: "ballot_box_with_ballot" };
  function miniPaso(s) {
    if (s.modo === "concreto" && s.dias > 0) {
      const total = s.dias > 30 ? Math.min(60, Math.ceil(s.dias)) : 30;
      const cuadros = Array.from({ length: total }, (_, i) => {
        const lleno = Math.max(0, Math.min(1, s.dias - i));
        return lleno >= 0.99 ? `<span class="h-2.5 rounded-sm bg-light-secondary"></span>`
          : lleno > 0.02 ? `<span class="h-2.5 rounded-sm bg-light-surface-container-high overflow-hidden"><span class="block h-full bg-light-secondary" style="width:${Math.round(lleno * 100)}%"></span></span>`
          : `<span class="h-2.5 rounded-sm bg-light-surface-container-high"></span>`;
      }).join("");
      return `<div class="mt-auto flex flex-col gap-1"><div class="grid gap-1" style="grid-template-columns:repeat(10,minmax(0,1fr))" aria-hidden="true">${cuadros}</div><small class="font-label text-label-sm text-light-on-surface-variant">Un mes de trabajo: cada cuadro, un día</small></div>`;
    }
    // Paso 2: uno de los más ricos (morado) = N personas como tú (terracota). Hasta 60 figuras; el resto, en número.
    if (s.modo === "pictorico" && s.veces > 0) {
      const tope = 60, ver = Math.min(s.veces, tope);
      return `<div class="mt-auto flex flex-col gap-1.5"><div class="flex items-start gap-2" aria-hidden="true">
        <span class="w-10 h-10 rounded bg-light-tertiary-container ring-1 ring-light-tertiary flex items-center justify-center shrink-0"><img src="emoji/gem_stone.webp" alt="" width="28" height="28" class="w-7 h-7" decoding="async"></span>
        <b class="font-display text-title-lg text-light-on-surface leading-10">=</b>
        <span class="flex flex-wrap content-start">${ic("person", "lleno text-light-secondary text-[17px]").repeat(ver)}${s.veces > tope ? `<b class="font-mono text-mono-sm text-light-secondary self-center ml-1">+${miles(s.veces - tope)}</b>` : ""}</span></div>
        <small class="font-label text-label-sm text-light-on-surface-variant">Cada figura: una persona como ${s.como}, con ${s.porPersona} más al año</small></div>`;
    }
    if (s.modo === "abstracto" && s.barras) {
      const max = Math.max(...s.barras.map(b => b.valor));
      return `<div class="mt-auto flex flex-col gap-2">${s.barras.map(b => `<div class="flex flex-col gap-1"><div class="flex justify-between gap-2 font-label text-label-sm text-light-on-surface"><span>${b.quien}</span><b class="font-mono tabular-nums shrink-0">${b.signo}${dec(b.valor)} %</b></div>
        <div class="h-2.5 bg-light-surface-container-high rounded-full overflow-hidden"><div class="h-full rounded-full ${b.claro ? "bg-light-tertiary/40" : b.rico ? "bg-light-tertiary" : "bg-light-secondary"}" style="width:${Math.max(2, 100 * b.valor / max).toFixed(1)}%"></div></div></div>`).join("")}</div>`;
    }
    if (s.modo === "accion") {
      const etapas = [["Primer debate", "ya aprobado", true], ["Plenarias", "votando desde el 16-dic", false], ["Conciliación y firma", "si se aprueba", false]];
      return `<ol class="mt-auto flex flex-col gap-1.5">${etapas.map(([t, d, hecho], i) => `<li class="flex items-center gap-2"><span class="w-5 h-5 rounded-full shrink-0 flex items-center justify-center font-mono text-[11px] ${hecho ? "bg-approved text-white" : i === 1 ? "bg-pending text-white" : "bg-light-surface-container-high text-light-on-surface-variant"}">${hecho ? "✓" : i + 1}</span><span class="font-label text-label-sm text-light-on-surface"><b>${t}</b> · <span class="whitespace-nowrap">${d}</span></span></li>`).join("")}</ol>`;
    }
    return "";
  }
  function pintarPasos(r, e) {
    const hay = r.lineas.length > 0;
    $("#pasos-banda").classList.toggle("oculto", !hay);
    $("#pasos-ir").classList.toggle("oculto", !hay);
    if (!hay) return;
    const lista = R.pasos(r, e, ejemplo === null ? { voz: "tu" } : { voz: "ejemplo", persona: PERSONAS[ejemplo] });
    $("#t-pasos").textContent = ejemplo === null ? "Tu cuenta, explicada en 4 pasos" : "El ejemplo, explicado en 4 pasos";
    $("#pasos").innerHTML = nb(lista.map((s, i) => `<li class="paso-tarjeta" data-paso="${i}" aria-label="Paso ${i + 1} de ${lista.length}: ${MODO[s.modo]}">
      <div class="flex items-start justify-between gap-2"><small class="font-mono text-mono-sm text-light-on-surface-variant">${i + 1} DE ${lista.length}<br>${MODO[s.modo].toUpperCase()}</small><img src="emoji/${EMOJI_PASO[s.modo]}.webp" alt="" width="56" height="56" class="w-14 h-14 shrink-0 -mt-1" decoding="async"></div>
      <h3 class="flex flex-col"><span class="font-display text-headline-lg-mobile text-light-secondary">${s.cifra}</span><span class="font-title text-title-md text-light-on-surface">${s.titulo}</span></h3>
      <p class="ayuda">${s.texto}</p>${miniPaso(s)}</li>`).join(""));
    $("#pasos-puntos").innerHTML = lista.map((s, i) => `<button type="button" class="p-1.5" data-ir-paso="${i}" aria-label="Ir al paso ${i + 1}"><span class="block w-2.5 h-2.5 rounded-full bg-light-outline-variant"></span></button>`).join("");
    marcarPaso();
  }
  // El punto marcado sigue a la tarjeta que se ve (solo en el celular; en pantalla grande se ven las cuatro).
  function marcarPaso() {
    const l = $("#pasos"), t = l.querySelector(".paso-tarjeta"); if (!t) return;
    const paso = l.scrollWidth - l.clientWidth < 4 ? -1 : Math.round(l.scrollLeft / (t.offsetWidth + 12));
    $$("#pasos-puntos button").forEach((b, i) => { b.firstChild.className = `block w-2.5 h-2.5 rounded-full ${i === paso ? "bg-light-primary" : "bg-light-outline-variant"}`; b.setAttribute("aria-current", String(i === paso)); });
  }
  $("#pasos").addEventListener("scroll", () => requestAnimationFrame(marcarPaso), { passive: true });
  $("#pasos-puntos").addEventListener("click", ev => {
    const b = ev.target.closest("button[data-ir-paso]"); if (!b) return;
    const t = $(`#pasos [data-paso="${b.dataset.irPaso}"]`);
    if (t) $("#pasos").scrollTo({ left: t.offsetLeft - $("#pasos").firstElementChild.offsetLeft, behavior: "smooth" });
  });

  // ---------- ¿verdadero o falso? (relato.js, PREGUNTAS) ----------
  const respuestas = [];
  function pintarPreguntas() {
    const caja = $("#preguntas-lista"); if (!caja) return;
    caja.innerHTML = nb(R.PREGUNTAS.map((p, i) => {
      const dada = respuestas[i];
      const botones = ["Verdadero", "Falso"].map((txt, k) => {
        const valor = k === 0;
        const estilo = dada === undefined ? "bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface hover:border-light-primary"
          : valor === p.es ? "bg-approved-container border-approved text-on-approved-container"
          : dada === valor ? "bg-light-secondary-container border-light-secondary text-light-on-secondary-container" : "bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface-variant";
        return `<button type="button" data-pregunta="${i}" data-valor="${valor}" class="min-h-[40px] px-4 py-1.5 rounded-full border font-label text-label-lg ${estilo}"${dada === undefined ? "" : " disabled"} aria-pressed="${dada === valor}">${txt}</button>`;
      }).join("");
      const res = dada === undefined ? "" : `<p class="font-body text-body-md p-3 rounded ${dada === p.es ? "bg-approved-container text-on-approved-container" : "bg-light-secondary-container text-light-on-secondary-container"}"><b>${dada === p.es ? "Bien" : "No"}: es ${p.es ? "verdadero" : "falso"}.</b> ${p.porque} <small class="block mt-1 opacity-80">Fuente: ${p.fuente}.</small></p>`;
      return `<li class="caja-baja"><p class="font-title text-title-md">${i + 1}. ${p.frase}</p><div class="flex gap-2">${botones}</div>${res}</li>`;
    }).join(""));
    const n = respuestas.filter(x => x !== undefined).length;
    const bien = R.PREGUNTAS.filter((p, i) => respuestas[i] === p.es).length;
    $("#preguntas-total").textContent = n === R.PREGUNTAS.length ? `Acertaste ${bien} de ${n}. Hazle las preguntas a alguien más.` : "";
  }
  $("#preguntas-lista").addEventListener("click", ev => {
    const b = ev.target.closest("button[data-pregunta]"); if (!b) return;
    respuestas[+b.dataset.pregunta] = b.dataset.valor === "true";
    pintarPreguntas();
  });
  pintarPreguntas();

  // ---------- ¿y en otros países? (relato.js, OTROS_PAISES) ----------
  (function pintarOtrosPaises() {
    const caja = $("#otros-barras"); if (!caja || !R.OTROS_PAISES) return;
    const O = R.OTROS_PAISES;
    caja.innerHTML = nb(O.personas.map(d => {
      const color = d.colombia ? "bg-light-secondary" : d.promedio ? "bg-light-primary" : "bg-light-primary/40";
      const texto = d.colombia ? "font-title text-title-md text-light-secondary" : d.promedio ? "font-label text-label-lg text-light-primary" : "font-label text-label-lg text-light-on-surface";
      return `<li class="grid grid-cols-[1fr_auto] sm:grid-cols-[minmax(7rem,13rem)_1fr_auto] items-center gap-x-3 gap-y-1"><span class="${texto}">${d.pais}</span>`
        + `<span class="h-4 bg-light-surface-container rounded-full overflow-hidden col-span-2 order-last sm:col-span-1 sm:order-none"><span class="block h-full rounded-full ${color}" style="width:${(100 * d.valor / O.escala).toFixed(1)}%"></span></span>`
        + `<b class="font-mono text-mono-sm tabular-nums ${d.colombia ? "text-light-secondary" : "text-light-on-surface"}">${dec(d.valor)} %</b></li>`;
    }).join(""));
    const tabla = $("#otros-resumen"); if (!tabla) return;
    tabla.innerHTML = nb(`<caption class="sr-only">Colombia frente al promedio de América Latina y de la OCDE, 2024</caption>
      <thead><tr><th scope="col"><span class="sr-only">Qué</span></th><th scope="col" class="text-light-secondary">Colombia</th><th scope="col">América Latina</th><th scope="col">OCDE</th></tr></thead>
      <tbody>${O.resumen.map(f => `<tr><th scope="row">${f.que}<small>${f.unidad}</small></th><td class="text-light-secondary font-bold">${dec(f.colombia)} %</td><td>${dec(f.latam)} %</td><td>${dec(f.ocde)} %</td></tr>`).join("")}</tbody>`);
  })();

  // ---------- escribir cifras ----------
  function alEscribir(ev) {
    const el = ev.target;
    if (!SIN_MILES.has(el.id)) {
      const pos = el.selectionStart ?? el.value.length;
      const antes = el.value.slice(0, pos).replace(/\D/g, "").length;
      const digitos = el.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 12);
      el.value = digitos ? miles(Number(digitos)) : "";
      let i = 0, vistos = 0;
      while (i < el.value.length && vistos < antes) { if (/\d/.test(el.value[i])) vistos++; i++; }
      try { el.setSelectionRange(i, i); } catch (err) { /* algunos teclados no lo permiten */ }
    } else el.value = el.value.replace(/\D/g, "").slice(0, 3);
    dejarEjemplo();
    pintar();
  }
  function alDeslizar(ev) {
    const r = ev.target, id = r.dataset.para;
    $("#" + id).value = SIN_MILES.has(id) ? r.value : (+r.value ? miles(+r.value) : "");
    dejarEjemplo();
    pintar();
  }

  // ---------- tarjeta para compartir (lienzo de 1080 × 1920, el de las historias; colores y letras de la página) ----------
  const TIT = '"Bricolage Grotesque", "Arial Black", sans-serif', TXT = '"Work Sans", Roboto, Arial, sans-serif', MONO = '"Space Mono", Consolas, monospace';
  const COL = { fondo: "#FBF9F4", tinta: "#111315", gris: "#454749", raya: "#D5D1C8", blanco: "#FFFFFF", terracota: "#AC3400", terracotaClaro: "#FFEDE8",
                morado: "#5800C0", moradoClaro: "#F3E8FF", moradoOscuro: "#3F008D", azulClaro: "#DBEAFE", azulOscuro: "#002682", oscuro: "#1A1C1E", claro: "#F9F9FC" };
  async function letrasListas() {
    try { await Promise.all([`800 60px ${TIT}`, `600 30px ${TXT}`, `400 23px ${TXT}`, `700 26px ${MONO}`].map(f => document.fonts.load(f))); } catch (err) { /* se dibuja con las letras de respaldo */ }
  }
  function partir(ctx, texto, ancho) {
    const lineas = []; let linea = "";
    for (const palabra of texto.split(" ")) {
      const prueba = linea ? linea + " " + palabra : palabra;
      if (ctx.measureText(prueba).width > ancho && linea) { lineas.push(linea); linea = palabra; } else linea = prueba;
    }
    if (linea) lineas.push(linea);
    return lineas;
  }
  function escribir(ctx, texto, x, y, ancho, alto) {
    for (const l of partir(ctx, texto, ancho)) { ctx.fillText(l, x, y); y += alto; }
    return y;
  }
  function caja(ctx, x, y, w, h, fondo, borde, r = 32) {
    ctx.fillStyle = fondo; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
    if (borde) { ctx.lineWidth = 3; ctx.strokeStyle = borde; ctx.stroke(); }
  }
  const OFICIO = { empleado: "con contrato de trabajo", independiente: "por prestación de servicios", informal: "sin contrato", ninguno: "sin ingresos fijos",
                   negocio: "con un negocio en el régimen simple" };
  function gema(ctx, x, y, s) {
    ctx.fillStyle = COL.morado; ctx.beginPath(); ctx.roundRect(x, y, s, s, s * 0.22); ctx.fill();
    const P = [[0.3, 0.28], [0.7, 0.28], [0.85, 0.45], [0.5, 0.82], [0.15, 0.45]];
    ctx.fillStyle = COL.blanco; ctx.beginPath(); P.forEach(([u, w], i) => ctx[i ? "lineTo" : "moveTo"](x + u * s, y + w * s)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = COL.moradoClaro; ctx.lineWidth = Math.max(2, s * 0.035); ctx.lineJoin = "round"; ctx.beginPath();
    ctx.moveTo(x + 0.15 * s, y + 0.45 * s); ctx.lineTo(x + 0.85 * s, y + 0.45 * s);
    ctx.moveTo(x + 0.42 * s, y + 0.28 * s); ctx.lineTo(x + 0.36 * s, y + 0.45 * s); ctx.lineTo(x + 0.5 * s, y + 0.82 * s); ctx.lineTo(x + 0.64 * s, y + 0.45 * s); ctx.lineTo(x + 0.58 * s, y + 0.28 * s);
    ctx.stroke();
  }
  function persona(ctx, x, y, s, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x + s / 2, y + s * 0.26, s * 0.21, 0, 2 * Math.PI); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + s / 2, y + s, s * 0.4, s * 0.44, 0, Math.PI, 2 * Math.PI); ctx.closePath(); ctx.fill();
  }
  // Días de trabajo para la tarjeta y el texto de WhatsApp: con el sueldo solo en un ejemplo o si la persona marcó mostrarlo.
  const diasTarjeta = e => R.diasDeTrabajo(ultima.r.ano.aprobado, ejemplo !== null || $("#tarjeta-sueldo").checked ? e.sueldo : 0);
  function casoTarjeta(e) {
    if (ejemplo !== null) { const q = PERSONAS[ejemplo]; return `Ejemplo: ${q.nombre.toLowerCase()} · ${q.que}`; }
    const partes = [OFICIO[e.tipo]];
    if (e.tipo === "negocio") partes.push(C.SIMPLE[e.actividad].nombre.toLowerCase());   // sin las ventas: son privadas
    if (e.personas > 0) partes.push(`${e.personas} ${e.personas === 1 ? "hijo o persona" : "hijos o personas"} a cargo`);
    if (cosas.has("moto")) partes.push("con moto");
    if ($("#tarjeta-sueldo").checked && e.sueldo > 0) {
      const m = Math.floor(e.sueldo / 1e6);
      partes.push(m < 1 ? "menos de $1 millón al mes" : `entre $${m} y $${m + 1} millones al mes`);
    }
    return "Mi perfil: " + partes.join(" · ");
  }
  // Emojis de "lo que más me sube" (vuelta 13). Solo si la página se abre desde internet: abierta como archivo, el navegador
  // no deja guardar un lienzo con imágenes, y ahí va un círculo de color.
  const imgEmoji = {};
  let logoTarjeta = null;
  function cargarLogo() {
    if (!location.protocol.startsWith("http")) return Promise.resolve(null);
    return new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = "logo-pestana.svg"; });
  }
  function cargarEmoji(nombre) {
    if (!location.protocol.startsWith("http")) return Promise.resolve(null);
    return imgEmoji[nombre] || (imgEmoji[nombre] = new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `emoji/${nombre}.webp`; }));
  }
  const TJ_NOMBRE = { salud: "Salud", renta: "Renta", cuota: "Subsidio de la caja", soat: "SOAT de la moto", portatil: "IVA del portátil",
                      celular: "IVA del celular", boletas: "IVA de las boletas", compras: "IVA de compras a EE. UU.", acpm: "Precio del ACPM",
                      gasolina: "IVA de la gasolina", cerveza: "Cerveza", trago: "IVA del trago", cigarrillo: "Impuesto del cigarrillo",
                      airbnb: "Airbnb y parecidos", carro: "Impuesto del carro nuevo", simple: "Impuesto del negocio" };
  // El presidente prometió quitarlos (9-dic), pero siguen en el texto que se va a votar: llevan asterisco y nota.
  const PROMESA = new Set(["soat", "acpm"]);
  // Vuelta 14: diagramación de Gemini (15-dic) con los textos revisados con ChatGPT. Si algo no cabe, se achica en este orden:
  // tres renglones de "lo que más me sube" → dos, la cifra, y el paso de las figuras.
  const AJUSTES = [{ filas: 3, cifra: 124, paso: 49 }, { filas: 2, cifra: 124, paso: 49 }, { filas: 2, cifra: 110, paso: 42 },
                   { filas: 2, cifra: 96, paso: 36 }, { filas: 1, cifra: 88, paso: 30 }];
  async function dibujarTarjeta() {
    await letrasListas();
    const { r } = ultima;
    const sube = r.lineas.filter(l => l.anualAprobado > 0.5).sort((x, z) => z.anualAprobado - x.anualAprobado).slice(0, 3);
    const imgs = await Promise.all(sube.map(l => cargarEmoji(EMOJI[l.id] || "receipt")));
    if (!logoTarjeta) logoTarjeta = await cargarLogo();
    let holgura = -1;
    for (const aj of AJUSTES) { holgura = dibujarCon(aj, sube, imgs); if (holgura >= 0) break; }
    $("#lienzo-tarjeta").dataset.holgura = Math.round(holgura);   // para las pruebas: si es negativa, el pie entra en la franja de abajo
    return new Promise(ok => $("#lienzo-tarjeta").toBlob(ok, "image/png"));
  }
  function dibujarCon(aj, todas, imgs) {
    const { e, r } = ultima, cv = $("#lienzo-tarjeta"), ctx = cv.getContext("2d");
    // Tamaño de las historias de Instagram y los estados de WhatsApp (9:16). Arriba y abajo quedan franjas de 250 px sin nada:
    // ahí van los controles de la historia y la etiqueta del enlace.
    const W = 1080, H = 1920, M = 60, ARRIBA = 250, ABAJO = H - 250, a = r.ano.aprobado, p = r.ano.porConfirmar;
    const ancho = W - 2 * M, X = M + 36, dentro = ancho - 72;
    const GRIS = "#4A4D50", GRIS2 = "#52555A", RAYA = "#EBE7DE", BORDE = "#DCD8CE", VERDE = "#047857";
    if (cv.width !== W) cv.width = W;
    if (cv.height !== H) cv.height = H;
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = COL.fondo; ctx.fillRect(0, 0, W, H);
    const ej = ejemplo !== null;

    // 1. Cabeza: el logo (subibaja con personas y diamante; abierta como archivo, el cuadro con el signo de pesos) y el nombre.
    let y = ARRIBA;
    if (logoTarjeta) ctx.drawImage(logoTarjeta, M, y, 58, 58);
    else {
      ctx.fillStyle = COL.terracota; ctx.beginPath(); ctx.roundRect(M, y, 58, 58, 15); ctx.fill();
      ctx.fillStyle = COL.blanco; ctx.font = `700 35px ${TIT}`; ctx.textAlign = "center"; ctx.fillText("$", M + 29, y + 41); ctx.textAlign = "left";
    }
    ctx.fillStyle = COL.oscuro; ctx.font = `700 40px ${TIT}`; ctx.fillText(NOMBRE, M + 74, y + 43);
    // 2. De qué caso es: el ejemplo, o "mi perfil" sin el sueldo salvo que la persona lo marque (y entonces redondeado).
    ctx.fillStyle = GRIS; ctx.font = `600 27px ${TXT}`;
    y = escribir(ctx, casoTarjeta(e), M, y + 101, ancho, 36) - 36;
    // 3. Titular. Si todo estuviera por confirmar, la cifra grande sería lo pendiente, dicho como condición.
    const soloPend = a <= 0.5 && p > 0.5, ahorra = !soloPend && a < -0.5;
    const TITULO = soloPend ? `Si se aprueba lo pendiente, la reforma del Gobierno ${ej ? "le" : "me"} costaría`
      : `La reforma del Gobierno ${ej ? "le" : "me"} ${ahorra ? "ahorraría" : "costaría"}`;
    let tt = 48;
    do { ctx.font = `700 ${tt}px ${TIT}`; tt -= 2; } while (ctx.measureText(TITULO).width > ancho && tt >= 36);
    ctx.fillStyle = COL.oscuro; const lhT = Math.round((tt + 2) * 1.17);
    y = escribir(ctx, TITULO, M, y + 69, ancho, lhT) - lhT;

    // 4. Caja blanca: la cifra, los días de trabajo y lo que más le sube.
    const top = y + 32;
    const cifra = soloPend ? pesos(p) : a > 0.5 ? pesos(a) : ahorra ? pesos(-a) : "$0";
    const conDias = a > 0.5 && !soloPend, d = conDias ? diasTarjeta(e) : null;
    const lineaA = soloPend ? "al año, si se aprueba lo pendiente. Con lo ya aprobado: $0."
      : conDias ? `al año: ${d.texto} de trabajo${d.propio ? "" : " con salario mínimo"}`
      : "al año, según el texto aprobado en primer debate.";
    const luz = r.lineas.some(l => l.id === "luz" && l.anualPorConfirmar > 0.5);
    const soloLuz = luz && !r.lineas.some(l => l.id !== "luz" && l.anualPorConfirmar > 0.5);
    const lineaB = !soloPend && p > 0.5 ? `Y ${pesos(p)} más al año si se aprueba ${soloLuz ? "el cobro nuevo a la luz que trae la ponencia" : "lo pendiente"}.` : "";
    let tam = aj.cifra;
    while (tam > 72) { ctx.font = `800 ${tam}px ${TIT}`; if (ctx.measureText(cifra).width <= dentro) break; tam -= 4; }
    // Se dibuja después del borde de la caja, que se conoce al final: primero se mide.
    ctx.font = `700 31px ${TIT}`; const lA = partir(ctx, lineaA, dentro);
    ctx.font = `500 22px ${TXT}`; const lB = lineaB ? partir(ctx, lineaB, dentro) : [];
    const sube = todas.slice(0, aj.filas), conPromesa = sube.some(l => PROMESA.has(l.id)), FILA = 56;
    ctx.font = `400 19px ${TXT}`;
    const lPromesa = conPromesa ? partir(ctx, "* El presidente prometió quitarlo, pero sigue en el texto que se va a votar.", dentro) : [];
    const yCifra = top + 28 + Math.round(tam * 0.86);
    const yA = top + 28 + Math.round(tam * 1.13) + 28;
    const finA = yA + (lA.length - 1) * 40, finB = lB.length ? finA + 34 + (lB.length - 1) * 28 : finA;
    const raya = finB + 36, yEtiqueta = raya + 40, yFilas = yEtiqueta + 24;
    const finFilas = yFilas + sube.length * FILA, finPromesa = lPromesa.length ? finFilas + 24 + (lPromesa.length - 1) * 24 : finFilas;
    const abajo = (sube.length ? finPromesa : finB) + 36;
    caja(ctx, M, top, ancho, abajo - top, COL.blanco, null);
    ctx.lineWidth = 2; ctx.strokeStyle = BORDE; ctx.stroke();
    ctx.font = `800 ${tam}px ${TIT}`;
    ctx.fillStyle = soloPend ? "#B45309" : a > 0.5 ? COL.terracota : ahorra ? VERDE : COL.gris;
    ctx.fillText(cifra, X, yCifra);
    ctx.fillStyle = conDias ? COL.terracota : COL.gris; ctx.font = `700 31px ${TIT}`;
    lA.forEach((l, i) => ctx.fillText(l, X, yA + i * 40));
    ctx.fillStyle = "#92400E"; ctx.font = `500 22px ${TXT}`;
    lB.forEach((l, i) => ctx.fillText(l, X, finA + 34 + i * 28));
    if (sube.length) {
      ctx.fillStyle = RAYA; ctx.fillRect(X, raya, dentro, 2);
      ctx.fillStyle = GRIS2; ctx.font = `700 20px ${MONO}`;
      ctx.fillText(ej ? "LO QUE MÁS LE SUBE AL AÑO:" : "LO QUE MÁS ME SUBE AL AÑO:", X, yEtiqueta);
      sube.forEach((l, i) => {
        const yf = yFilas + i * FILA, img = imgs[todas.indexOf(l)];
        if (img) ctx.drawImage(img, X, yf + 2, 40, 40);
        else { ctx.fillStyle = COL.terracotaClaro; ctx.beginPath(); ctx.arc(X + 20, yf + 22, 18, 0, 2 * Math.PI); ctx.fill(); }
        ctx.fillStyle = COL.oscuro; ctx.font = `500 27px ${TXT}`;
        ctx.fillText((TJ_NOMBRE[l.id] || l.id) + (PROMESA.has(l.id) ? " *" : ""), X + 56, yf + 31);
        ctx.fillStyle = COL.terracota; ctx.font = `700 28px ${MONO}`; ctx.textAlign = "right";
        ctx.fillText("+" + pesos(l.anualAprobado), X + dentro, yf + 31); ctx.textAlign = "left";
        if (i < sube.length - 1) { ctx.fillStyle = RAYA; ctx.fillRect(X, yf + FILA - 5, dentro, 2); }
      });
      ctx.fillStyle = GRIS2; ctx.font = `400 19px ${TXT}`;
      lPromesa.forEach((l, i) => ctx.fillText(l, X, finFilas + 24 + i * 24));
    }

    // 5. Caja morada: uno de los más ricos (la gema) = N personas como esta, a las que la reforma les cobraría de más lo mismo que
    //    le perdonaría a él (vuelta 12). Es una equivalencia de plata, no una cuenta de quién paga qué. Si no hay cobro (o es tan
    //    grande que no llega a 2 personas), cuadritos de $1 millón.
    const N = a > 0.5 ? Math.floor(PISO / a) : 0, gente = N >= 2, RN = miles(C.RICOS.contribuyentesPatrimonio);
    const titulo = gente ? `La reforma le perdonaría a uno de los ${RN} más ricos lo que ${miles(N)} personas como ${ej ? "esta pagarían" : "yo pagaríamos"} de más.`
      : `A cada uno de los ${RN} más ricos, la reforma le perdonaría más de $27 millones al año.`;
    const leyenda = `Los ${RN} tienen más de $3.771 millones en bienes. La reforma les quitaría el impuesto al patrimonio: más de $27 millones al año a cada uno, en promedio.${gente ? "" : " Cada cuadrito vale $1 millón."}`;
    const topM = abajo + 20, GEMA = 96, izq = gente ? GEMA + 62 : 0, anchoF = dentro - izq, total = gente ? N : Math.floor(PISO / 1e6);
    // Las figuras: el paso más grande (hasta el del ajuste) con el que caben todas en tres renglones de 40 px.
    let paso = aj.paso, cols, filas, alto;
    const medir = s => { const lado = Math.round(s * 0.69), dy = Math.round(s * 0.82); cols = Math.max(1, Math.floor((anchoF + s - lado) / s)); filas = Math.ceil(total / cols); alto = (filas - 1) * dy + lado; return { lado, dy }; };
    let m = medir(paso);
    while (alto > 116 && paso > 8) m = medir(--paso);
    const caben = alto > 116 ? cols * Math.max(1, Math.floor((116 - m.lado) / m.dy) + 1) : total;
    if (caben < total) { filas = Math.ceil(caben / cols); alto = (filas - 1) * m.dy + m.lado; }
    const altoCuadros = Math.max(alto, gente ? GEMA : 0);
    ctx.font = `700 34px ${TIT}`; const lTit = partir(ctx, titulo, dentro);
    ctx.font = `400 22px ${TXT}`; const lLey = partir(ctx, leyenda + (caben < total ? ` No caben todas: son ${miles(total)}.` : ""), dentro);
    const yFig = topM + 28, yTit = yFig + altoCuadros + 20 + 31, yLey = yTit + (lTit.length - 1) * 42 + 46;
    const abajoM = yLey + (lLey.length - 1) * 30 + 40;
    caja(ctx, M, topM, ancho, abajoM - topM, COL.moradoClaro, null);
    if (gente) {
      gema(ctx, X, yFig + Math.max(0, Math.round((altoCuadros - GEMA) / 2)), GEMA);
      ctx.fillStyle = COL.oscuro; ctx.font = `800 48px ${TIT}`; ctx.textAlign = "center";
      ctx.fillText("=", X + GEMA + 31, yFig + altoCuadros / 2 + 17); ctx.textAlign = "left";
    }
    const fx = X + izq, fy = yFig + Math.max(0, Math.round((altoCuadros - alto) / 2));
    for (let i = 0; i < caben; i++) {
      const x = fx + (i % cols) * paso, yf = fy + Math.floor(i / cols) * m.dy;
      if (gente) persona(ctx, x, yf, m.lado, COL.terracota);
      else { ctx.fillStyle = COL.morado; ctx.beginPath(); ctx.roundRect(x, yf, m.lado, m.lado, Math.max(2, m.lado / 4)); ctx.fill(); }
    }
    ctx.fillStyle = COL.morado; ctx.font = `700 34px ${TIT}`;
    lTit.forEach((l, i) => ctx.fillText(l, X, yTit + i * 42));
    ctx.fillStyle = COL.oscuro; ctx.font = `400 22px ${TXT}`;
    lLey.forEach((l, i) => ctx.fillText(l, X, yLey + i * 30));

    // 6. Llamado (caja oscura) con el enlace en una pastilla verde, y 7. el pie con las fuentes.
    const topL = abajoM + 20;
    ctx.font = `700 31px ${TIT}`; const lLlamado = partir(ctx, "Todavía no es ley. Mira cuánto te toca a ti y pásala:", dentro);
    const yPill = topL + 82 + (lLlamado.length - 1) * 40, abajoL = yPill + 58 + 36;
    caja(ctx, M, topL, ancho, abajoL - topL, COL.oscuro, null, 28);
    ctx.fillStyle = COL.blanco;
    lLlamado.forEach((l, i) => ctx.fillText(l, X, topL + 54 + i * 40));
    ctx.font = `700 25px ${MONO}`;
    const wu = Math.min(dentro, ctx.measureText(ENLACE_CORTO).width + 48);
    ctx.fillStyle = VERDE; ctx.beginPath(); ctx.roundRect(X, yPill, wu, 58, 16); ctx.fill();
    ctx.fillStyle = COL.blanco; ctx.fillText(ENLACE_CORTO, X + 24, yPill + 38);
    // Los artículos de la reforma que usa la tarjeta: los de siempre más los de las compras de esta cuenta.
    const ART = { trago: 40, cigarrillo: 44, cerveza: 46, bici: 50, carro: 72, airbnb: 76, simple: 83 };
    const arts = [...new Set([20, 22, 31, 37, 53, 56, 60, 61, 66, 161, ...r.lineas.map(l => ART[l.id]).filter(Boolean)])].sort((x, z) => x - z);
    const PIE = `Fuente: texto aprobado en primer debate de la reforma del Gobierno (Ley de Rescate Económico, publicado el 11-dic-2026), arts. ${arts.slice(0, -1).join(", ")} y ${arts[arts.length - 1]}${luz ? "; la luz, ponencia para segundo debate, art. 76" : ""}. Patrimonio: DIAN, vía La República (18-ago-2026). Cálculos propios: cada cifra, con su fuente, está en la calculadora.`;
    ctx.font = `400 19px ${TXT}`; ctx.fillStyle = GRIS2;
    const lPie = partir(ctx, PIE, ancho);
    const yPie = abajoL + 22 + 19;
    lPie.forEach((l, i) => ctx.fillText(l, M, yPie + i * 26));
    return ABAJO - (yPie + (lPie.length - 1) * 26 + 7);
  }

  // ---------- compartir ----------
  const TEXTO = "¿Cuánto te costaría la reforma del Gobierno? Arma tu perfil y compáralo con lo que les perdona a los más ricos. La cuenta se hace en tu celular y no se guarda nada.";
  // Siempre la dirección pública: así la tarjeta y los textos sirven aunque la página se abra desde un archivo o una copia.
  const enlace = () => ENLACE_PUBLICO;
  const tieneEnlace = () => true;
  function avisar(t, donde = "#mensaje") { $(donde).textContent = t; }
  async function copiar(texto, listo, donde) {
    try { await navigator.clipboard.writeText(texto); avisar(listo, donde); }
    catch (err) { avisar("No se pudo copiar: selecciónalo y cópialo a mano. " + texto, donde); }
  }
  // El texto para WhatsApp: la cifra, la comparación con los más ricos y el enlace. Sin datos de más.
  function textoWhatsApp() {
    const { r, e } = ultima, a = r.ano.aprobado, ej = ejemplo !== null, n = a > 0.5 ? Math.floor(PISO / a) : 0, d = diasTarjeta(e);
    const verbo = a < -0.5 ? "ahorraría" : "costaría";
    const quien = ej ? `En el ejemplo de ${PERSONAS[ejemplo].quien}, la reforma del Gobierno le ${verbo}` : `La reforma del Gobierno me ${verbo}`;
    return [
      `*${NOMBRE} ¿Cuánto te costaría la reforma del Gobierno?*`,
      Math.abs(a) > 0.5 ? `${quien} *${pesos(Math.abs(a))} al año*${a > 0.5 ? `: ${d.texto} de trabajo${d.propio ? "" : " con salario mínimo"}` : ""}, según el texto aprobado en primer debate.` : `${quien} $0 al año con lo que puse.`,
      ...(r.ano.porConfirmar > 0.5 ? [`Si se aprueba lo pendiente (${r.lineas.filter(l => l.anualPorConfirmar > 0.5).map(l => R.NOMBRE_CORTO[l.id] || l.id).join(", ")}), serían ${pesos(r.ano.porConfirmar)} más al año.`] : []),
      n >= 2 ? `La reforma le perdonaría a uno de los ${miles(C.RICOS.contribuyentesPatrimonio)} más ricos (los que tienen más de $3.771 millones en bienes) lo que *${miles(n)} personas como ${ej ? "esa pagarían" : "yo pagaríamos"}* de más.`
        : `A cada uno de ${CON_PATRIMONIO} la reforma le perdonaría el impuesto al patrimonio: más de $27 millones al año, en promedio.`,
      "Todavía no es ley: el Senado y la Cámara de Representantes la están votando.",
      tieneEnlace() ? `Haz tu cuenta: ${enlace()}` : "Haz tu cuenta en la calculadora (pide el enlace a quien te pasó esto).",
    ].join("\n");
  }
  let urlImagen = null;
  async function hacerTarjeta() {
    // Con la cuenta vacía no se hace tarjeta: diría "$0" sin que nadie haya puesto sus datos.
    if (!ultima || !ultima.r.lineas.length) {
      $("#vista-previa").innerHTML = `<p class="caja-baja w-full font-body text-body-md text-light-on-surface">Tu cuenta todavía está vacía. Elige un ejemplo o pon tu sueldo y lo que tienes o compras; después haz la tarjeta.</p>`;
      avisar("", "#mensaje-tarjeta");
      return;
    }
    const blob = await dibujarTarjeta();
    if (urlImagen) URL.revokeObjectURL(urlImagen);
    urlImagen = URL.createObjectURL(blob);
    const archivo = new File([blob], "mi-factura-de-la-reforma.png", { type: "image/png" });
    const puede = navigator.canShare && navigator.canShare({ files: [archivo] });
    $("#vista-previa").innerHTML = `<img src="${urlImagen}" class="w-full max-w-[280px] rounded-md border border-light-outline-variant shadow" alt="Tu tarjeta: lo que la reforma te costaría al año, frente a lo que les perdona a los más ricos.">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm w-full">
        ${puede ? `<button type="button" class="boton boton-azul" id="compartir-img">${ic("share")}Compartir la imagen</button>` : ""}
        <a class="boton ${puede ? "boton-borde" : "boton-azul"}" href="${urlImagen}" download="mi-factura-de-la-reforma.png">${ic("download")}Guardar la imagen</a>
        <button type="button" class="boton boton-borde" id="copiar-whatsapp">${ic("content_copy")}Copiar texto para WhatsApp</button>
        <button type="button" class="boton boton-borde" id="tarjeta-btn-2">Rehacerla con mis datos de ahora</button>
      </div>`;
    avisar("", "#mensaje-tarjeta");
    if (puede) $("#compartir-img").addEventListener("click", async () => {
      try { await navigator.share({ files: [archivo], text: TEXTO + (tieneEnlace() ? " " + enlace() : "") }); } catch (err) { /* la persona canceló */ }
    });
    $("#copiar-whatsapp").addEventListener("click", () => copiar(textoWhatsApp(), "Listo: el texto quedó copiado. Pégalo en WhatsApp con la imagen.", "#mensaje-tarjeta"));
    $("#tarjeta-btn-2").addEventListener("click", hacerTarjeta);
  }
  function abrirTarjeta() {
    const v = $("#ventana-tarjeta");
    if (typeof v.showModal === "function") { if (!v.open) v.showModal(); } else v.setAttribute("open", "");
    hacerTarjeta();
  }

  // ---------- arranque ----------
  $("#ejemplos").innerHTML = PERSONAS.map((p, i) =>
    `<button type="button" class="ejemplo" data-i="${i}" aria-pressed="false">${ICONO_CASO[p.slug] ? ic(ICONO_CASO[p.slug], "text-[24px] text-light-primary") : emo(EMOJI_CASO[p.slug] || "bust_in_silhouette", "emo")}<span>${p.nombre}</span><small>${p.negocio ? `vende $${dec(p.negocio.ventas / 1e6)} M` : p.sueldo ? `$${dec(p.sueldo / 1e6)} M` : "sin ingresos"}</small></button>`).join("");
  $("#ejemplos").addEventListener("click", ev => { const b = ev.target.closest("button"); if (b) ponerPersona(+b.dataset.i); });
  $("#rapidos").innerHTML = [[C.SM, "1 mínimo"], [2500000, "$2,5 M"], [4000000, "$4 M"], [6000000, "$6 M"], [10000000, "$10 M"]]
    .map(([v, t]) => `<button type="button" class="rapido" data-v="${v}" aria-pressed="false">${t}</button>`).join("");
  $("#rapidos").addEventListener("click", ev => { const b = ev.target.closest("button"); if (!b) return; $("#sueldo").value = miles(+b.dataset.v); dejarEjemplo(); pintar(); });
  $("#tipo").addEventListener("click", ev => { const b = ev.target.closest("button"); if (b) ponerTipo(b.dataset.tipo); });
  // Ventas rápidas del negocio (vuelta 16): de una tienda pequeña a una que ya paga casi el doble.
  $("#rapidos-ventas").innerHTML = [[5e6, "$5 M"], [12e6, "$12 M"], [25e6, "$25 M"], [70e6, "$70 M"], [150e6, "$150 M"]]
    .map(([v, t]) => `<button type="button" class="rapido" data-v="${v}" aria-pressed="false">${t}</button>`).join("");
  $("#rapidos-ventas").addEventListener("click", ev => { const b = ev.target.closest("button"); if (!b) return; $("#ventas").value = miles(+b.dataset.v); dejarEjemplo(); pintar(); });
  $("#actividad").addEventListener("change", () => { dejarEjemplo(); pintar(); });
  $("#compras").addEventListener("click", ev => {
    const b = ev.target.closest("button[data-cosa]"); if (!b) return;
    ponerCosa(b.dataset.cosa, !cosas.has(b.dataset.cosa)); dejarEjemplo(); pintar();
  });
  for (const id of CAMPOS) $("#" + id).addEventListener("input", alEscribir);
  $$("input[type=range][data-para]").forEach(r => r.addEventListener("input", alDeslizar));
  $("#moto").addEventListener("change", () => { dejarEjemplo(); pintar(); });
  // Calcular galones (17-dic): galones o litros, cuánto y cada cuánto; mueve la barra de su campo.
  const POR_MES = { dia: 30, semana: 52 / 12, mes: 1 }, LITROS_POR_GALON = 3.785;
  $$(".calc").forEach(box => box.addEventListener("input", () => {
    const campo = $("#" + box.dataset.calc), cant = parseFloat((box.querySelector("[data-c]").value || "").replace(",", ".")) || 0;
    const gal = cant * POR_MES[box.querySelector("[data-f]").value] / (box.querySelector("[data-u]").value === "litros" ? LITROS_POR_GALON : 1);
    const n = Math.min(999, Math.round(gal));
    box.querySelector("[data-r]").textContent = cant > 0 ? `Son unos ${n} ${n === 1 ? "galón" : "galones"} al mes${box.querySelector("[data-f]").value === "dia" ? " (30 días)" : ""}. Ya quedó en la barra.` : "Pon cuánto tanqueas y cada cuánto: la barra se mueve sola.";
    if (cant > 0) { campo.value = String(n); dejarEjemplo(); pintar(); }
  }));
  $("#menos").addEventListener("click", () => { personas = Math.max(0, personas - 1); dejarEjemplo(); pintar(); });
  $("#mas").addEventListener("click", () => { personas = Math.min(6, personas + 1); dejarEjemplo(); pintar(); });
  // Tocar una parte de "En qué se va" marca su renglón en la factura.
  $("#titular-cuenta").addEventListener("click", ev => {
    const b = ev.target.closest("[data-resaltar]"); if (!b) return;
    resaltado = resaltado === b.dataset.resaltar ? null : b.dataset.resaltar;
    $$("#renglones .renglon").forEach(li => li.classList.toggle("resaltado", li.id === "mov-" + resaltado));
    if (resaltado) $("#mov-" + resaltado).scrollIntoView({ block: "nearest" });
  });
  // El simulador
  $("#presets").addEventListener("click", ev => { const b = ev.target.closest("button"); if (!b) return; simPat = +b.dataset.pat * 1e6; simDiv = +b.dataset.div * 1e6; pintarSimulador(); });
  $("#pat-rango").addEventListener("input", ev => { simPat = desdeRango(+ev.target.value, PAT); pintarSimulador(); });
  $("#div-rango").addEventListener("input", ev => { simDiv = +ev.target.value === 0 ? 0 : desdeRango(+ev.target.value, DIV); pintarSimulador(); });
  document.addEventListener("click", ev => {
    if (ev.target.closest("#limpiar")) {
      for (const id of CAMPOS) $("#" + id).value = valorInicial(id);
      for (const c of [...cosas]) ponerCosa(c, false);
      personas = 0; $("#actividad").value = "tienda"; dejarEjemplo(); ponerTipo("empleado");
      $("#sueldo").focus();
    }
    if (ev.target.closest("[data-abrir-tarjeta]")) abrirTarjeta();
  });
  $("#cerrar-tarjeta").addEventListener("click", () => { const v = $("#ventana-tarjeta"); if (typeof v.close === "function") v.close(); else v.removeAttribute("open"); });
  $("#ventana-tarjeta").addEventListener("click", ev => { if (ev.target === ev.currentTarget) ev.currentTarget.close(); });   // tocar afuera cierra
  $("#tarjeta-sueldo").addEventListener("change", hacerTarjeta);
  // Aviso de privacidad (vuelta 15): sale al entrar, cada vez, porque la página no guarda nada. En las pruebas automáticas
  // (navigator.webdriver) no se abre solo, para no tapar la página; se abre con el botón de arriba.
  const privacidad = $("#ventana-privacidad");
  const abrirPrivacidad = () => { if (typeof privacidad.showModal === "function") { if (!privacidad.open) privacidad.showModal(); } else privacidad.setAttribute("open", ""); };
  const cerrarPrivacidad = () => { if (typeof privacidad.close === "function") privacidad.close(); else privacidad.removeAttribute("open"); };
  $("#cerrar-privacidad").addEventListener("click", cerrarPrivacidad);
  privacidad.addEventListener("click", ev => { if (ev.target === ev.currentTarget) cerrarPrivacidad(); });
  document.addEventListener("click", ev => { if (ev.target.closest("[data-abrir-privacidad]")) abrirPrivacidad(); });
  if (!navigator.webdriver) abrirPrivacidad();
  $$("[data-fuente]").forEach(p => { p.textContent = nb(F[p.dataset.fuente].texto); });
  async function compartirEnlace(donde) {
    if (navigator.share) { try { await navigator.share({ title: document.title, text: TEXTO, url: enlace() }); return; } catch (err) { if (err.name === "AbortError") return; } }
    copiar(TEXTO + " " + enlace(), "Listo: el texto y el enlace quedaron copiados.", donde);
  }
  $("#compartir").addEventListener("click", () => compartirEnlace("#mensaje"));
  // "Compartir lo que me cobra" (junto al total y en la barra del celular): con la cuenta hecha abre la tarjeta; vacía, comparte el enlace.
  document.addEventListener("click", ev => {
    if (ev.target.closest("[data-compartir-mio]")) { if (ultima && ultima.r.lineas.length) abrirTarjeta(); else compartirEnlace("#mensaje-compartir"); }
    const c = ev.target.closest("[data-copiar-enlace]");
    if (c) copiar(enlace(), "Listo: el enlace quedó copiado.", c.dataset.copiarEnlace || "#mensaje");
  });
  $("#enlace-pagina").textContent = ENLACE_CORTO;
  // La barra del celular: sale con la primera interacción y se esconde cuando la factura ya está a la vista.
  const encender = () => { if (!tocado) { tocado = true; barra(); } };
  document.addEventListener("input", encender);
  document.addEventListener("change", encender);
  document.addEventListener("click", ev => { if (ev.target.closest(".perfil button, #limpiar")) encender(); });
  if ("IntersectionObserver" in window) {
    const vigia = new IntersectionObserver(([v]) => { facturaVisible = v.isIntersecting; barra(); }, { threshold: 0.05 });
    vigia.observe($("#cuenta"));
  }
  // Sin caso elegido al abrir: así nadie cree que ya le calcularon lo suyo.
  for (const id of CAMPOS) $("#" + id).value = valorInicial(id);
  ponerTipo("empleado", true);
}
