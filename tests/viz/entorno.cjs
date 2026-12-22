// Carga la visualización en Node con un DOM mínimo de mentira, sin dependencias.
//
// Los scripts se leen de index.html, en su mismo orden: si falta uno o sobra,
// las pruebas fallan igual que fallaría la página.
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const VIZ = path.join(__dirname, "..", "..", "viz");

function leer(ruta) {
	return fs.readFileSync(path.join(VIZ, ruta), "utf8");
}

function crearElemento(etiqueta) {
	const atributos = {};
	const oyentes = {};
	const el = {
		tagName: etiqueta.toUpperCase(),
		children: [],
		style: {},
		value: "",
		hidden: false,
		disabled: false,
		clientWidth: 900,
		clientHeight: 500,
		selectionStart: 0,
		selectionEnd: 0,
		parentNode: null,
		setAttribute(nombre, valor) {
			atributos[nombre] = String(valor);
			if (nombre === "value") { el.value = String(valor); }
		},
		getAttribute: nombre => (nombre in atributos ? atributos[nombre] : null),
		appendChild(hijo) { hijo.parentNode = el; el.children.push(hijo); return hijo; },
		addEventListener(tipo, fn) { (oyentes[tipo] = oyentes[tipo] || []).push(fn); },
		emitir(tipo, evento) { (oyentes[tipo] || []).forEach(fn => fn(evento)); },
		contains: () => false,
		focus() {},
		blur() {},
		getContext: () => contexto2d(el)
	};
	Object.defineProperty(el, "innerHTML", {
		get: () => el.textContent,
		set(texto) { el.children = []; el.textContent = texto; }
	});
	return el;
}

function contexto2d(lienzo) {
	const nada = () => {};
	return new Proxy({ canvas: lienzo, measureText: texto => ({ width: String(texto).length * 6 }) }, {
		get: (objeto, nombre) => (nombre in objeto ? objeto[nombre] : nada)
	});
}

// Abre la página. Los temporizadores no corren solos: se avanzan con correr().
function abrir() {
	const porId = {};
	const obtener = id => (porId[id] = porId[id] || crearElemento("div"));
	obtener("marco").appendChild(obtener("canvas"));
	obtener("historialLista").hidden = true;

	const almacen = {};
	const pendientes = new Map();
	let siguiente = 1;

	const pagina = {
		document: {
			documentElement: crearElemento("html"),
			body: crearElemento("body"),
			getElementById: obtener,
			createElement: crearElemento,
			createTextNode: texto => ({ nodeValue: texto }),
			querySelector: () => obtener("marco"),
			querySelectorAll: () => [],
			addEventListener() {}
		},
		localStorage: {
			getItem: clave => (clave in almacen ? almacen[clave] : null),
			setItem(clave, valor) { almacen[clave] = String(valor); }
		},
		setTimeout(fn) { pendientes.set(siguiente, fn); return siguiente++; },
		clearTimeout(id) { pendientes.delete(id); },
		addEventListener() {}
	};
	pagina.window = pagina;
	vm.createContext(pagina);

	for (const [, src] of leer("index.html").matchAll(/<script src="([^"?]+)/g)) {
		vm.runInContext(leer(src), pagina, { filename: src });
	}
	pagina.init();

	const alg = pagina.currentAlg;
	const anim = pagina.animationManager;
	return {
		pagina, alg, anim,
		objetos: pagina.objectManager,
		el: obtener,

		// Ejecuta hasta `vueltas` tandas de temporizadores; devuelve cuántas hubo.
		correr(vueltas) {
			let n = 0;
			while (n < vueltas && pendientes.size > 0) {
				const tanda = [...pendientes.values()];
				pendientes.clear();
				tanda.forEach(fn => (typeof fn === "string" ? vm.runInContext(fn, pagina) : fn()));
				n++;
			}
			return n;
		},

		empezar(operacion, valor) {
			alg.implementAction(alg[operacion].bind(alg), valor);
		},

		hacer(operacion, valor) {
			this.empezar(operacion, valor);
			anim.skipForward();
		}
	};
}

module.exports = { abrir, leer };
