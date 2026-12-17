/* Calculadora de la reforma: modelo y fuentes. Funciones puras, sin nada de la página.
   Lo usan index.html (window.Calculo) y prueba.js (Node: node difusion/2026-12-08-calculadora/prueba.js).

   Es el mismo modelo de los scripts del proyecto, pasado a JavaScript:
   - empleado: analisis/tablas/juego-nomina-datos.py (13 pagos; el tope para declarar se mide con sueldo × 14,12)
     sobre analisis/tablas/ponencia-clases-calculo.py;
   - contratista: analisis/tablas/contratista-ponencia-calculo.py (12 pagos; IBC del 40 %);
   - hijos o personas a cargo: la cuenta de la ficha de difusion/2026-12-02-sueldo-con-hijos.
   Lo nuevo frente a esos scripts: el tope de cotización de 25 mínimos, el límite del 40 % de las rentas exentas
   y deducciones (no cambia ninguna cifra de las personas tipo) y la condición de 720 UVT del art. 66.

   "reforma" = texto aprobado en primer debate por las comisiones económicas (3 y 4-dic-2026), publicado por la Cámara
   el 11-dic. Los artículos y páginas son los de ese texto (escaneado: se leyó con OCR y cada cifra se revisó en la
   página; cotejo con la ponencia del 2-dic en fuentes.md, F53). Todo lo que está en ese texto cuenta como aprobado
   (decisión del 14-dic, también el SOAT y el ACPM, que el Gobierno anunció quitar). Si algo vuelve a quedar por
   confirmar, el modelo lo calcula aparte (anualPorConfirmar).
   Todo en pesos de 2026: UVT = $52.374; salario mínimo = $1.750.905. */
(function (raiz) {
  "use strict";

  const UVT = 52374, SM = 1750905;
  const HOY = "hoy", REF = "reforma";

  // ---------- Renta de personas ----------
  // [desde (UVT), tarifa marginal, impuesto fijo (UVT)]. Hoy: ET arts. 241 y 383 (analisis/tablas/et-vigente-241-383.md).
  // Reforma: arts. 61 (p. 55) y 65 (p. 56).
  const T241 = {
    hoy: [[1090, .19, 0], [1700, .28, 116], [4100, .33, 788], [8670, .35, 2296], [18970, .37, 5901], [31000, .39, 10352]],
    reforma: [[720, .09, 0], [1090, .19, 33], [1700, .28, 149], [4100, .33, 821], [8670, .39, 2329]],
  };
  const T383 = {
    hoy: [[95, .19, 0], [150, .28, 10], [360, .33, 69], [640, .35, 162], [945, .37, 268], [2300, .39, 770]],
    reforma: [[65, .09, 0], [95, .19, 3], [150, .28, 13], [360, .33, 72], [640, .39, 164]],
  };
  const TOPE_EXENTA = { hoy: 790, reforma: 630 };      // renta exenta del 25 %: ET 206 num. 10; art. 60
  const LIMITE_GLOBAL = { hoy: 1340, reforma: 1180 };  // exentas + deducciones, y 40 %: ET 336 num. 3; art. 64
  const TOPE_DECLARA = { hoy: 1400, reforma: 1040 };   // ingresos brutos: ET 592 num. 1; art. 66 (p. 57)
  const RENTA_DECLARA_REFORMA = 720;                   // art. 66: también declara quien pase de 720 UVT de renta gravable
  const PAGOS_PARA_TOPE = 14.12;  // empleado: 12 sueldos + prima + cesantías + intereses (ET 27 num. 3; consejo, veto 1)
  const DEPENDIENTES_10 = { mes: 32, ano: 384 };       // ET 387: 10 % del ingreso laboral, hasta 32 UVT al mes (sigue)
  const UVT_POR_DEPENDIENTE = 72, MAX_DEPENDIENTES_72 = 4;  // ET 336 num. 3 inc. 2; art. 161 num. 1 lo deroga

  // ---------- Salud y pensión ----------
  // [hasta (salarios mínimos), tarifa]. Art. 31 (pp. 34-35). Hoy: 4 % el empleado (Ley 100, art. 204); 12,5 % el independiente.
  const SALUD_EMPLEADO = [[2, .04], [3, .045], [4, .05], [5, .06], [10, .07], [15, .08], [20, .085], [25, .09]];
  const SALUD_INDEPENDIENTE = [[2, .125], [4, .13], [5, .135], [10, .14], [15, .145], [20, .15], [25, .155]];
  const PENSION = { empleado: .04, independiente: .16 };
  const FONDO_SOLIDARIDAD = .01;  // desde 4 mínimos (el 1 % de los scripts; desde 16 mínimos es algo más: cuenta aproximada)
  const TOPE_COTIZACION = 25;     // salarios mínimos
  const IBC_INDEPENDIENTE = .40;  // exposición, p. 56; regla vigente en 2026 (Asuntos Legales, 3-ago-2026)

  // ---------- Subsidio de la caja (cuota monetaria) ----------
  // Hoy: hasta 4 mínimos y hogar hasta 6 (Ley 789 de 2002, art. 3). Reforma, desde 2027: 2 y 3 (art. 37, p. 38).
  const CUOTA = { hoy: { sueldo: 4, hogar: 6 }, reforma: { sueldo: 2, hogar: 3 } };
  const CUOTA_POR_PERSONA = 73100;  // Colsubsidio, 2026; otras cajas, entre $53.000 y $86.000 (El Universal, 16-feb-2026)

  // ---------- Lo que se compra ----------
  const IVA = .19;
  const TOPE_PORTATIL = 50 * UVT;   // $2.618.700: ET 424 num. 5, derogado por el art. 161 num. 4 lit. a (p. 150)
  const TOPE_CELULAR = 22 * UVT;    // $1.152.228: ET 424 num. 6, ídem
  const TOPE_BOLETA = 4 * UVT;      // $209.496: art. 56 num. 18 (p. 52)
  const GASOLINA_POR_GALON = 0.19 * 9755.76 + 0.05 * 1032.08 - 0.05 * 9755.76;  // $1.417,41: analisis/tablas/iva-gasolina-calculo.py
  // ACPM: el art. 22 lleva su precio al internacional en 18 meses (1/18 de la brecha cada mes, de marzo de 2027 a
  // septiembre de 2028). Con la brecha de hoy: unos $8.000 por galón (Amylkar Acosta, La FM, 2-dic); ANIF, $8.400.
  const ACPM_POR_GALON = 8000;
  // SOAT de un año a tarifas de 2026 (Fasecolda); sin rebaja: cálculo propio de difusion/2026-12-02-soat-sin-rebaja.
  const SOAT = {
    no: null,
    ciclomotor: { nombre: "ciclomotor", hoy: 124100, reforma: 245800 },
    "menos-100": { nombre: "moto de menos de 100 c.c.", hoy: 256200, reforma: 510000 },
    "100-200": { nombre: "moto de 100 a 200 c.c.", hoy: 343300, reforma: 684200 },
    "mas-200": { nombre: "moto de más de 200 c.c.", hoy: 761400, reforma: 761400 },
  };

  // ---------- Cosas de todos los días (vuelta 11, 15-dic; artículos y páginas del texto aprobado en primer debate) ----------
  // Cerveza: componente específico nuevo del impuesto al consumo, $40 por grado alcoholimétrico en 330 c.c. (art. 46, p. 43),
  // además del 48 % de hoy, que sigue igual. Una cerveza de 330 ml a 4 grados: $160.
  const CERVEZA = { porGrado: 40, grados: 4 };
  const POR_CERVEZA = CERVEZA.porGrado * CERVEZA.grados;
  // Trago: licores, vinos y aperitivos pasan del IVA del 5 % (ET 468-1, num. 2) a la tarifa general (art. 40, p. 37); los
  // artesanales y de trapiche siguen en 5 % (p. 38). Si el IVA pasa completo al precio: 1,19 / 1,05 = 13,3 % más.
  const IVA_TRAGO = { hoy: .05, reforma: .19 };
  const ALZA_TRAGO = (1 + IVA_TRAGO.reforma) / (1 + IVA_TRAGO.hoy) - 1;
  // Cigarrillo: componente específico por cajetilla de 20. Hoy, $4.446 (2026; Ministerio de Hacienda, certificación 004 del
  // 11-dic-2025, vía CR Consultores); con la reforma, $9.500 desde que sea ley (art. 44, p. 40). El 10 % sobre el precio
  // sigue igual. Ojo: el proyecto de tabaco (PL 243 de 2026 Senado), conciliado el 1-dic, lo deja en $6.500 más 12 %.
  const CAJETILLA = { hoy: 4446, reforma: 9500 };
  // Airbnb y parecidos: impuesto nuevo (INCAT) del 16 % sobre el precio total, si quien arrienda es una persona que no
  // cobra IVA (art. 76, p. 63; ET 512-23 nuevo). Desde el 1-ene-2027.
  const INCAT = .16;
  // Carro nuevo: impuesto al consumo de 8 % a 10 % para los de hasta 30.000 dólares FOB y las motos de más de 200 c.c.
  // (art. 72, p. 63; ET 512-3); los de más, de 16 % a 18 % (art. 73). Se cobra sobre el precio sin IVA ni ese impuesto.
  // La cuenta usa la tarifa de 8 %: el precio final lleva 19 % + 8 %.
  const INC_CARRO = { hoy: .08, reforma: .10 };
  const ALZA_CARRO = (INC_CARRO.reforma - INC_CARRO.hoy) / (1 + IVA + INC_CARRO.hoy);
  // Rebajas. Veterinario: consulta, urgencias, esterilización, vacunas y desparasitación de perros y gatos salen del IVA
  // (art. 56, par. 3, p. 52); hoy pagan 19 %. Bicicleta, bici eléctrica o moto eléctrica: sin IVA hasta 500 UVT (art. 50,
  // num. 17, p. 48); hoy, sin IVA hasta 50 UVT y 5 % encima (ET 424 num. 17 y 468-1, partidas 87.11 y 87.12).
  const TOPE_BICI = { hoy: 50 * UVT, reforma: 500 * UVT };
  const IVA_BICI = .05;
  // Luz (vuelta 14): contribución nueva del art. 76 de la ponencia para segundo debate (radicada el 14-dic, pp. 94-96 del PDF):
  // $11,85 (generación) + $1,97 (transmisión) + $9,63 (distribución) + $5,55 (comercialización) por kWh, desde el 1-jul-2027,
  // que la CREG pasa a la tarifa. No está en el texto aprobado en primer debate: va "por confirmar" y no suma al total.
  // La cuenta es antes de subsidios y contribuciones de estrato.
  const LUZ_POR_KWH = 11.85 + 1.97 + 9.63 + 5.55;   // $29

  // ---------- Negocios del régimen simple (vuelta 16, 16-dic) ----------
  // Hoy: ET art. 908 (Ley 2277 de 2022, art. 44; texto/et-vigente/pr036.md). Reforma: art. 83 del texto aprobado en primer debate
  // (pp. 70-71), igual en el art. 84 de la ponencia para segundo debate (pp. 105-106 del PDF); las dos tablas se leyeron en la
  // imagen escaneada. [hasta (UVT de ingresos brutos del año, sin llegar), tarifa]. La tarifa del rango se cobra sobre todos los
  // ingresos brutos del año (ET 904), no por tramos, e incluye el ICA del municipio. El régimen llega hasta 100.000 UVT hoy y
  // hasta 130.000 con la reforma (art. 81). La cuenta no incluye el IVA ni el impuesto al consumo que el negocio cobre.
  const SIMPLE = {
    tienda: { nombre: "Tienda, minimercado o peluquería", corto: "Tienda",
      hoy: [[6000, .012], [15000, .028], [30000, .044], [100000, .056]],
      reforma: [[6000, .020], [15000, .028], [30000, .081], [100000, .116], [130000, .148]] },
    comercio: { nombre: "Comercio, taller u oficio", corto: "Comercio o taller",
      hoy: [[6000, .016], [15000, .020], [30000, .035], [100000, .045]],
      reforma: [[6000, .018], [15000, .022], [30000, .039], [100000, .054], [130000, .066]] },
    comidas: { nombre: "Restaurante, comidas o transporte", corto: "Comidas o transporte",
      hoy: [[6000, .031], [15000, .034], [30000, .040], [100000, .045]],
      reforma: [[6000, .034], [15000, .038], [30000, .055], [100000, .070], [130000, .082]] },
    profesional: { nombre: "Servicios profesionales o consultoría", corto: "Servicios profesionales",
      hoy: [[6000, .059], [15000, .073], [30000, .120], [100000, .145]],
      reforma: [[6000, .059], [15000, .073], [30000, .120], [100000, .145], [130000, .160]] },
  };
  // Tarifa de quien vende "ventasAno" pesos en el año; null si con esas ventas no puede estar en el régimen.
  function tarifaSimple(actividad, ventasAno, escenario) {
    const g = SIMPLE[actividad] || SIMPLE.tienda, u = ventasAno / UVT;
    for (const [hasta, tarifa] of g[escenario === REF ? "reforma" : "hoy"]) if (u < hasta) return tarifa;
    return null;
  }

  // ---------- Los más ricos (cifras fijas, con su fuente en FUENTES) ----------
  const RICOS = {
    umbralPatrimonio: 72000 * UVT,               // $3.770.928.000
    contribuyentesPatrimonio: 34229,             // 2025, DIAN vía La República (18-ago-2026)
    promedioPatrimonio: [27.09e6, 35.65e6],      // cálculo propio: analisis/tablas/patrimonio-calculo.py
    umbralDividendos: 300 * UVT,                 // $15.712.200
    ejemploDividendos: { patrimonio: 20000e6, dividendos: 2000e6, menos: 270.59e6, menosConEmpresa: 132.13e6 },
    umbralGrandesEmpresas: 38000 * UVT,          // $1.990.212.000
    umbralBancos: 120000 * UVT,                  // $6.284.880.000
    sueldoAlto39: { reforma: 8670 * UVT, hoy: 31000 * UVT },
    // MinHacienda con datos de la DIAN, año gravable 2024: Decreto Legislativo 173 de 2026, considerandos y Gráfico 2.
    tetFinancieras: 18.0, tetPromedioEmpresas: 28.0, tetEmpresasMasRicas: 21.3,
    empresasMasRicas: { porcentajeEmpresas: 0.2, porcentajePatrimonio: 54.6 },
  };

  function tabla(base, tramos) {
    for (let i = tramos.length - 1; i >= 0; i--) {
      const [desde, tarifa, fijo] = tramos[i];
      if (base > desde) return (base - desde) * tarifa + fijo;
    }
    return 0;
  }

  // ---------- Los más ricos: el simulador de la página (patrimonio y dividendos de una persona) ----------
  // La misma cuenta de analisis/tablas/ponencia-clases-calculo.py, sección 2 (de ahí sale RICOS.ejemploDividendos).
  // Patrimonio: ley vigente para 2027 (ET art. 296-3, parágrafo): 0,5 % de 72.000 a 122.000 UVT y 1 % después; la tarifa
  // del 1,5 % solo rige hasta 2026. La reforma lo deroga desde 2027 (art. 161). El patrimonio se toma como base gravable.
  // Dividendos de utilidades que ya pagaron renta en la empresa (persona residente, sin otros ingresos): hoy suman a la
  // tabla del art. 241 con un descuento del 19 % sobre lo que pase de 1.090 UVT (ET arts. 242 y 254-1); con la reforma,
  // 0 % hasta 300 UVT y 10 % sobre el resto (art. 62), sin ese descuento (art. 161).
  function impuestoPatrimonio(p) {
    const u = p / UVT;
    if (u <= 72000) return 0;
    return ((Math.min(u, 122000) - 72000) * .005 + Math.max(0, u - 122000) * .01) * UVT;
  }
  function impuestoDividendos(d, escenario) {
    const u = d / UVT;
    if (escenario === REF) return Math.max(0, u - 300) * .10 * UVT;
    return Math.max(0, tabla(u, T241.hoy) - .19 * Math.max(0, u - 1090)) * UVT;
  }
  // Lo que la reforma le deja de cobrar a quien tiene ese patrimonio y recibe esos dividendos en el año.
  // menosDividendos puede ser negativo: a quien recibe dividendos medianos la reforma le cobra algo más que hoy.
  function ricos(patrimonio, dividendos) {
    const patrimonioHoy = impuestoPatrimonio(patrimonio);
    const dividendosHoy = impuestoDividendos(dividendos, HOY), dividendosRef = impuestoDividendos(dividendos, REF);
    const menosDividendos = dividendosHoy - dividendosRef;
    return { patrimonioHoy, dividendosHoy, dividendosRef, menosPatrimonio: patrimonioHoy, menosDividendos, menos: patrimonioHoy + menosDividendos };
  }

  function tramo(lista, n) {
    for (const [tope, tarifa] of lista) if (n <= tope) return tarifa;
    return lista[lista.length - 1][1];
  }

  // Salud de la reforma si el porcentaje de cada tramo se cobrara solo sobre la parte del sueldo de ese tramo
  // (la otra lectura del art. 31, hallazgo 42). Solo para la nota: la cuenta usa la lectura literal.
  function saludPorTramos(x) {
    const base = Math.min(x, TOPE_COTIZACION * SM);
    let total = 0, desde = 0;
    for (const [tope, tarifa] of SALUD_EMPLEADO) {
      const hasta = tope * SM;
      if (base > desde) total += (Math.min(base, hasta) - desde) * tarifa;
      desde = hasta;
    }
    return total;
  }

  // Renta de quien declara (impuesto del año) y de quien no (retención de 12 meses), con lo que se resta antes.
  function depurar({ e, anual, aportesAno, laboralAno, mensual, aportesMes, laboralMes, dependientes, quita72 }) {
    const sub = anual - aportesAno;
    const dep = dependientes > 0 ? Math.min(.10 * laboralAno, DEPENDIENTES_10.ano * UVT) : 0;
    const exenta = Math.min(.25 * (sub - dep), TOPE_EXENTA[e] * UVT);
    const restas = Math.min(dep + exenta, .40 * sub, LIMITE_GLOBAL[e] * UVT);
    const dep72 = quita72 ? 0 : Math.min(dependientes, MAX_DEPENDIENTES_72) * UVT_POR_DEPENDIENTE * UVT;
    const baseAno = Math.max(0, sub - restas - dep72);

    const subM = mensual - aportesMes;
    const depM = dependientes > 0 ? Math.min(.10 * laboralMes, DEPENDIENTES_10.mes * UVT) : 0;
    const exentaM = Math.min(.25 * (subM - depM), TOPE_EXENTA[e] / 12 * UVT);
    const restasM = Math.min(depM + exentaM, .40 * subM, LIMITE_GLOBAL[e] / 12 * UVT);
    const baseMes = Math.max(0, subM - restasM);

    return {
      baseAnoUVT: baseAno / UVT,
      siDeclara: tabla(baseAno / UVT, T241[e]) * UVT,
      siNoDeclara: 12 * tabla(baseMes / UVT, T383[e]) * UVT,
    };
  }

  // Empleado con contrato: 12 sueldos y prima; la prima no paga salud ni pensión, pero es ingreso para renta.
  // op.apps: lo que entra al mes por apps (conducir o repartir), aparte del sueldo. Cuenta para el tope de declarar y para
  // la renta de quien declara, como renta de trabajo (con el 25 % exento); no tiene retención ni aportes en esta cuenta.
  function empleado(x, e, op = {}) {
    const dependientes = op.dependientes || 0, apps = Math.max(0, op.apps || 0);
    const quita72 = e === REF && op.quita72 !== false;
    const base = Math.min(x, TOPE_COTIZACION * SM);
    const tasa = e === HOY ? .04 : tramo(SALUD_EMPLEADO, x / SM);
    const salud = base * tasa;
    const aportes = salud + base * PENSION.empleado + (x >= 4 * SM ? base * FONDO_SOLIDARIDAD : 0);
    const r = depurar({ e, anual: 13 * x + 12 * apps, aportesAno: 12 * aportes, laboralAno: 13 * x,
                        mensual: x, aportesMes: aportes, laboralMes: x, dependientes, quita72 });
    const ingresosTope = PAGOS_PARA_TOPE * x + 12 * apps;
    const porIngresos = ingresosTope >= TOPE_DECLARA[e] * UVT;
    const porRenta = e === REF && r.baseAnoUVT > RENTA_DECLARA_REFORMA;
    return { tasa, salud, aportes, ingresosTope, declara: porIngresos || porRenta, porIngresos, porRenta, ...r,
             renta: porIngresos || porRenta ? r.siDeclara : r.siNoDeclara };
  }

  // Contratista o independiente: 12 pagos, sin prima; cotiza sobre el 40 % (mínimo 1 salario mínimo).
  function independiente(x, e) {
    const ibc = Math.min(Math.max(IBC_INDEPENDIENTE * x, SM), TOPE_COTIZACION * SM);
    const tasa = e === HOY ? .125 : tramo(SALUD_INDEPENDIENTE, ibc / SM);
    const salud = ibc * tasa;
    const aportes = ibc * (tasa + PENSION.independiente + (ibc >= 4 * SM ? FONDO_SOLIDARIDAD : 0));
    const r = depurar({ e, anual: 12 * x, aportesAno: 12 * aportes, laboralAno: 0,
                        mensual: x, aportesMes: aportes, laboralMes: 0, dependientes: 0, quita72: true });
    const ingresosTope = 12 * x;
    const porIngresos = ingresosTope >= TOPE_DECLARA[e] * UVT;
    const porRenta = e === REF && r.baseAnoUVT > RENTA_DECLARA_REFORMA;
    return { tasa, salud, aportes, ibc, ingresosTope, declara: porIngresos || porRenta, porIngresos, porRenta, ...r,
             renta: porIngresos || porRenta ? r.siDeclara : r.siNoDeclara };
  }

  // Renta con la reforma. Hasta el 14-dic había un rango: el tope para declarar y la derogación de las 72 UVT por
  // persona a cargo estaban por confirmar. El texto aprobado en primer debate trae los dos (arts. 66 y 161 num. 1),
  // así que la renta es una sola cifra. Se dejan min, max y las dos marcas por si una votación vuelve a abrir el rango.
  function rentaConEscenarios(tipo, x, op) {
    const f = tipo === "empleado" ? empleado : independiente;
    const hoy = f(x, HOY, op);
    const texto = f(x, REF, { ...op, quita72: true });
    return { hoy, texto, min: texto.renta, max: texto.renta, dependeDelTope: false, depende72: false };
  }

  // Subsidio de la caja que se recibe al mes.
  function cuotaMonetaria(x, e, personas, pareja, valor) {
    const c = CUOTA[e];
    return personas > 0 && x <= c.sueldo * SM && x + pareja <= c.hogar * SM ? personas * valor : 0;
  }

  /* Cuenta completa. entrada = { tipo: "empleado" | "independiente" | "informal" | "negocio" | "ninguno", sueldo, personas, pareja,
     cuota, moto, portatil, celular, boletas, comprasEEUU, comprasChina, galones, acpm, apps (al mes, solo empleado),
     cervezas y cajetillas (a la semana), trago (al mes), airbnb y veterinario (al año), carro y bici (precio) }. Cada línea trae su estado:
     "aprobado" (está en el texto aprobado en primer debate), "confirmar" (hoy ninguna) u "hoy" (no cambia). Las cifras van al año.
     Informal y "ninguno": sin salud ni renta (no cotizan ni declaran en esta cuenta); solo cuenta lo que compran.
     "negocio" (vuelta 16): un negocio del régimen simple; ventas (al mes) y actividad (tienda, comercio, comidas o profesional).
     El régimen simple reemplaza la renta del negocio; los aportes a salud y pensión del dueño no entran en esta cuenta. */
  function calcular(entrada) {
    const t = entrada.tipo, x = Math.max(0, entrada.sueldo || 0);
    const lineas = [];
    let renta = null, declarar = null;

    if ((t === "empleado" || t === "independiente") && x > 0) {
      const op = { dependientes: t === "empleado" ? entrada.personas || 0 : 0, apps: t === "empleado" ? entrada.apps || 0 : 0 };
      renta = rentaConEscenarios(t, x, op);
      const sHoy = renta.hoy.salud, sRef = renta.texto.salud;
      lineas.push({ id: "salud", fuente: t === "empleado" ? "salud_emp" : "salud_ind", estado: "aprobado", periodo: "mes",
                    hoy: sHoy, reforma: sRef, tasaHoy: renta.hoy.tasa, tasaRef: renta.texto.tasa,
                    porTramos: t === "empleado" ? saludPorTramos(x) - sHoy : null,
                    anualAprobado: 12 * (sRef - sHoy), anualPorConfirmar: 0 });
      lineas.push({ id: "renta", fuente: "renta", estado: renta.max > renta.min ? "mixto" : "aprobado", periodo: "año",
                    hoy: renta.hoy.renta, reforma: renta.texto.renta, min: renta.min, max: renta.max, apps: op.apps,
                    dependeDelTope: renta.dependeDelTope, depende72: renta.depende72,
                    anualAprobado: renta.min - renta.hoy.renta, anualPorConfirmar: renta.max - renta.min });
      declarar = { hoy: renta.hoy.declara, reforma: renta.texto.declara, porRenta: renta.texto.porRenta && !renta.texto.porIngresos,
                   ingresosTope: renta.texto.ingresosTope, dependeDelTope: renta.dependeDelTope,
                   topeHoy: TOPE_DECLARA.hoy * UVT, topeRef: TOPE_DECLARA.reforma * UVT };
      if (t === "empleado" && (entrada.personas || 0) > 0) {
        const valor = entrada.cuota > 0 ? entrada.cuota : CUOTA_POR_PERSONA;
        const pareja = Math.max(0, entrada.pareja || 0);
        const cHoy = cuotaMonetaria(x, HOY, entrada.personas, pareja, valor);
        const cRef = cuotaMonetaria(x, REF, entrada.personas, pareja, valor);
        // Vuelta 16: el Senado quitó el art. 37 el 16-dic; falta la Cámara. Pasa a "por confirmar".
        lineas.push({ id: "cuota", fuente: "cuota", estado: "confirmar", periodo: "mes", hoy: cHoy, reforma: cRef,
                      anualAprobado: 0, anualPorConfirmar: 12 * (cHoy - cRef) });
      }
    }

    // Negocio del régimen simple (vuelta 16): art. 83 del texto aprobado (art. 84 de la ponencia, igual).
    if (t === "negocio" && entrada.ventas > 0) {
      const actividad = SIMPLE[entrada.actividad] ? entrada.actividad : "tienda", ano = 12 * entrada.ventas;
      const tasaHoy = tarifaSimple(actividad, ano, HOY), tasaRef = tarifaSimple(actividad, ano, REF);
      const comparable = tasaHoy !== null && tasaRef !== null;
      lineas.push({ id: "simple", fuente: "simple", estado: "aprobado", periodo: "año", actividad, ventas: entrada.ventas, ventasAno: ano,
                    tasaHoy, tasaRef, hoy: comparable ? ano * tasaHoy : 0, reforma: comparable ? ano * tasaRef : 0,
                    anualAprobado: comparable ? ano * (tasaRef - tasaHoy) : 0, anualPorConfirmar: 0 });
    }

    const moto = SOAT[entrada.moto];
    // Art. 20 del texto aprobado. El Gobierno anunció el 9-dic que lo quita, pero sigue en el texto: cuenta como
    // aprobado desde el 14-dic (decisión del equipo); el anuncio va como nota del trámite (relato.js, TRAMITE).
    // Vuelta 16: las dos plenarias quitaron el art. 20 el 16-dic (prensa; falta el texto oficial). No suma: queda el renglón
    // para explicarlo, con lo que habría costado en "habria".
    if (moto) lineas.push({ id: "soat", fuente: "soat", estado: "cayo", periodo: "año", nombre: moto.nombre,
                            hoy: moto.hoy, reforma: moto.hoy, habria: moto.reforma - moto.hoy,
                            anualAprobado: 0, anualPorConfirmar: 0 });

    const aparato = (id, precio, tope) => {
      if (!(precio > 0)) return;
      const cambia = precio <= tope;
      lineas.push({ id, fuente: "iva_aparatos", estado: "aprobado", periodo: "una vez", precio, tope, cambia,
                    hoy: 0, reforma: cambia ? IVA * precio : 0,
                    anualAprobado: cambia ? IVA * precio : 0, anualPorConfirmar: 0 });
    };
    aparato("portatil", entrada.portatil, TOPE_PORTATIL);
    aparato("celular", entrada.celular, TOPE_CELULAR);

    if (entrada.boletas > 0) lineas.push({ id: "boletas", fuente: "iva_boletas", estado: "aprobado", periodo: "año",
                                           gasto: entrada.boletas, hoy: 0, reforma: IVA * entrada.boletas,
                                           anualAprobado: IVA * entrada.boletas, anualPorConfirmar: 0 });
    // 14-dic: el texto aprobado deroga el literal j del ET 428 (art. 161 num. 4 lit. a): pasa a aprobado.
    if (entrada.comprasEEUU > 0) lineas.push({ id: "compras", fuente: "iva_compras", estado: "aprobado", periodo: "año",
                                               gasto: entrada.comprasEEUU, hoy: 0, reforma: IVA * entrada.comprasEEUU,
                                               anualAprobado: IVA * entrada.comprasEEUU, anualPorConfirmar: 0 });
    // Shein, Temu, AliExpress: llegan de China, que no tiene tratado con Colombia; ya pagan IVA hoy y no cambia.
    if (entrada.comprasChina > 0) lineas.push({ id: "china", fuente: "iva_china", estado: "hoy", periodo: "año",
                                                gasto: entrada.comprasChina, hoy: IVA * entrada.comprasChina,
                                                reforma: IVA * entrada.comprasChina, anualAprobado: 0, anualPorConfirmar: 0 });
    if (entrada.galones > 0) {
      const ano = 12 * entrada.galones * GASOLINA_POR_GALON;
      // 14-dic: está en el texto aprobado (art. 53): pasa a aprobado.
      lineas.push({ id: "gasolina", fuente: "gasolina", estado: "aprobado", periodo: "año", galones: entrada.galones,
                    hoy: 0, reforma: ano, anualAprobado: ano, anualPorConfirmar: 0 });
    }

    // ACPM: art. 22 del texto aprobado. Como el SOAT: el Gobierno anunció que lo quita, pero cuenta como aprobado (14-dic).
    if (entrada.acpm > 0) {
      const ano = 12 * entrada.acpm * ACPM_POR_GALON;
      // Vuelta 16: el Senado quitó los arts. 22 y 23 el 16-dic; falta la Cámara (si lo deja, va a conciliación). Por confirmar.
      lineas.push({ id: "acpm", fuente: "acpm", estado: "confirmar", periodo: "año", galones: entrada.acpm,
                    hoy: 0, reforma: ano, anualAprobado: 0, anualPorConfirmar: ano });
    }

    // Recibo de la luz: está en la ponencia que se vota, no en el texto aprobado. Por confirmar (vuelta 14).
    if (entrada.luz > 0) {
      const ano = 12 * entrada.luz * LUZ_POR_KWH;
      lineas.push({ id: "luz", fuente: "luz", estado: "confirmar", periodo: "año", kwh: entrada.luz,
                    hoy: 0, reforma: ano, anualAprobado: 0, anualPorConfirmar: ano });
    }

    // Cosas de todos los días (vuelta 11). Cada una: lo que se paga de más al año (o "una vez", el carro).
    const linea = (id, datos, ano) => lineas.push({ id, fuente: id, estado: "aprobado", periodo: "año", hoy: 0, reforma: ano,
                                                     anualAprobado: ano, anualPorConfirmar: 0, ...datos });
    if (entrada.cervezas > 0) linea("cerveza", { cantidad: entrada.cervezas, porUnidad: POR_CERVEZA }, 52 * entrada.cervezas * POR_CERVEZA);
    if (entrada.trago > 0) linea("trago", { gasto: entrada.trago }, 12 * entrada.trago * ALZA_TRAGO);
    if (entrada.cajetillas > 0) linea("cigarrillo", { cantidad: entrada.cajetillas, porUnidad: CAJETILLA.reforma - CAJETILLA.hoy },
                                      52 * entrada.cajetillas * (CAJETILLA.reforma - CAJETILLA.hoy));
    if (entrada.airbnb > 0) linea("airbnb", { gasto: entrada.airbnb }, INCAT * entrada.airbnb);
    if (entrada.carro > 0) linea("carro", { precio: entrada.carro, periodo: "una vez" }, ALZA_CARRO * entrada.carro);
    // Rebajas: van con signo menos (la reforma cobra menos que hoy).
    if (entrada.veterinario > 0) {
      const iva = entrada.veterinario * IVA / (1 + IVA);
      lineas.push({ id: "veterinario", fuente: "veterinario", estado: "aprobado", periodo: "año", gasto: entrada.veterinario, rebaja: true,
                    hoy: iva, reforma: 0, anualAprobado: -iva, anualPorConfirmar: 0 });
    }
    if (entrada.bici > 0) {
      const p = entrada.bici, cambia = p > TOPE_BICI.hoy && p <= TOPE_BICI.reforma, iva = cambia ? p * IVA_BICI / (1 + IVA_BICI) : 0;
      lineas.push({ id: "bici", fuente: "bici", estado: "aprobado", periodo: "una vez", precio: p, cambia, rebaja: true,
                    hoy: iva, reforma: 0, anualAprobado: -iva, anualPorConfirmar: 0 });
    }

    const suma = k => lineas.reduce((s, l) => s + l[k], 0);
    const mensual = lineas.filter(l => l.id === "salud" || l.id === "renta" || l.id === "cuota");
    return {
      lineas, renta, declarar,
      ano: { aprobado: suma("anualAprobado"), porConfirmar: suma("anualPorConfirmar"),
             cobra: lineas.reduce((s, l) => s + Math.max(0, l.anualAprobado), 0),
             rebaja: -lineas.reduce((s, l) => s + Math.min(0, l.anualAprobado), 0) },
      mes: { aprobado: mensual.reduce((s, l) => s + l.anualAprobado, 0) / 12,
             porConfirmar: mensual.reduce((s, l) => s + l.anualPorConfirmar, 0) / 12 },
      sueldoEnMinimos: x / SM,
    };
  }

  // De dónde sale cada cifra. estado: "aprobado" = está en el texto aprobado en primer debate (publicado el 11-dic y
  // cotejado el 14-dic); "cifra" = aprobado, con la cifra por confirmar (hoy ninguno); "confirmar" = por confirmar (hoy ninguno);
  // "hoy" = ley de hoy. Artículos y páginas: los del texto aprobado en primer debate (PDF de la Cámara, 152 páginas).
  const FUENTES = {
    salud_emp: { estado: "aprobado", titulo: "Salud del empleado",
      texto: `Artículo 31 de la reforma (texto aprobado en primer debate, p. 34): desde el 1 de enero de 2027, lo que te descuentan para salud es 4 % hasta 2 salarios mínimos; 4,5 % de 2 a 3; 5 % de 3 a 4; 6 % de 4 a 5; 7 % de 5 a 10; 8 % de 10 a 15; 8,5 % de 15 a 20 y 9 % de 20 a 25. Hoy es 4 % para todos (Ley 100, art. 204). La cuenta cobra el porcentaje sobre todo el sueldo, como lo dice el artículo; si se cobrara solo sobre la parte de cada tramo, el aumento sería menor (lo mostramos aparte).` },
    salud_ind: { estado: "aprobado", titulo: "Salud del contratista o independiente",
      texto: `Artículo 31 de la reforma (texto aprobado en primer debate, p. 35), tabla de independientes: el porcentaje se elige por tu ingreso base de cotización, que es el 40 % de lo que te pagan (nunca menos de un salario mínimo): 12,5 % hasta 2 mínimos; 13 % de 2 a 4; 13,5 % de 4 a 5; 14 % de 5 a 10; 14,5 % de 10 a 15; 15 % de 15 a 20 y 15,5 % de 20 a 25. Hoy, 12,5 %. Por eso, hasta unos $8,75 millones al mes, la salud del contratista no cambia.` },
    renta: { estado: "aprobado", titulo: "Renta",
      texto: `Tabla del artículo 61 de la reforma (texto aprobado en primer debate, p. 55): la renta empieza a cobrarse desde $37,7 millones al año después de descuentos, con 9 %, y sigue con 19, 28, 33 y 39 %. Hoy empieza en $57,1 millones, con 19 % (Estatuto Tributario, art. 241). La parte del sueldo que no paga renta (el 25 %) queda hasta $33 millones al año; hoy, hasta $41,4 millones (artículo 60, p. 54). La retención de cada mes cambia igual (artículo 65, p. 56). Quien declara paga el impuesto del año; quien no, lo que le retienen de los 12 sueldos. En la línea, el impuesto del año.` },
    tope: { estado: "aprobado", titulo: "Quién declara renta",
      texto: `El artículo 66 de la reforma (texto aprobado en primer debate, p. 57) baja el tope de ingresos para declarar de $73,3 millones al año a $54,5 millones (de 1.400 a 1.040 UVT) y hace declarar también a quien pase de $37,7 millones de renta después de descuentos (720 UVT). Para el tope cuentan el sueldo, la prima y las cesantías (Estatuto Tributario, arts. 27 y 206).` },
    dep72: { estado: "aprobado", titulo: "Descuento por hijos o personas a cargo",
      texto: `Hoy, quien declara puede restar $3,8 millones al año (72 UVT) por cada hijo o persona a cargo, hasta cuatro (Estatuto Tributario, art. 336, num. 3, inc. 2). El artículo 161 de la reforma (texto aprobado en primer debate, p. 150) lo quita. El otro descuento por personas a cargo, el del 10 % del sueldo (art. 387), sigue igual y la cuenta lo usa en los dos casos.` },
    cuota: { estado: "confirmar", titulo: "Subsidio de la caja por hijos (cuota monetaria)",
      texto: `Hoy lo reciben quienes ganan hasta 4 salarios mínimos ($7 millones) y cuyo hogar no pasa de 6 ($10,5 millones), si trabajan al menos 96 horas al mes (Ley 789 de 2002, art. 3). Desde 2027, el artículo 37 de la reforma (texto aprobado en primer debate, p. 38) lo deja para quienes ganan hasta 2 mínimos ($3,5 millones), con un hogar de hasta 3 ($5,3 millones). Lo que paga cambia por caja: Colsubsidio, $73.100 por persona en 2026; otras, entre $53.000 y $86.000 (El Universal, 16-feb-2026). El 16-dic el Senado quitó este artículo y los otros de las cajas (32 y 37 a 39), según la prensa; falta la Cámara. Si la Cámara lo deja, se decide en la conciliación. Por eso va por confirmar.` },
    soat: { estado: "cayo", titulo: "SOAT de moto",
      texto: `El artículo 20 de la reforma (texto aprobado en primer debate, p. 16) deja sin efecto las rebajas del SOAT pagadas con plata pública: la de las motos de hasta 200 c.c. es la mitad de la tarifa (Decreto 2497 de 2022). Las pólizas vigentes se respetan; se paga completo desde la siguiente renovación. Precios de un año a tarifas de 2026 (Fasecolda). La tarifa sin rebaja no está publicada: la calculamos doblando la tarifa y el aporte a la salud, por eso dice "unos". Las motos de más de 200 c.c. no tienen rebaja hoy y no cambian. El presidente Abelardo De La Espriella anunció el 9-dic en X que "el desmonte de los subsidios al diésel y al Soat no va" (El Tiempo y El Espectador, 9-dic), pero el artículo sigue igual en el texto aprobado que publicó la Cámara el 11-dic: para quitarlo hay que votarlo en las plenarias. La ponencia para segundo debate, radicada el 14-dic, lo deja igual (artículo 20, p. 41 del PDF). Las plenarias del Senado y de la Cámara votaron quitarlo el 16-dic (El Tiempo, El Espectador, Valora Analitik, Pulzo). Lo de la Cámara ya es oficial: está en el documento de proposiciones aprobadas en su plenaria del 16-dic, publicado el 17-dic; lo del Senado sale de la prensa. Como lo quitaron las dos, no va a conciliación: la rebaja de las motos sigue, y esta cuenta ya no lo suma.` },
    iva_aparatos: { estado: "aprobado", titulo: "IVA del portátil y del celular",
      texto: `El artículo 161 de la reforma (texto aprobado en primer debate, p. 150) quita, desde que sea ley, la regla que deja sin IVA los computadores de hasta $2.618.700 (50 UVT) y los celulares y tabletas de hasta $1.152.228 (22 UVT) (Estatuto Tributario, art. 424, nums. 5 y 6). Pasan al 19 %. La ponencia para segundo debate (14-dic) pone la fecha: desde el 1 de enero de 2027 (artículo 161, num. 4, p. 193 del PDF). Los que cuestan más ya pagan IVA hoy. Supuesto: el IVA nuevo pasa completo al precio.` },
    iva_boletas: { estado: "aprobado", titulo: "IVA de las boletas",
      texto: `Artículo 56 de la reforma (texto aprobado en primer debate, p. 52): las boletas de cine, conciertos, partidos y eventos siguen sin IVA solo hasta $209.496 (4 UVT); por encima, la boleta entera paga 19 %. Hoy, ninguna paga IVA. Supuesto: el IVA nuevo pasa completo al precio.` },
    iva_compras: { estado: "aprobado", titulo: "IVA de las compras por internet a Estados Unidos",
      texto: `El artículo 161 de la reforma (texto aprobado en primer debate, p. 150) quita el literal j del art. 428 del Estatuto Tributario, que deja sin IVA los envíos de hasta 200 dólares cuando un tratado obliga a no cobrarlo (el de Estados Unidos). Otro artículo nuevo, el 130 (pp. 123-124), pone a las plataformas a cobrar ese IVA al momento del pago. La ponencia para segundo debate (14-dic) lo deja desde el 1 de enero de 2027 (artículo 161, num. 4, p. 193 del PDF). Dice "unos" porque el IVA de una importación se cobra también sobre el envío.` },
    gasolina: { estado: "aprobado", titulo: "IVA de la gasolina",
      texto: `El artículo 53 de la reforma (texto aprobado en primer debate, pp. 49-50) saca la gasolina del IVA del 5 %: pasa al 19 %, y el alcohol que se le mezcla pasa de 0 % a 5 %. Son unos $1.417 más por galón: cálculo propio con la estructura de precios de la CREG (Circular 339 de 2026; galón a $15.886). Hay una excepción nueva: en Barrancabermeja, la gasolina y el ACPM quedan sin IVA en 2027 y 2028 (artículo 59, p. 54). Supuesto: el IVA nuevo pasa completo al precio.` },
    iva_cero: { estado: "aprobado", titulo: "¿Y la devolución del IVA?",
      texto: `Artículo 48 de la reforma (texto aprobado en primer debate, pp. 45-47): la devolución del IVA que existe hoy sigue, y se agrega un piloto, IVA Cero, para una muestra de personas en pobreza o vulnerabilidad: puede tardar 18 meses en arrancar y dura 12.` },
    patrimonio: { estado: "aprobado", titulo: "Impuesto al patrimonio",
      texto: `El artículo 161 de la reforma (texto aprobado en primer debate, p. 151) elimina el impuesto al patrimonio desde 2027. Lo pagan quienes tienen más de $3.771 millones en bienes, descontadas las deudas (72.000 UVT; Estatuto Tributario, art. 294-3). En 2025 lo pagaron 34.229 contribuyentes y dejó $1,22 billones (DIAN, vía La República, 18-ago-2026). Sin la tarifa del 1,5 %, que se vence en 2026, dejaría entre $0,93 y $1,22 billones al año: entre $27,1 y $35,6 millones por contribuyente, en promedio (cálculo propio, en pesos de 2025).` },
    dividendos: { estado: "aprobado", titulo: "Dividendos",
      texto: `Los dividendos son lo que las empresas les reparten a sus dueños. Artículo 62 de la reforma (texto aprobado en primer debate, p. 55): pagan 0 % hasta $15,7 millones al año (300 UVT) y 10 % sobre el resto; el artículo 161 quita el descuento de hoy (Estatuto Tributario, art. 254-1). Hoy se suman a la renta con un descuento del 19 %, así que los que más reciben pagan hasta 20 %. Ejemplo (cálculo propio): quien tiene $20.000 millones y recibe $2.000 millones al año en dividendos pagaría $270,6 millones menos al año entre patrimonio y dividendos; si su empresa paga los 5 puntos más de renta, entre los dos, $132 millones menos. A quien recibe dividendos medianos la reforma le puede cobrar algo más que hoy.` },
    ica: { estado: "aprobado", titulo: "Descuento del ICA y del 4 por mil",
      texto: `Artículo 77 de la reforma (texto aprobado en primer debate, p. 64): las empresas podrían restar directo de su impuesto de renta el 50 % de lo que pagan de impuesto de industria y comercio (ICA) y el 50 % del gravamen a los movimientos financieros (el 4 por mil). Los bancos y demás entidades financieras quedan por fuera. Hoy el ICA solo se resta como gasto y el 4 por mil, la mitad (Estatuto Tributario, art. 115, como lo dejó la Ley 2277 de 2022, que quitó el descuento del ICA). Restar del impuesto pesa más que restar como gasto: con la tarifa de 35 %, un peso de gasto baja el impuesto 35 centavos; un peso de descuento lo baja un peso. Como el ICA se cobra sobre lo que se vende, gana más la empresa que más vende. Costo: 0,20 % del PIB, unos $5 billones al año, según Banco de Bogotá, Investigaciones Económicas (4-dic-2026), citado en la ponencia negativa para segundo debate del representante Jorge Hernán Bastidas (14-dic, sección 2.6). Otra estimación privada citada allí, de Socialysis, da entre $7 y $15 billones. No hay cifra oficial y no encontramos el documento original del banco.` },
    empresas: { estado: "aprobado", titulo: "Grandes empresas",
      texto: `Artículo 78, parágrafo 8 de la reforma (texto aprobado en primer debate, p. 67): 5 puntos más de renta de 2027 a 2030 para las empresas con ganancias gravables de $1.990 millones o más al año (38.000 UVT).` },
    bancos: { estado: "aprobado", titulo: "Bancos y aseguradoras",
      texto: `Artículo 78, parágrafo 2 de la reforma (texto aprobado en primer debate, pp. 64-65): los bancos y aseguradoras con renta de $6.285 millones o más (120.000 UVT) seguirían pagando 40 % de 2027 a 2030. La ley de hoy les cobra 40 % hasta 2027 y 35 % desde 2028 (Estatuto Tributario, art. 240). Un punto de lo que deja esa sobretasa iría a vías secundarias y terciarias.` },
    bancos_efectiva: { estado: "dato", titulo: "Lo que pagan de verdad las empresas financieras",
      texto: `Ministerio de Hacienda, con datos de la DIAN: Decreto Legislativo 173 de 2026 (24-feb-2026), Gráfico 2, "Tasas efectivas de tributación (TET) del impuesto de renta por sector", año 2024. Las actividades financieras pagaron 18,0 %: el tercer sector que menos paga de doce. La industria pagó 26,3 % y la minería 29,2 %. El decreto lo dice así: "ocupando el tercer y cuarto lugar entre los sectores económicos con menor carga tributaria en 2024". La tasa efectiva es lo que pagan de verdad frente a lo que ganan, después de descuentos y beneficios; el decreto no publica la fórmula exacta. La tarifa de la ley para los bancos grandes es 40 % (Estatuto Tributario, art. 240). La cifra de 19,9 % para los bancos comerciales, que citan la ponencia alternativa y un exministro, no aparece en este gráfico, que junta a todo el sector.` },
    tet_empresas: { estado: "dato", titulo: "Las empresas más ricas pagan menos",
      texto: `Decreto Legislativo 173 de 2026, considerandos (Ministerio de Hacienda con datos de la DIAN, año 2024): "cerca del 0,2% de las personas jurídicas [...] poseían cerca del 54,6% del patrimonio líquido total", y "el percentil 100 de personas jurídicas tenían para este año, una TET de 21,3%", frente a "la TET promedio del total de personas jurídicas (28,0%)". Es decir: el 1 % de empresas con más patrimonio pagó de verdad 21,3 % de renta; el promedio de todas, 28 %.` },
    acpm: { estado: "confirmar", titulo: "Precio del ACPM",
      texto: `Artículo 22 de la reforma (texto aprobado en primer debate, pp. 16-22): la CREG fija el precio para que "refleje el precio internacional de referencia", y la diferencia se cierra en 18 meses, una parte igual cada mes, a más tardar desde el tercer mes después de que sea ley: si lo es en diciembre, de marzo de 2027 a septiembre de 2028. Hoy el galón cuesta en promedio $11.320 en las 13 ciudades principales (Ministerios de Minas y de Hacienda, vía Portafolio, 1-dic-2026). Cuánto sube depende del precio del petróleo: con la diferencia de hoy, unos $8.000 más por galón al final (Amylkar Acosta en La FM, 2-dic; ANIF calcula $8.400). Usamos la cifra baja, como si ya hubiera subido todo. No estaba en el primer texto del Gobierno; según las actas, el Gobierno se comprometió a presentar la propuesta (informe de ponencia, pp. 18 y 21). Sube también lo que pagan buses y camiones, y eso puede llegar a pasajes y comida: esa parte no la calculamos. El presidente Abelardo De La Espriella anunció el 9-dic en X que "el desmonte de los subsidios al diésel y al Soat no va" (El Tiempo y El Espectador, 9-dic), pero el artículo sigue en el texto aprobado que publicó la Cámara el 11-dic: para quitarlo hay que votarlo en las plenarias. La ponencia para segundo debate, radicada el 14-dic, lo deja igual (artículo 22, pp. 42-48 del PDF). El 16-dic el Senado quitó los artículos 22 y 23 con aval de los ponentes (Valora Analitik, El Espectador); la Cámara no los había votado. Si la Cámara los deja, se decide en la conciliación. Por eso va por confirmar.` },
    iva_china: { estado: "hoy", titulo: "Compras en Shein, Temu o AliExpress",
      texto: `Hoy, los envíos de hasta 200 dólares solo quedan sin IVA si un tratado de libre comercio obliga a no cobrarlo (Estatuto Tributario, art. 428, literal j, como lo dejó la Ley 2277 de 2022). Colombia no tiene tratado de libre comercio con China, así que las compras que llegan de allá ya pagan IVA de 19 % (lectura propia de la ley). El texto aprobado en primer debate trae dos artículos nuevos sobre estas compras. El 130 (pp. 123-124) pone a las plataformas a cobrar el IVA al momento del pago: es el mismo 19 % de hoy, cobrado antes. El 132 (p. 124) le permite al Gobierno, en los tres meses siguientes a que sea ley, quitarles el arancel de 0 % a los envíos de hasta 200 dólares que llegan de países sin tratado de comercio, como China: podría cobrarles arancel, pero la ley no dice cuánto, así que no lo calculamos. Si tu pedido sale de una bodega en Estados Unidos, cuenta como compra a Estados Unidos.` },
    informal: { estado: "hoy", titulo: "Si trabajas sin contrato ni planilla",
      texto: `Quien no cotiza a salud ni declara renta no ve en su sueldo los cambios de salud, renta y subsidio de la caja. La reforma le llega por lo que compra y usa: el IVA del portátil, el celular, las boletas, la gasolina y las compras a Estados Unidos, el SOAT de la moto y el ACPM.` },
    pocos_arriba: { estado: "dato", titulo: "Entre más arriba, menos pagan",
      texto: `Luis Jorge Garay y Jorge Enrique Espitia, "Distribución de beneficios tributarios y evasión en el impuesto sobre la renta a las personas naturales: un análisis complementario revisitado" (Sur, revista virtual; leído el 17-dic-2026), con los ingresos brutos declarados ante la DIAN en 2018 (año gravable 2017): el impuesto de renta frente a todo lo que les entra (ingreso bruto) "para el decil 10 equivale al 3.4%, para el 1 por ciento al 2.2%" y "apenas al 1.6%" para el 0,1 % (uno por mil) con más ingresos. Es la tarifa efectiva sobre el ingreso bruto, no la tarifa de la tabla. En 2017 los dividendos pagaban 0 %, 5 % o 10 % según el monto (Estatuto Tributario, art. 242, como lo dejó la Ley 1819 de 2016); la Ley 2277 de 2022 los pasó a la tabla general, con un descuento, y la reforma los vuelve a dejar en 10 %. Que arriba pesan los dividendos y el capital: DIAN, "Estadísticas de ingreso y riqueza en clave de género" (2024, año gravable 2021): el 0,01 % más rico tiene ingresos brutos promedio de $4.050 millones, de los cuales $1.064 millones son de capital, dividendos y participaciones (uno de cada cuatro pesos), y "una cuarta parte" del 0,1 % más rico vive de rentas de capital. Con la reforma, los dividendos pagan 10 % sobre lo que pase de 300 UVT (art. 61 de la ponencia para segundo debate, p. 83 del PDF); un sueldo, hasta 39 % (art. 61 del texto aprobado en primer debate, la tabla de renta).` },
    vigencias: { estado: "aprobado", titulo: "Qué vence y qué no",
      texto: `Ponencia mayoritaria para segundo debate (Cámara, 14-dic-2026), leída en el texto: art. 79 (pp. 98-101 del PDF), los bancos y aseguradoras "deberán liquidar cinco (5) puntos adicionales" durante "los periodos gravables 2027, 2028, 2029 y 2030" (40 % en total), y las demás empresas con renta líquida de 38.000 UVT o más ($1.990 millones) suman 5 puntos en esos mismos cuatro años. Sin fecha de fin: art. 161 num. 11 (p. 193) deroga el impuesto al patrimonio (arts. 292-3 a 298-8 del Estatuto Tributario); art. 61 (p. 83), dividendos a 10 % sobre lo que pase de 300 UVT; art. 78 (p. 98), descuento del 50 % del ICA y del 4 por mil (sin el sector financiero). Art. 98 (Libro Noveno, RUGE, p. 122): adhesión hasta el 31-dic-2029 y "el plazo de estabilidad será de dieciséis (16) años". Sueldos: la tabla de renta (art. 60 de la ponencia) pone el 39 % desde 8.670 UVT, sin fecha de fin. Ninguno de estos artículos estaba entre los que quitaron las plenarias hasta el 17-dic.` },
    otros_paises: { estado: "dato", titulo: "¿Y en otros países?",
      texto: `Cuánto de todo lo que recauda cada país sale de cada impuesto, en 2024. OCDE, Revenue Statistics 2026 (10-dic-2026), tablas de renta de personas, de empresas y de IVA: promedio de la OCDE, 24,0 % de lo recaudado sale de la renta de las personas, 11,4 % de la de las empresas y 20,4 % del IVA; Colombia, 7,5 %, 27,1 % y 28,2 %; México, Turquía, Chile y Costa Rica, en la gráfica. Lo recaudado frente al PIB: OCDE, 33,9 %; Colombia, 19,8 %. OCDE y CEPAL, Revenue Statistics in Latin America and the Caribbean 2026 (mayo de 2026): promedio de América Latina y el Caribe, 21,7 % del PIB y 28,9 % de IVA; la CEPAL (5-may-2026) da para la región 9,6 % de renta de personas y 17,4 % de empresas. Brasil, Perú, Uruguay y Argentina: cálculo propio con las tablas por país de esa publicación (renta de personas sobre el total). Ojo: es una comparación de cuánto pesa cada impuesto, no de la tarifa que paga cada persona; en los países donde las pensiones y la salud se pagan con aportes, eso también pesa. Dividendos: con la reforma Colombia cobraría 10 %, cerca de la región: Perú 5 %, Argentina 7 %, Brasil 10 % (sobre lo que pase de 50.000 reales al mes) y México 10 % más su tabla de renta (PwC, Worldwide Tax Summaries, revisado en 2026); por eso no van en la gráfica. Patrimonio: en América Latina lo cobran a las personas Argentina (bienes personales) y Uruguay; en la OCDE, solo Noruega, España y Suiza tienen uno general (Tax Foundation, vía La República, 26-feb-2026). Empresas: la tarifa de ley promedio en 135 países es 21,2 % (OCDE, Corporate Tax Statistics 2026); lo que pagaron de verdad las empresas más ricas de Colombia en 2024, 21,3 % (Decreto Legislativo 173 de 2026).` },
    simulador: { estado: "aprobado", titulo: "El simulador de los más ricos",
      texto: `Cálculo propio, el mismo de analisis/tablas/ponencia-clases-calculo.py. Impuesto al patrimonio con la ley vigente para 2027 (Estatuto Tributario, art. 296-3): 0,5 % sobre lo que pase de $3.771 millones (72.000 UVT) hasta $6.390 millones (122.000 UVT) y 1 % sobre lo que pase de ahí; la tarifa del 1,5 % solo va hasta 2026. La reforma lo elimina desde 2027 (artículo 161 del texto aprobado en primer debate, p. 151). El patrimonio es lo que se tiene menos las deudas; la ley también deja por fuera las primeras $628 millones (12.000 UVT) de la vivienda donde se vive, y aquí no se restan. Dividendos de una persona que vive en Colombia, de utilidades que ya pagaron renta en la empresa y sin otros ingresos: hoy se suman a la renta con la tabla del Estatuto Tributario, art. 241, y un descuento del 19 % sobre lo que pase de $57 millones (1.090 UVT; arts. 242 y 254-1); con la reforma pagan 0 % hasta $15,7 millones (300 UVT) y 10 % sobre el resto (artículo 62, p. 55), sin el descuento (artículo 161). Por eso a quien recibe dividendos medianos la reforma le puede cobrar algo más que hoy, y el simulador lo muestra. Cifras con la UVT de 2026 ($52.374).` },
    cerveza: { estado: "aprobado", titulo: "Cerveza",
      texto: `Artículos 45 y 46 de la reforma (texto aprobado en primer debate, pp. 42-43): al impuesto al consumo de la cerveza, que hoy es el 48 % del precio al detallista y sigue igual, se le suma una parte fija de $40 por cada grado de alcohol en 330 c.c. Una cerveza de 330 ml a 4 grados paga $160 más; una de 5 grados, $200. La cuenta usa 4 grados. La ponencia para segundo debate (14-dic) lo cobra desde el 1 de mayo de 2027 y deja el ajuste de cada año en la inflación, sin los 4 puntos más del texto aprobado (artículos 45 a 47, pp. 70-72 del PDF). Supuesto: el impuesto pasa completo al precio.` },
    trago: { estado: "aprobado", titulo: "IVA del trago",
      texto: `Artículo 40 de la reforma (texto aprobado en primer debate, pp. 37-38): los licores, vinos y aperitivos pasan del IVA del 5 % (Estatuto Tributario, art. 468-1) al 19 %, desde que sea ley. Lo que deja ese IVA va a los departamentos. Las bebidas artesanales y las de trapiche siguen en 5 %. Si el IVA pasa completo al precio, lo que hoy cuesta $100.000 costaría unos $113.300. Ojo: lo que se cayó en el primer debate fue el alza del impuesto al consumo de los licores; este IVA sigue en el texto.` },
    cigarrillo: { estado: "aprobado", titulo: "Cigarrillo y vapeador",
      texto: `Artículo 44 de la reforma (texto aprobado en primer debate, p. 40): el impuesto al consumo de los cigarrillos pasa a $9.500 por cajetilla de 20 desde que sea ley. Hoy es $4.446 por cajetilla (Ministerio de Hacienda, certificación 004 del 11-dic-2025, citada por CR Consultores), más el 10 % del precio de venta, que no cambia. Son $5.054 más por cajetilla si pasan completos al precio. Los vapeadores pagarían $2.000 por mililitro de líquido, con o sin nicotina. Ojo: el Congreso concilió el 1-dic otro proyecto, el de tabaco (PL 243 de 2026 Senado, 136 de 2025 Cámara), que espera la firma del presidente y deja la cajetilla en $6.500 más el 12 % del precio, seis meses después de que sea ley (El Diario y Publimetro, 3-dic). Esta cuenta usa la cifra de la reforma. El 16-dic el Senado quitó los artículos 41 a 43 (qué se cobra, a quién y sobre qué base); la prensa no reporta que haya quitado el 44, que fija la tarifa. Falta la Cámara.` },
    airbnb: { estado: "aprobado", titulo: "Airbnb y parecidos",
      texto: `Artículo 76 de la reforma (texto aprobado en primer debate, p. 63): crea desde el 1-ene-2027 un impuesto de 16 % (INCAT) al alojamiento que se reserva por una plataforma, como Airbnb o Booking, cuando quien arrienda es una persona que no cobra IVA (ingresos de menos de 3.500 UVT, unos $183 millones al año). Se cobra sobre el precio total, con la limpieza, y lo paga quien se hospeda; la plataforma lo recauda. Si el lugar ya cobra IVA, como un hotel, no cambia. La cuenta supone que el anfitrión es una persona que no cobra IVA.` },
    carro: { estado: "aprobado", titulo: "Carro nuevo",
      texto: `Artículo 72 de la reforma (texto aprobado en primer debate, p. 63): desde el 1-ene-2027, el impuesto al consumo de los carros de hasta 30.000 dólares (valor FOB) y de las motos de más de 200 c.c. pasa de 8 % a 10 % (Estatuto Tributario, art. 512-3). El de los carros más caros pasa de 16 % a 18 % (artículo 73). Se cobra sobre el precio sin impuestos: en un carro de $90 millones son unos $1,4 millones más, una sola vez (cálculo propio con la tarifa de 8 % y el IVA de 19 %). Supuesto: el impuesto pasa completo al precio.` },
    veterinario: { estado: "aprobado", titulo: "Veterinario de perros y gatos (rebaja)",
      texto: `Artículo 56, parágrafo 3 de la reforma (texto aprobado en primer debate, p. 52): quedan sin IVA la consulta, las urgencias, la esterilización, las vacunas, la desparasitación, los exámenes y la hospitalización de perros y gatos, hechos por veterinarios con matrícula. Hoy pagan 19 %. La venta aparte de medicamentos y otros productos sigue pagando. Si la rebaja llega al precio, de cada $100.000 son unos $16.000 menos.` },
    bici: { estado: "aprobado", titulo: "Bicicleta o moto eléctrica (rebaja)",
      texto: `Artículo 50 de la reforma (texto aprobado en primer debate, p. 48): las bicicletas, bicis eléctricas, motos eléctricas, patines y patinetas, también las eléctricas, quedan sin IVA hasta $26,2 millones (500 UVT). Hoy, solo hasta $2,6 millones (50 UVT; Estatuto Tributario, art. 424, num. 17); encima, las bicicletas y las motos eléctricas pagan 5 % (art. 468-1). La cuenta usa ese 5 %: con una patineta eléctrica, que encima de $2,6 millones paga el 19 % general (lectura propia), la rebaja es mayor. Supuesto: la rebaja llega al precio.` },
    apps: { estado: "aprobado", titulo: "Lo que ganas por apps",
      texto: `La reforma no trae un impuesto especial a lo que se gana manejando o repartiendo por apps (Uber, DiDi, InDrive, Rappi): esa plata cuenta como cualquier ingreso. Lo que cambia es la regla general: el tope para declarar baja a $54,5 millones de ingresos al año (artículo 66, p. 57) y la renta empieza a cobrarse antes (artículo 61, p. 55). La cuenta suma lo de las apps al sueldo para ver si pasas el tope y, si declaras, le resta el 25 % exento, como a cualquier ingreso por trabajo (Estatuto Tributario, art. 206). No resta gastos como la gasolina o el carro, ni cuenta aportes a salud y pensión sobre esa plata: si los pagas, la renta sería algo menor. Si todo lo que te entra es por apps, elige "Prestación de servicios o apps".` },
    simple: { estado: "aprobado", titulo: "Negocios del régimen simple",
      texto: `Artículo 83 de la reforma (texto aprobado en primer debate, pp. 70-71), que reescribe el artículo 908 del Estatuto Tributario; la ponencia para segundo debate lo deja igual (artículo 84, pp. 105-106 del PDF). La tarifa del régimen simple depende de lo que el negocio vende en el año y se cobra sobre todo lo vendido, no por tramos (Estatuto Tributario, art. 904); incluye el ICA del municipio. Tiendas pequeñas, minimercados, micromercados y peluquerías: hasta $314 millones al año (6.000 UVT), de 1,2 % a 2,0 %; de $314 a $786 millones, 2,8 % hoy y con la reforma; de $786 a $1.571 millones, de 4,4 % a 8,1 %; de $1.571 a $5.237 millones, de 5,6 % a 11,6 %. Comercio, talleres y oficios: de 1,6 % a 1,8 %, de 2,0 % a 2,2 %, de 3,5 % a 3,9 % y de 4,5 % a 5,4 %. Restaurantes, comidas y transporte: de 3,1 % a 3,4 %, de 3,4 % a 3,8 %, de 4,0 % a 5,5 % y de 4,5 % a 7,0 %. Servicios profesionales: igual. Las tarifas de hoy son las de la Ley 2277 de 2022 (art. 44). La reforma también abre el régimen a negocios que venden hasta $6.809 millones al año (130.000 UVT; hoy, 100.000), con tarifas de 6,6 % a 16 % en ese rango nuevo (artículo 80, p. 69); el anticipo de cada dos meses ya solo lo pagan las empresas, las personas que vendieron más de $183 millones el año anterior (3.500 UVT) y quienes cobran IVA o impuesto al consumo; y quien tiene varias actividades paga la tarifa de la que más ingresos le deja. Según el informe de ponencia para primer debate (p. 24), el Gobierno propuso "ampliar el umbral de ingresos para acceder al régimen, con nuevos rangos de tarifas". La cuenta no incluye el IVA o el impuesto al consumo que cobre el negocio, los descuentos que ya tiene el régimen ni los aportes a salud y pensión del dueño. Trámite: en la reunión de ponentes del 14-dic, el viceministro técnico de Hacienda, Juan Sebastián Betancur, nombró proposiciones "que podrían tener aval del Gobierno nacional", entre ellas "Mantener las tarifas del Régimen Simple de Tributación para el grupo 1, con el fin de proteger las tiendas de barrio" (ponencia para segundo debate, p. 6 del PDF); el texto de esa misma ponencia las sube. Cuántos están: el régimen es voluntario; El Tiempo (7-oct-2024) informó que se habían inscrito 155.510 negocios hasta julio de 2024 y que seguían vigentes unos 132.000, de todas las actividades. No encontramos la cifra oficial de cuántas tiendas y peluquerías están inscritas.` },
    no_cambia: { estado: "aprobado", titulo: "Lo que no cambia",
      texto: `Netflix, Spotify y los demás servicios digitales de afuera ya pagan IVA de 19 % desde 2018 (Ley 1819 de 2016); el artículo 129 de la reforma solo cambia quién lo retiene. Los restaurantes siguen con 8 % de impuesto al consumo: el artículo 74 sube a 10 % otro, el de yates y aviones en San Andrés (Estatuto Tributario, art. 512-7). Las gaseosas y demás bebidas azucaradas ya pagan un impuesto por cada 100 ml; el artículo 71 (pp. 59-62) lo cobra desde 4 gramos de azúcar y no desde 5, y lo sube $3 o $4 por cada 100 ml frente a 2026 (DIAN, Resolución 000247 de 2025). La ponencia para segundo debate (artículo 70, pp. 87-91 del PDF) lo suaviza: en 2027 cobra desde 5 gramos, como hoy, y desde 2028 desde 4,5; y suma los sueros orales con poco sodio. Las apuestas en línea no pagan IVA (Estatuto Tributario, art. 420, lit. e); en 2026 pagan un impuesto de 16 % sobre lo que se deposita, solo por este año (Decreto Legislativo 240 de 2026). Con la reforma pagarían IVA de 19 % sobre lo que gana la casa: lo apostado menos los premios (artículo 49, p. 47). Cuánto le llega a cada persona no se puede calcular.` },
    luz: { estado: "confirmar", titulo: "Recibo de la luz (nuevo en la ponencia que se vota)",
      texto: `Artículo 76 de la ponencia mayoritaria para segundo debate, radicada en la Cámara el 14-dic-2026 (pp. 94-96 del PDF): una contribución para "la estabilidad y continuidad" del servicio de energía de $11,85 por kWh en la generación, $1,97 en la transmisión, $9,63 en la distribución y $5,55 en la comercialización: $29 por kWh, que sube cada año con la inflación, desde el 1 de julio de 2027. La CREG la pasa a la tarifa de cada actividad, así que llega al recibo; los ponentes lo dicen: "Que el costo llegue a la tarifa no cambia el sujeto pasivo" (p. 16). No la pagan quienes producen su propia energía (autogeneradores, cogeneradores y generación distribuida). La plata va a una subcuenta nueva del FONDES (artículo 77, pp. 96-97): con ella se podrán pagar las deudas vencidas que las empresas intervenidas y las públicas o mixtas en crisis de pagos tienen con generadoras y transmisoras, comprar acciones de esas empresas aun con "retornos iguales a cero o negativos" y darles créditos con garantía de la Nación. No estaba en el texto aprobado en primer debate: por eso va "por confirmar" y no suma al total. La cuenta es antes de subsidios: en los estratos 1, 2 y 3 el subsidio cubre parte del consumo básico, y lo que pague cada hogar depende de cómo la CREG la traslade. Un hogar que gasta 150 kWh al mes pagaría unos $4.350 más al mes, $52.200 al año. Con unos 88 TWh al año, serían unos $2,5 billones (cálculo propio).` },
    normalizacion: { estado: "aprobado", titulo: "Impuesto de normalización",
      texto: `Artículo 98 de la reforma (texto aprobado en primer debate, pp. 94-95; artículo 99 en la ponencia para segundo debate, sin cambios): por el año 2027, quien tenga bienes sin declarar o deudas que no existen puede ponerlos en regla pagando un impuesto del 15 % sobre su valor, y eso no le genera renta ni comparación patrimonial. Sin esta norma, esos bienes pagarían renta (hasta 39 %) y sanciones. Quien escondió plata paga menos que quien declaró a tiempo. No hay cifra oficial de cuánto se deja de recaudar.` },
    ricos_ponencia: { estado: "confirmar", titulo: "Lo que la ponencia agrega a favor de quienes más tienen",
      texto: `Ponencia mayoritaria para segundo debate, radicada en la Cámara el 14-dic-2026. 1) Artículo 161 (pp. 193-194 del PDF): el texto aprobado derogaba los artículos 38, 39, 40 y 40-1 del Estatuto Tributario, que dejan sin renta la parte de los intereses y rendimientos financieros que solo cubre la inflación. La ponencia quita esa derogatoria: esa parte seguiría sin pagar renta. Gana quien tiene CDT, bonos y cuentas grandes. 2) Artículo 124 (p. 160): las empresas que están en el régimen de precios de transferencia, como las filiales de multinacionales, vuelven a quedar por fuera de la regla del artículo 124-1 del Estatuto Tributario (salvo su literal c) sobre lo que descuentan por pagos a su casa matriz; el texto aprobado se la aplicaba. Ninguno de los dos trae cifra oficial de costo. No están aprobados: es lo que se va a votar.` },
    sueldos_altos: { estado: "aprobado", titulo: "Sueldos más altos",
      texto: `Artículo 61 de la reforma (texto aprobado en primer debate, p. 55): el 39 % de renta empieza en $454 millones al año después de descuentos (8.670 UVT); hoy empieza en $1.624 millones (31.000 UVT).` },
  };

  const API = { UVT, SM, HOY, REF, T241, T383, TOPE_DECLARA, TOPE_PORTATIL, TOPE_CELULAR, TOPE_BOLETA,
                GASOLINA_POR_GALON, ACPM_POR_GALON, SOAT, RICOS, CUOTA_POR_PERSONA, FUENTES,
                POR_CERVEZA, ALZA_TRAGO, CAJETILLA, INCAT, ALZA_CARRO, TOPE_BICI, IVA_BICI, LUZ_POR_KWH, SIMPLE, tarifaSimple,
                tabla, impuestoPatrimonio, impuestoDividendos, ricos, empleado, independiente, saludPorTramos, rentaConEscenarios, cuotaMonetaria, calcular };
  if (typeof module === "object" && module.exports) module.exports = API;
  else raiz.Calculo = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
