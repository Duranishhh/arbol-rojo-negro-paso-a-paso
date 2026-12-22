// El árbol: tras miles de operaciones al azar sigue siendo un árbol rojo-negro
// correcto y lo dibujado coincide con la estructura.
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { abrir } = require("./entorno.cjs");

// Generador con semilla (mulberry32): si una prueba falla, falla siempre igual.
function azar(semilla) {
	let s = semilla;
	return n => {
		s = (s + 0x6D2B79F5) | 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) % n;
	};
}

const esReal = nodo => nodo != null && !nodo.phantomLeaf;

function enOrden(nodo, salida = []) {
	if (esReal(nodo)) {
		enOrden(nodo.left, salida);
		salida.push(nodo.data);
		enOrden(nodo.right, salida);
	}
	return salida;
}

// Compara cada nodo del árbol con su círculo y sus aristas en el lienzo.
function comprobarDibujo({ pagina, alg, objetos }, donde) {
	const vistos = new Set([0]);
	(function recorrer(nodo) {
		if (nodo == null) { return; }
		const g = objetos.Nodes[nodo.graphicID];
		vistos.add(nodo.graphicID);
		assert.ok(g, `${donde}: falta el círculo de ${nodo.data}`);
		assert.deepEqual([g.x, g.y], [Math.trunc(nodo.x), Math.trunc(nodo.y)], `${donde}: posición de ${nodo.data}`);
		if (nodo.phantomLeaf) {
			assert.equal(g.layer, 1, `${donde}: hoja nula fuera de su capa`);
		}
		else {
			assert.equal(g.label, String(nodo.data), `${donde}: etiqueta`);
			assert.equal(g.backgroundColor, nodo.blackLevel === 0 ? pagina.BACKGROUND_RED : pagina.BACKGROUND_BLACK, `${donde}: color de ${nodo.data}`);
			assert.ok(!g.highlighted, `${donde}: ${nodo.data} se queda resaltado`);
		}
		for (const hijo of [nodo.left, nodo.right]) {
			if (hijo == null) { continue; }
			assert.equal(hijo.parent, nodo, `${donde}: padre de ${hijo.data}`);
			const aristas = objetos.Edges[nodo.graphicID].filter(a => a.Node2 === objetos.Nodes[hijo.graphicID]);
			assert.equal(aristas.length, 1, `${donde}: aristas ${nodo.data} → ${hijo.data}`);
			recorrer(hijo);
		}
	})(alg.treeRoot);
	objetos.Nodes.forEach((g, id) => assert.ok(!g || vistos.has(id), `${donde}: objeto suelto en el lienzo (${id})`));
}

test("operaciones al azar: propiedades, orden, contenido y dibujo", () => {
	const app = abrir();
	const n = azar(12345);
	const casos = new Set();

	for (let ronda = 0; ronda < 30; ronda++) {
		app.hacer("clearTree", "");
		const rango = [12, 40, 200][ronda % 3];
		let esperado = [];

		for (let k = 0; k < 80; k++) {
			const valor = n(rango) - (ronda % 2 ? rango >> 1 : 0);
			const insertar = n(100) < (k < 40 ? 70 : 40);
			const donde = `ronda ${ronda}, paso ${k}, ${insertar ? "insertar" : "eliminar"} ${valor}`;

			app.hacer(insertar ? "insertElement" : "deleteElement", valor);
			app.anim.narraciones().forEach(x => casos.add(x.split("§§")[1]));

			if (insertar) { esperado.push(valor); }
			else if (esperado.includes(valor)) { esperado.splice(esperado.indexOf(valor), 1); }
			esperado.sort((a, b) => a - b);

			assert.deepEqual([...app.alg.validarPropiedades()], [], donde);
			assert.deepEqual(enOrden(app.alg.treeRoot), esperado, donde);
			comprobarDibujo(app, donde);
		}
	}

	for (const caso of ["ins1", "ins2", "ins3", "insRaiz", "insBase", "del1", "del2", "del3", "del4", "delRaiz"]) {
		assert.ok(casos.has("caso." + caso), `ningún recorrido pasó por caso.${caso}`);
	}
});

test("el validador detecta un árbol incorrecto", () => {
	const app = abrir();
	[10, 5, 15, 3].forEach(v => app.hacer("insertElement", v));
	app.alg.treeRoot.left.blackLevel = 0;
	assert.ok(app.alg.validarPropiedades().some(p => p.clave === "val.dosRojos"));
});

test("ir al final a mitad del último paso deja cada nodo en su sitio", () => {
	const n = azar(4242);
	for (let ronda = 0; ronda < 60; ronda++) {
		const app = abrir();
		for (let k = 0; k < 12; k++) { app.hacer("insertElement", n(40)); }
		const [operacion, valor] = ronda % 2 ? ["insertElement", n(40)] : ["deleteElement", n(40)];
		app.empezar(operacion, valor);
		// Se avanza hasta que el último bloque acaba de empezar a moverse.
		while (app.anim.currentAnimation < app.anim.AnimationSteps.length) {
			app.anim.currentBlock.forEach(m => app.objetos.setNodePosition(m.objectID, m.toX, m.toY));
			app.anim.startNextBlock();
		}
		app.anim.skipForward();
		comprobarDibujo(app, `ronda ${ronda}, ${operacion} ${valor}`);
	}
});

test("retroceder deja el lienzo exactamente como estaba", () => {
	// Una línea por objeto del lienzo, para que el fallo se lea bien.
	const foto = ({ objetos }) => [
		...objetos.Nodes.filter(Boolean).map(g => `objeto ${g.objectID} "${g.label}" en ${g.x},${g.y} capa ${g.layer} ${g.addedToScene ? "visible" : "oculto"} ${g.backgroundColor} ${g.foregroundColor} ${g.highlighted ? "resaltado" : ""}`),
		...objetos.Edges.flatMap(lista => lista || []).map(a => `arista ${a.Node1.objectID} → ${a.Node2.objectID} ${a.addedToScene ? "visible" : "oculta"} ${a.highlighted ? "resaltada" : ""}`)
	].sort();
	const colocar = app => app.anim.currentBlock.forEach(m => app.objetos.setNodePosition(m.objectID, m.toX, m.toY));

	const n = azar(777);
	for (let ronda = 0; ronda < 40; ronda++) {
		const app = abrir();
		for (let k = 0; k < 14; k++) { app.hacer("insertElement", n(30)); }
		if (ronda % 4 === 0) { app.hacer("printTree", ""); }

		const [operacion, valor] = [["deleteElement", n(30)], ["insertElement", n(30)], ["deleteElement", n(30)], ["printTree", ""]][ronda % 4];
		const antes = foto(app);
		app.empezar(operacion, valor);
		colocar(app);
		const ida = [foto(app)];
		while (app.anim.currentAnimation < app.anim.AnimationSteps.length) {
			app.anim.startNextBlock();
			colocar(app);
			ida.push(foto(app));
		}
		for (let paso = ida.length - 2; paso >= -1; paso--) {
			app.anim.undoLastBlock();
			colocar(app);
			app.anim.finishUndoBlock(app.anim.undoStack.pop());
			assert.deepEqual(foto(app), paso >= 0 ? ida[paso] : antes, `ronda ${ronda}, ${operacion} ${valor}, de vuelta en el paso ${paso + 1}`);
		}
	}
});
