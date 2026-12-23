import test from 'node:test';
import assert from 'node:assert/strict';
import arbol from '../../sitio/app/estructuras/textos/arbol-sufijos/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: el propio texto, mirado letra a letra ------------------------------

const SEMILLAS = 20;

const posicionesDe = (trozo, texto) => [...texto].map((_, i) => i).filter(i => texto.startsWith(trozo, i));
const trozosDe = texto => new Set([...texto].flatMap((_, i) => [...texto].slice(i).map((_, k) => texto.slice(i, i + k + 1))));
const repetidosDe = texto => [...trozosDe(texto)].filter(t => posicionesDe(t, texto).length > 1);

/** Merece nodo cada sufijo y cada trozo al que siguen letras distintas: { trozo: posición o '' }. */
function nodosNecesarios(texto) {
	const necesarios = { '': '' };
	for (const trozo of trozosDe(texto)) {
		const siguientes = new Set(posicionesDe(trozo, texto).map(p => texto[p + trozo.length]));
		if (texto.endsWith(trozo)) {
			necesarios[trozo] = String(texto.length - trozo.length);
		}
		else if (siguientes.size > 1) {
			necesarios[trozo] = '';
		}
	}
	return necesarios;
}

/** Textos con pocas letras distintas, que son los que se repiten. */
function textoAlAzar(semilla) {
	let n = semilla * 7919;
	const siguiente = tope => {
		n = (n * 48271) % 2147483647;
		return n % tope;
	};
	const [largo, alfabeto] = [1 + siguiente(11), 1 + siguiente(4)];
	return Array.from({ length: largo }, () => 'abcñ'[siguiente(alfabeto)]).join('');
}

const clavesDe = sesion => sesion.traza.map(c => c.clave);
const ultima = sesion => sesion.traza.at(-1);
const numeros = dato => dato.texto.split(/, | [ye] /).map(Number);

function sesionCon(texto) {
	const sesion = new Sesion(arbol, { variante: 'insercion' });
	sesion.ejecutar('construir', { texto });
	return sesion;
}

/** Lo que se lee al llegar a cada nodo mirando solo el dibujo: { trozo: número o '' }. */
function nodosDibujados({ piezas }) {
	const lista = [...piezas.values()];
	const letras = lista.filter(p => p.tipo === 'valor');
	const leidos = {};
	(function leer(nodo, texto) {
		leidos[texto] = String(nodo.texto);
		for (const sale of lista.filter(p => p.tipo === 'arista' && p.de === nodo.clave)) {
			const tira = piezas.get(sale.a);
			const dentro = letras.filter(l => Math.abs(l.x - tira.x) < tira.w / 2 && Math.abs(l.y - tira.y) < 2).sort((a, b) => a.x - b.x);
			const llega = lista.find(p => p.tipo === 'arista' && p.de === tira.clave);
			leer(piezas.get(llega.a), texto + dentro.map(l => l.texto).join(''));
		}
	})(piezas.get(piezas.get('puntero:raíz').a), '');
	return leidos;
}

// ---- Pruebas ------------------------------------------------------------------------

test('tiene los nodos justos: una hoja por sufijo y un nodo donde se separan', () => {
	for (let semilla = 1; semilla <= 80; semilla++) {
		const texto = textoAlAzar(semilla) + '$';
		const sesion = sesionCon(texto.slice(0, -1));
		const esperado = nodosNecesarios(texto);
		assert.deepEqual(nodosDibujados(ultima(sesion).figura), esperado, texto);
		assert.equal(ultima(sesion).datos.nodos.texto, String(Object.keys(esperado).length), texto);
		assert.ok(Object.keys(esperado).length <= 2 * texto.length, texto);
		const cortes = Object.values(esperado).filter(v => v === '').length - 1;
		assert.equal(ultima(sesion).cuenta.partidas || 0, cortes, `${texto}: cada nodo interior sale de partir una rama`);
	}
});

test('a mitad de la construcción, el dibujo solo tiene los sufijos ya guardados', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const texto = textoAlAzar(semilla) + '$';
		let guardados = 0;
		for (const { clave, figura } of sesionCon(texto.slice(0, -1)).traza) {
			if (/primero|entero|soloMarca|cuelga/.test(clave)) {
				guardados++;
			}
			const hojas = Object.entries(nodosDibujados(figura)).filter(([, numero]) => numero !== '');
			const esperadas = [...texto].slice(0, guardados).map((_, i) => [texto.slice(i), String(i)]);
			assert.deepEqual(hojas.sort(), esperadas.sort(), `${texto}, ${clave}`);
		}
		assert.equal(guardados, texto.length, texto);
	}
});

test('las posiciones escritas bajo cada rama llevan a las letras que se ven en ella', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const texto = textoAlAzar(semilla) + '$';
		for (const { figura } of sesionCon(texto.slice(0, -1)).traza) {
			const lista = [...figura.piezas.values()];
			for (const rotulo of lista.filter(p => p.clave.endsWith('.posiciones'))) {
				const tira = figura.piezas.get(rotulo.clave.replace('.posiciones', ''));
				const [desde, hasta = desde] = String(rotulo.texto).split('–').map(Number);
				const letras = lista.filter(p => p.tipo === 'valor' && Math.abs(p.x - tira.x) < tira.w / 2 && Math.abs(p.y - tira.y) < 2).sort((a, b) => a.x - b.x);
				assert.equal(letras.map(p => p.texto).join(''), texto.slice(desde, hasta + 1), texto);
			}
		}
	}
});

test('buscar y contar dicen lo mismo que leer el texto', () => {
	const vistas = new Set();
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		let texto = '';
		alAzar(arbol, 'insercion', { semilla, operaciones: 60, revisar(sesion, contexto, nombre, args) {
			const claves = clavesDe(sesion);
			claves.forEach(c => vistas.add(c));
			if (nombre === 'construir') {
				texto = args.texto;
			}
			if (!args.trozo || texto === '') {
				assert.ok(texto !== '' || claves.at(-1) === 'vacio', contexto);
				return;
			}
			const posiciones = posicionesDe(args.trozo, texto);
			const { datos, cuenta, clave } = ultima(sesion);
			assert.equal(['seguir.falta', 'seguir.separa'].includes(clave), posiciones.length === 0, contexto);
			assert.ok(cuenta.letras <= args.trozo.length, `${contexto}: cada letra se compara una vez como mucho`);
			if (nombre === 'buscar') {
				assert.equal(clave === 'buscar.si', posiciones.length > 0, contexto);
			}
			if (nombre === 'contarApariciones' && posiciones.length > 0) {
				assert.deepEqual(numeros(datos.posiciones), posiciones, contexto);
				assert.equal(datos.veces.texto, String(posiciones.length), contexto);
			}
		} });
	}
	['seguir.rama', 'seguir.corta', 'seguir.separa', 'seguir.falta', 'construir.cuelga'].forEach(c => assert.ok(vistas.has(c), `el azar no ha llegado a ${c}`));
});

test('el repetido más largo es el más largo de verdad', () => {
	for (let semilla = 1; semilla <= 80; semilla++) {
		const texto = textoAlAzar(semilla);
		const sesion = sesionCon(texto);
		sesion.ejecutar('masRepetido');
		const largo = Math.max(0, ...repetidosDe(texto).map(t => t.length));
		const ganadores = repetidosDe(texto).filter(t => t.length === largo).sort();
		const { clave, datos } = ultima(sesion);
		assert.equal(clave, ['repetido.ninguno', 'repetido.fin'][ganadores.length] ?? 'repetido.empate', texto);
		if (largo > 0) {
			const trozo = datos.trozo.texto.slice(1, -1);
			const otros = datos.otros.texto.match(/[^«»]+(?=»)/g) || [];
			assert.deepEqual([trozo, ...(ganadores.length > 1 ? otros : [])].sort(), ganadores, texto);
			assert.equal(datos.largo.texto, String(largo), texto);
			assert.deepEqual(numeros(datos.posiciones), posicionesDe(trozo, texto), texto);
		}
	}
});

test('desplegado es el trie de sufijos: un nodo por cada trozo distinto', () => {
	for (let semilla = 1; semilla <= 40; semilla++) {
		const texto = textoAlAzar(semilla) + '$';
		const sesion = sesionCon(texto.slice(0, -1));
		sesion.ejecutar('desplegar');
		const abierto = sesion.traza.find(c => c.clave === 'desplegar.abre');
		assert.deepEqual(Object.keys(nodosDibujados(abierto.figura)).sort(), ['', ...trozosDe(texto)].sort(), texto);
		assert.equal(abierto.datos.total.texto, String(trozosDe(texto).size + 1), texto);
		assert.deepEqual(nodosDibujados(ultima(sesion).figura), nodosNecesarios(texto), 'al plegarlo queda como estaba');
	}
});
