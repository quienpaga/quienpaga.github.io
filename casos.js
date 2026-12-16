/* Casos de ejemplo de la calculadora: los usan la página (interfaz.js), las piezas para redes y los videos (exportar.mjs).
   Cada caso es una persona tipo con sus datos; las cuentas salen de calculo.js. */
(function (raiz) {
  "use strict";
  const PERSONAS = [
    { slug: "domiciliario", quien: "un domiciliario", nombre: "Domiciliario", que: "en moto, $2,5 millones al mes por prestación de servicios", icono: "i-moto", tipo: "independiente", sueldo: 2500000,
      cosas: { moto: "100-200", gasolina: 26 } },
    { slug: "recien-graduada", quien: "una recién graduada", nombre: "Recién graduada", que: "con contrato de $2,8 millones y un portátil nuevo", icono: "i-birrete", tipo: "empleado", sueldo: 2800000,
      cosas: { portatil: 2300000 } },
    { slug: "tecnico", quien: "un técnico", nombre: "Técnico", que: "con contrato de $4 millones", icono: "i-trabajador", tipo: "empleado", sueldo: 4000000, cosas: {} },
    { slug: "con-dos-hijos", quien: "una persona con dos hijos", nombre: "Con dos hijos", que: "con contrato de $4,5 millones al mes", icono: "i-casa", tipo: "empleado", sueldo: 4500000, personas: 2, cosas: {} },
    { slug: "profesional", quien: "un profesional", nombre: "Profesional", que: "con contrato de $6 millones", icono: "i-persona", tipo: "empleado", sueldo: 6000000, cosas: {} },
    { slug: "contratista", quien: "un contratista", nombre: "Contratista", que: "por prestación de servicios, $6 millones al mes", icono: "i-factura", tipo: "independiente", sueldo: 6000000, cosas: {} },
    { slug: "vendedora-informal", quien: "una vendedora informal", nombre: "Vendedora informal", que: "sin contrato, $1,6 millones al mes, celular nuevo y compras en Shein", icono: "i-carrito", tipo: "informal",
      sueldo: 1600000, cosas: { celular: 800000, internet: { china: 300000, eeuu: 0 } } },
    // Vuelta 16 (16-dic): una tienda de barrio en el régimen simple que vende unos $400.000 al día (art. 83 del texto aprobado).
    { slug: "tendera", quien: "una tendera", nombre: "Dueña de tienda", que: "tienda de barrio en el régimen simple que vende $12 millones al mes", icono: "i-tienda", tipo: "negocio",
      sueldo: 0, negocio: { ventas: 12000000, actividad: "tienda" }, cosas: {} },
    { slug: "estudiante", quien: "un estudiante", nombre: "Estudiante", que: "sin ingresos, con portátil, celular y un concierto", icono: "i-birrete", tipo: "ninguno", sueldo: 0,
      cosas: { portatil: 2500000, celular: 1000000, boletas: 300000 } },
  ];

  // La entrada de calculo.js para un caso, igual a la que arma la página al tocar el caso (interfaz.js, ponerPersona).
  function entradaDe(p, C) {
    const k = p.cosas, net = k.internet || {};
    return { tipo: p.tipo, sueldo: p.sueldo, personas: p.tipo === "empleado" ? (p.personas || 0) : 0, pareja: 0, cuota: C.CUOTA_POR_PERSONA,
             moto: k.moto || "no", portatil: k.portatil || 0, celular: k.celular || 0, boletas: k.boletas || 0,
             comprasEEUU: net.eeuu || 0, comprasChina: net.china || 0, galones: k.gasolina || 0, acpm: k.acpm || 0, luz: k.luz || 0,
             ventas: p.negocio ? p.negocio.ventas : 0, actividad: p.negocio ? p.negocio.actividad : "tienda" };
  }

  const API = { PERSONAS, entradaDe };
  if (typeof module === "object" && module.exports) module.exports = API;
  else raiz.Casos = API;
})(typeof globalThis !== "undefined" ? globalThis : this);
