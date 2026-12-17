/* El relato de cada cuenta en 4 pasos, de lo concreto a lo abstracto (enfoque concreto, pictórico, abstracto):
     1. Concreto: lo que te costaría, en días de tu propio trabajo.
     2. Pictórico: esos días son un cuadrito; a cada uno de los más ricos la reforma le perdona N cuadritos.
     3. Abstracto: en proporción, lo que te costaría frente a lo que le perdona a quien vive de dividendos.
     4. Acción: qué de tu factura se pelea todavía y qué no está peleando nadie.
   Los mismos textos van a la página (interfaz.js), a los carruseles (redes/) y a los guiones de video (videos/).
   Cada afirmación tiene su fila en fuentes.md (F34 a F40). */
(function (raiz) {
  "use strict";
  const C = typeof module === "object" && module.exports ? require("./calculo.js") : raiz.Calculo;

  const miles = n => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const mas = n => (n < -0.5 ? "−" : "+") + "$" + miles(n);
  const plata = n => "$" + miles(n);
  const dec = (n, d = 1) => n.toFixed(d).replace(".", ",").replace(/,0+$/, "");
  const [PISO] = C.RICOS.promedioPatrimonio;
  const CON_PATRIMONIO = `los ${miles(C.RICOS.contribuyentesPatrimonio)} que tienen más de $3.771 millones en bienes`;
  const RICOS_N = miles(C.RICOS.contribuyentesPatrimonio);   // "los 34.229 más ricos": siempre con su cifra

  // Qué se pelea en las votaciones finales (plenarias), según la nota del primer debate
  // (analisis/2026-12-08-primer-debate-que-cambio.md, sección 5). Solo lo que alguien anunció en público.
  // Cada nota lleva una etiqueta corta (lo que se lee primero) y una frase con la fuente.
  const TRAMITE = {
    salud: { estado: "pelea", etiqueta: "Se pelea", texto: "El Partido Liberal se opone a subir la salud de los trabajadores (El Tiempo, 7-dic)." },
    renta: { estado: "pelea", etiqueta: "Se pelea", texto: "El Partido Liberal se opone a bajar el tope para declarar y el Centro Democrático tiene dudas (El Tiempo, 7-dic)." },
    boletas: { estado: "pelea", etiqueta: "Se pelea", texto: "El Partido Liberal se opone al IVA de las boletas (El Tiempo, 7-dic)." },
    // 9-dic: el presidente anunció en X que el SOAT y el ACPM "no va" (El Tiempo, El Espectador). Siguen en el texto aprobado,
    // y desde el 14-dic cuentan como aprobados (decisión del equipo); el anuncio queda como nota.
    // 15-dic (vuelta 14): la ponencia para segundo debate (radicada el 14-dic) los deja idénticos, arts. 20 y 22 (cotejo del hilo del debate).
    // 16-dic (vuelta 16): el Senado y la Cámara quitaron el SOAT (art. 20); el Senado quitó el ACPM (arts. 22 y 23) y la caja (art. 37).
    acpm: { estado: "pelea", etiqueta: "Lo quitó el Senado", texto: "El 16-dic, con aval de los ponentes. Falta la Cámara: si lo deja, se decide en la conciliación (Valora Analitik, El Espectador)." },
    soat: { estado: "cayo", etiqueta: "Lo quitaron las dos plenarias", texto: "Lo votaron el 16-dic. Lo de la Cámara ya está en su documento oficial de proposiciones aprobadas; lo del Senado, en la prensa (El Tiempo, El Espectador). No va a conciliación." },
    cuota: { estado: "pelea", etiqueta: "Lo quitó el Senado", texto: "El 16-dic, con los otros artículos de las cajas. Falta la Cámara: si lo deja, se decide en la conciliación." },
    // Nuevo en la ponencia para segundo debate (art. 76, pp. 94-96 del PDF): no está en el texto aprobado, va por confirmar.
    luz: { estado: "ponencia", etiqueta: "Nuevo en la ponencia que se vota", texto: "No estaba en el texto aprobado en primer debate: lo agregó la ponencia para segundo debate (art. 76, 14-dic). Si las plenarias lo aprueban, se cobra desde julio de 2027." },
    // Régimen simple, solo tiendas y peluquerías (grupo 1): ponencia para segundo debate, p. 6 del PDF (reunión de ponentes del 14-dic).
    // El viceministro técnico nombró proposiciones "que podrían tener aval del Gobierno nacional", entre ellas mantener las tarifas
    // del grupo 1; el articulado de la misma ponencia las sube (art. 84). Lo verificó el hilo de la guía del segundo debate (16-dic).
    simple: { estado: "gobierno", soloActividad: "tienda", etiqueta: "El Gobierno dice que podría cambiarlo",
      texto: "En la reunión de ponentes del 14-dic, el viceministro técnico de Hacienda dijo que el Gobierno podría apoyar que tiendas y peluquerías sigan con la tarifa de hoy (ponencia para segundo debate, p. 6). Pero el texto que se votará la sube (art. 84). El Congreso decide." },
    // Proposición 066 del senador Ariel Ávila (18-nov), informe de ponencia, p. 41: no se recogió (pieza 2026-12-08-celular-de-un-millon, FR).
    portatil: { estado: "nadie", etiqueta: "Nadie lo pelea", texto: "El senador Ariel Ávila propuso dejar sin IVA los computadores y celulares baratos (18-nov) y no se recogió. Si nadie presiona, pasa." },
    // 15-dic: el proyecto de tabaco (PL 243 de 2026 Senado, 136 de 2025 Cámara), conciliado el 1-dic, espera la firma del presidente.
    cigarrillo: { estado: "pelea", etiqueta: "El Senado quitó una parte", texto: "El 16-dic quitó los artículos 41 a 43; no se reporta el 44, que fija la tarifa. Falta la Cámara. Aparte, el proyecto de tabaco conciliado el 1-dic deja la cajetilla en $6.500 más el 12 % del precio." },
    celular: { estado: "nadie", etiqueta: "Nadie lo pelea", texto: "El senador Ariel Ávila propuso dejar sin IVA los computadores y celulares baratos (18-nov) y no se recogió. Si nadie presiona, pasa." },
  };
  const NOMBRE_CORTO = { salud: "la salud", renta: "la renta y el tope para declarar", cuota: "el subsidio de la caja", soat: "el SOAT de la moto",
                         portatil: "el IVA del portátil", celular: "el IVA del celular", boletas: "el IVA de las boletas",
                         acpm: "el precio del ACPM", luz: "el cobro nuevo a la luz", gasolina: "el IVA de la gasolina", compras: "el IVA de las compras a Estados Unidos",
                         cerveza: "la cerveza", trago: "el IVA del trago", cigarrillo: "el impuesto del cigarrillo", airbnb: "el impuesto de Airbnb",
                         carro: "el impuesto del carro nuevo", veterinario: "el IVA del veterinario", bici: "el IVA de la bici",
                         simple: "el impuesto del negocio" };
  // Lo que el Gobierno anunció que quita (9-dic), dicho como medida y no como cosa.
  const ANUNCIO_CORTO = { soat: "lo del SOAT de las motos", acpm: "lo del ACPM (diésel)" };

  // Pasaje de TransMilenio y SITP en 2026 (Secretaría de Movilidad de Bogotá, 2-ene-2026): una cosa de todos los días.
  const PASAJE = 3550;
  const pasajes = valor => Math.floor(valor / PASAJE);

  // Cuántos días de trabajo son: día = sueldo del mes ÷ 30 (la cuenta de siempre en Colombia). Sin sueldo, el mínimo.
  function diasDeTrabajo(valor, sueldo) {
    const propio = sueldo > 0, dia = (propio ? sueldo : C.SM) / 30;
    const dias = valor / dia;
    return { dias, propio, texto: dias < 1 ? "menos de un día" : `${dec(Math.round(dias * 10) / 10)} ${dias < 1.05 ? "día" : "días"}` };
  }

  // Las voces: "tu" (la persona con sus datos), "ejemplo" (un caso de la página), "caso" (un caso en redes y videos, con su nombre).
  function voces(voz, persona) {
    if (voz === "tu") return { te: "te", tu: "tu", tus: "tus", costaria: "te costaría", entra: "te entra", aQuien: "A ti", deTu: "De tu factura" };
    const quien = voz === "caso" ? persona.quien : "la persona del ejemplo";
    return { te: "le", tu: "su", tus: "sus", costaria: `le costaría a ${quien}`, entra: "le entra", aQuien: `A ${quien}`, deTu: "De su factura" };
  }

  function pasos(r, e, { voz = "tu", persona = null } = {}) {
    const v = voces(voz, persona);
    const a = r.ano.aprobado, p = r.ano.porConfirmar, cobra = a > 0.5;
    const conLineas = r.lineas.filter(l => l.anualAprobado > 0.5).sort((x, y) => y.anualAprobado - x.anualAprobado);
    const mayor = conLineas[0];
    const d = diasDeTrabajo(a, e.sueldo);
    const veces = cobra ? Math.floor(PISO / a) : Math.floor(PISO / 1e6);
    const ing = (e.tipo === "empleado" ? 13 : 12) * e.sueldo;
    const salida = [];
    const y = arr => arr.length > 1 ? arr.slice(0, -1).join(", ") + " y " + arr[arr.length - 1] : arr[0];
    const pendientes = r.lineas.filter(l => l.anualPorConfirmar > 0.5).map(l => NOMBRE_CORTO[l.id] || "lo pendiente");

    // Vuelta 13 (pedido del equipo, 15-dic): en cada paso, la cifra y el título se leen juntos como una sola frase
    // ("9,4 días" + "de trabajo al año te costaría la reforma"); el texto solo explica. Vuelta 14: redacción revisada con
    // ChatGPT (condicional en todo, porque todavía no es ley).
    const siSeAprueba = p > 0.5 ? ` Si se aprueba ${y(pendientes)}, serían ${plata(p)} más al año.` : "";
    // 1. Concreto
    const rebajas = r.lineas.filter(l => l.anualAprobado < -0.5).map(l => NOMBRE_CORTO[l.id] || "una rebaja");
    salida.push(cobra ? {
      paso: 1, modo: "concreto", cifra: d.texto, dias: d.dias,
      titulo: `de trabajo al año${d.propio ? "" : " con salario mínimo"} ${v.te} costaría la reforma`,
      texto: `La reforma ${v.costaria} ${plata(a)} al año, o ${miles(pasajes(a))} pasajes de TransMilenio. Lo que más pesa: ${NOMBRE_CORTO[mayor.id] || "lo de la factura"}.${siSeAprueba}`,
    } : a < -0.5 ? {
      paso: 1, modo: "concreto", cifra: plata(-a),
      titulo: `menos al año ${v.te} cobraría la reforma`,
      texto: `Con lo que hay en la cuenta, pesa más lo que baja: ${y(rebajas)}.${siSeAprueba}`,
    } : {
      paso: 1, modo: "concreto", cifra: "$0",
      titulo: `más ${v.te} cobraría la reforma con lo que hay en esta cuenta`,
      texto: `Con lo ya aprobado, la reforma no ${v.te} cobraría más.${siSeAprueba}`,
    });
    // 2. Pictórico: lo que le perdona a uno de los más ricos, contado en personas como tú (pedido del equipo, 15-dic: que se vea que
    //    le sube a la mayoría y le perdona a una minoría). Es una equivalencia de plata, no una cuenta de quién paga qué.
    const comoTu = voz === "tu" ? "tú" : voz === "caso" ? persona.quien : "la del ejemplo";
    salida.push(cobra && veces >= 2 ? {
      paso: 2, modo: "pictorico", cifra: `${miles(veces)} personas`, veces, como: comoTu, porPersona: plata(a),
      titulo: `como ${comoTu} pagarían de más lo que la reforma le perdonaría a uno de los ${RICOS_N} más ricos`,
      // En los videos solo se oye el texto: ahí la comparación va también en el texto (en la página la dicen la cifra, el título y el dibujo).
      texto: `${voz === "caso" ? `${miles(veces)} personas como ${comoTu} pagarían de más lo que la reforma le perdonaría a uno de los ${RICOS_N} más ricos. ` : ""}Los ${RICOS_N} tienen más de $3.771 millones en bienes. La reforma les quitaría el impuesto al patrimonio: más de $27 millones al año a cada uno, en promedio. Le sube a la mayoría y le perdona a una minoría.`,
    } : {
      paso: 2, modo: "pictorico", cifra: "$27 millones", veces: 0,
      titulo: `al año le perdonaría la reforma a cada uno de los ${RICOS_N} más ricos, en promedio`,
      texto: `Es el impuesto al patrimonio de ${CON_PATRIMONIO}: ${miles(Math.floor(PISO / C.SM))} meses de salario mínimo.`,
    });
    // 3. Abstracto: en proporción de lo que entra en el año. Lo que la reforma te cobra frente a lo que le perdona a quien vive de
    //    dividendos. Lo que él pagaría en total como persona sale solo si es menos de lo que la reforma te sube a ti (pedido del
    //    equipo, 15-dic): así la frase es cierta cada vez que aparece.
    const ej = C.RICOS.ejemploDividendos, rico = dec(100 * ej.menos / ej.dividendos), perdona = `$${miles(Math.floor(ej.menos / 1e7) * 10)} millones`;
    const sRico = C.ricos(ej.patrimonio, ej.dividendos), totalRico = 100 * sRico.dividendosRef / ej.dividendos;
    const pctN = cobra && ing > 0 ? 100 * a / ing : null, pct = pctN === null ? null : dec(pctN);
    const aTi = voz === "tu" ? "a ti" : voz === "caso" ? `a ${persona.quien}` : "a la persona del ejemplo";
    const menosQueTu = pctN !== null && totalRico < pctN;
    const barras = pct ? [{ quien: `${aTi[0].toUpperCase() + aTi.slice(1)} ${v.te} sube`, valor: pctN, signo: "+" },
                          { quien: "A él le perdona", valor: 100 * ej.menos / ej.dividendos, signo: "−", rico: true },
                          ...(menosQueTu ? [{ quien: "Él, como persona, en total", valor: totalRico, signo: "", rico: true, claro: true }] : [])] : null;
    salida.push({
      paso: 3, modo: "abstracto", cifra: pct ? `${pct} %` : perdona, barras,
      titulo: pct ? `de lo que ${v.entra} al año ${v.te} cobraría la reforma` : "al año le perdonaría la reforma a quien vive de dividendos",
      texto: pct
        ? `${voz === "caso" ? `La reforma ${v.te} cobraría el ${pct} % de lo que ${v.entra} en el año. ` : ""}A quien recibe $2.000 millones al año en dividendos (y tiene $20.000 millones), la reforma le perdonaría el ${rico} % de lo que le entra.`
          + (menosQueTu ? ` Como persona, en total pagaría el ${dec(totalRico)} %: menos de lo que la reforma ${v.te} subiría ${aTi}.` : "")
        : `Es lo que deja de pagar, entre patrimonio y dividendos, quien recibe $2.000 millones al año en dividendos (y tiene $20.000 millones): el ${rico} % de lo que le entra.`,
    });
    // 4. Acción
    const pelea = r.lineas.filter(l => TRAMITE[l.id] && TRAMITE[l.id].estado === "pelea" && (l.anualAprobado > 0.5 || l.anualPorConfirmar > 0.5)).map(l => NOMBRE_CORTO[l.id]);
    const nadie = r.lineas.filter(l => TRAMITE[l.id] && TRAMITE[l.id].estado === "nadie" && l.anualAprobado > 0.5).map(l => NOMBRE_CORTO[l.id]);
    const anuncio = r.lineas.filter(l => TRAMITE[l.id] && TRAMITE[l.id].estado === "anuncio" && (l.anualAprobado > 0.5 || l.anualPorConfirmar > 0.5)).map(l => ANUNCIO_CORTO[l.id]);
    let texto = "";
    if (pelea.length) texto += `${v.deTu}, se pelea ${y(pelea)}. `;
    if (nadie.length) texto += `Nadie está peleando ${y(nadie)}: si nadie presiona, pasa. `;
    if (anuncio.length) texto += `El presidente prometió quitar ${y(anuncio)}, pero ${anuncio.length > 1 ? "siguen" : "sigue"} en el texto que se votará: el Congreso decide. `;
    if (r.lineas.some(l => l.id === "soat")) texto += "Lo del SOAT de las motos ya lo quitaron las dos plenarias: así se cae lo que se presiona. ";
    if (r.lineas.some(l => l.id === "luz")) texto += "La ponencia que se vota agrega un cobro nuevo a la luz, desde julio de 2027. ";
    if (r.lineas.some(l => l.id === "simple" && l.actividad === "tienda" && l.anualAprobado > 0.5))
      texto += "El Gobierno dijo que podría dejarles la tarifa de hoy a las tiendas, pero el texto que se votará la sube. ";
    texto += "Haz la cuenta con alguien y pregunten cómo votarán sus congresistas.";
    salida.push({ paso: 4, modo: "accion", cifra: "Todavía no es ley", titulo: "porque el Senado y la Cámara de Representantes la están votando", texto });
    return salida;
  }

  // ¿Verdadero o falso? Practicar lo aprendido (cada respuesta con su fuente, filas F42 a F46 de fuentes.md).
  const PREGUNTAS = [
    { frase: "La reforma le sube el precio a un celular de $1 millón.", es: true,
      porque: "Hoy los celulares de hasta $1,15 millones no pagan IVA. Con la reforma pagarían 19 %: un celular de $1 millón costaría $190.000 más.",
      fuente: "Reforma del Gobierno, texto aprobado en primer debate, artículo 161" },
    { frase: "Con la reforma, una persona con dos hijos que gana $4,5 millones al mes deja de recibir el subsidio de la caja.", es: true,
      porque: "Desde 2027 el subsidio solo lo reciben quienes ganan hasta 2 salarios mínimos ($3,5 millones). Hoy llega hasta 4. Con Colsubsidio son $146.200 al mes por los dos hijos: $1.754.400 al año.",
      fuente: "Reforma del Gobierno, texto aprobado en primer debate, artículo 37; Colsubsidio vía El Universal (16-feb-2026). Ojo: el Senado quitó este artículo el 16-dic; falta la Cámara" },
    { frase: "Con la reforma, los más ricos pagan más impuestos.", es: false,
      porque: "Se acaba el impuesto al patrimonio desde 2027 para los 34.229 que tienen más de $3.771 millones en bienes: dejan de pagar entre $27 y $36 millones al año cada uno, en promedio. Lo que sí sube: 5 puntos de renta a las grandes empresas, por cuatro años.",
      fuente: "Reforma del Gobierno, texto aprobado en primer debate, artículos 161 y 78; DIAN vía La República (18-ago-2026); cálculo propio" },
    { frase: "Los bancos pagan de verdad 40 % de renta.", es: false,
      porque: "El 40 % es la tarifa de la ley para los bancos grandes. En 2024, las empresas financieras pagaron de verdad 18 %: el tercer sector que menos paga.",
      fuente: "Ministerio de Hacienda con datos de la DIAN, Decreto 173 de 2026, Gráfico 2" },
    { frase: "La reforma ya es ley.", es: false,
      porque: "Las plenarias del Senado y la Cámara empezaron a votarla el 16 de diciembre, y ya quitaron cosas, como lo del SOAT de las motos. Después viene la conciliación y la firma del presidente.",
      fuente: "Seguimiento del trámite, prensa hasta el 16-dic" },
  ];

  // ¿Y en otros países? Qué parte de todo lo que recauda cada país sale de la renta de las personas (código 1100 de la
  // OCDE), en 2024. Comparación con la OCDE, América Latina y países de ingreso parecido (vuelta 11, 15-dic: el equipo pidió no
  // compararse con Europa). Verbatim, tabla de renta de personas de Revenue Statistics 2026 (OCDE, 10-dic-2026): OCDE, México,
  // Turquía, Chile, Colombia y Costa Rica. Cálculo propio con las tablas por país de Revenue Statistics in Latin America and
  // the Caribbean 2026 (OCDE y CEPAL, mayo de 2026): Brasil, Perú, Uruguay y Argentina (1100 sobre el total). Promedio de
  // América Latina: CEPAL, comunicado del 5-may-2026.
  const OTROS_PAISES = {
    personas: [
      { pais: "Promedio de la OCDE", valor: 24.0, promedio: true },
      { pais: "México", valor: 21.5 },
      { pais: "Turquía", valor: 14.7 },
      { pais: "Uruguay", valor: 14.2 },
      { pais: "Perú", valor: 10.9 },
      { pais: "Chile", valor: 10.8 },
      { pais: "Brasil", valor: 9.7 },
      { pais: "Promedio de América Latina", valor: 9.6, promedio: true },
      { pais: "Colombia", valor: 7.5, colombia: true },
      { pais: "Costa Rica", valor: 5.9 },
      { pais: "Argentina", valor: 5.3 },
    ],
    // Tasa de referencia para la barra más larga de la gráfica.
    escala: 25,
    // Colombia, promedio de América Latina y promedio de la OCDE, 2024 (mismas fuentes; recaudo total de la región: tabla 3.1).
    resumen: [
      { que: "Todo lo que se recauda", unidad: "% del PIB", colombia: 19.8, latam: 21.7, ocde: 33.9 },
      { que: "Renta de las personas", unidad: "% de lo que se recauda", colombia: 7.5, latam: 9.6, ocde: 24.0 },
      { que: "Renta de las empresas", unidad: "% de lo que se recauda", colombia: 27.1, latam: 17.4, ocde: 11.4 },
      { que: "IVA", unidad: "% de lo que se recauda", colombia: 28.2, latam: 28.9, ocde: 20.4 },
    ],
    fuente: "OCDE, Revenue Statistics 2026 (10-dic-2026) y Revenue Statistics in Latin America and the Caribbean 2026, con la CEPAL (mayo de 2026); datos de 2024",
  };

  const API = { TRAMITE, NOMBRE_CORTO, ANUNCIO_CORTO, PASAJE, pasajes, diasDeTrabajo, pasos, PREGUNTAS, OTROS_PAISES };
  if (typeof module === "object" && module.exports) module.exports = API;
  else raiz.Relato = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
