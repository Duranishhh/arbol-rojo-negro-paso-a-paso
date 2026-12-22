// La interfaz: historial, recorrido, cámara, campo numérico e idiomas.
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { abrir, leer } = require("./entorno.cjs");

const entradas = app => {
	app.el("historialLista").hidden = true;
	app.el("btnHistorial").onclick();
	return app.el("historialLista").children.filter(li => li.className.startsWith("historial-item")).map(li => li.children[1].textContent);
};

test("el historial tiene una entrada por paso, también al saltar al final", () => {
	const app = abrir();
	app.hacer("demoElements", "");
	assert.equal(app.el("pasoContador").textContent, "Paso 225 de 225");
	assert.equal(entradas(app).length, 225);
});

test("al retroceder un paso el historial quita la última entrada", () => {
	const app = abrir();
	app.hacer("insertElement", 10);
	app.hacer("insertElement", 5);
	const completo = entradas(app);
	app.anim.stepBack();
	app.correr(50);
	assert.deepEqual(entradas(app), completo.slice(0, -1));
	assert.equal(app.el("pasoTexto").textContent, completo.at(-2));
});

test("al deshacerlo todo se vuelve al mensaje de bienvenida", () => {
	const app = abrir();
	const bienvenida = app.el("pasoTexto").textContent;
	app.hacer("insertElement", 10);
	app.hacer("insertElement", 5);
	app.anim.skipBack();
	assert.equal(app.el("pasoContador").textContent, "Paso 2 de 2");
	app.anim.skipBack();
	assert.equal(app.el("pasoTexto").textContent, bienvenida);
	assert.equal(app.el("pasoContador").textContent, "Paso 0 de 0");
	assert.equal(app.alg.treeRoot, null);
});

test("el resultado del recorrido se queda hasta la operación siguiente", () => {
	const app = abrir();
	const impresos = () => [...app.objetos.Nodes].filter(g => g && g.objectID > 0 && g instanceof app.pagina.AnimatedLabel).map(g => g.label);
	[10, 5, 15].forEach(v => app.hacer("insertElement", v));
	app.hacer("printTree", "");
	assert.deepEqual(impresos(), ["5", "10", "15"]);
	app.hacer("printTree", "");
	assert.deepEqual(impresos(), ["5", "10", "15"]);
	for (const [operacion, valor] of [["insertElement", 7], ["deleteElement", 7], ["findElement", 5], ["clearTree", ""]]) {
		app.hacer("printTree", "");
		app.hacer(operacion, valor);
		assert.deepEqual(impresos(), [], operacion);
	}
});

test("la cámara termina encuadrando todo el árbol y después descansa", () => {
	const app = abrir();
	app.hacer("demoElements", "");
	assert.ok(app.correr(500) < 500, "nunca deja de redibujar");
	const { objetos: o } = app;
	const lim = o.limitesMundo();
	const aPantalla = (v, desplazamiento) => v * o.viewScale + desplazamiento;
	assert.ok(aPantalla(lim.minX, o.viewX) >= -1 && aPantalla(lim.maxX, o.viewX) <= o.width + 1);
	assert.ok(aPantalla(lim.minY, o.viewY) >= -1 && aPantalla(lim.maxY, o.viewY) <= o.height + 1);
});

test("el zoom manual funciona con árboles pequeños", () => {
	const app = abrir();
	app.hacer("insertElement", 10);
	app.correr(500);
	const inicial = app.objetos.viewScale;
	app.el("btnZoomMas").onclick();
	app.correr(500);
	assert.ok(app.objetos.viewScale > inicial);
	app.el("btnZoomEncaje").onclick();
	app.correr(500);
	assert.equal(app.objetos.viewScale, inicial);
	app.el("btnZoomMenos").onclick();
	app.correr(500);
	assert.ok(app.objetos.viewScale < inicial);
});

test("el campo solo deja escribir números", () => {
	const app = abrir();
	const campo = app.alg.valueField;
	const escribir = (texto, inputType = "insertText") => {
		let admitido = true;
		campo.emitir("beforeinput", { data: texto, inputType, preventDefault() { admitido = false; } });
		if (admitido && texto != null) {
			campo.value += texto;
			campo.selectionStart = campo.selectionEnd = campo.value.length;
		}
		return admitido;
	};
	const teclear = texto => {
		campo.value = "";
		campo.selectionStart = campo.selectionEnd = 0;
		[...texto].forEach(c => escribir(c));
		return campo.value;
	};
	assert.equal(teclear("-3.5"), "-3.5");
	assert.equal(teclear("3,5"), "3,5");
	assert.equal(teclear("1.2.3"), "1.23");
	assert.equal(teclear("5-a3"), "53");
	assert.equal(teclear("9".repeat(30)).length, app.pagina.RedBlack.NUMERIC_INPUT_MAX_LEN);
	teclear("");
	assert.ok(!escribir("hola", "insertFromPaste"));
	assert.ok(escribir(" 42 ", "insertFromPaste"));
	assert.ok(escribir(null, "deleteContentBackward"));
});

test("lectura de números", () => {
	const { parseNumericInput } = abrir().pagina.RedBlack;
	for (const [texto, numero] of [["7", 7], ["-3.5", -3.5], ["3,5", 3.5], [" 42 ", 42], [".5", 0.5], ["", null], ["-", null], [",", null], ["-,", null], ["1,2,3", null], ["12a", null]]) {
		assert.equal(parseNumericInput(texto), numero, JSON.stringify(texto));
	}
});

test("los dos idiomas tienen los mismos textos y argumentos", () => {
	const { Idioma } = abrir().pagina;
	const [es, en] = leer("ui/idiomas.js").split(/\n\s*en: \{/)
		.map(trozo => new Map([...trozo.matchAll(/^\s*"([a-z]+\.\w+)": "(.*)",?\r?$/gm)].map(m => [m[1], m[2]])));
	assert.ok(es.size > 150);
	assert.deepEqual([...es.keys()].sort(), [...en.keys()].sort());
	const argumentos = texto => [...new Set(texto.match(/\{\d\}/g))].sort();
	for (const [clave, texto] of es) {
		assert.deepEqual(argumentos(en.get(clave)), argumentos(texto), clave);
	}

	const codigo = ["index.html", "algorithm/RedBlack.js", "animation/AnimationMain.js", "ui/interfaz.js"].map(leer).join("\n");
	for (const [, clave] of codigo.matchAll(/"((?:ui|leyenda|reglas|fase|caso|val|lim|demo|rec|bus|ins|rot|del)\.\w+)"/g)) {
		assert.ok(es.has(clave), `${clave} se usa pero no está en idiomas.js`);
	}
	assert.equal(Idioma.t("ui.contador", [1, 2]), "Paso 1 de 2");
});
