// El veredicto y las parejas se comparan con una cuenta que no usa ninguna pila:
// tachar una y otra vez las parejas que están juntas.

import test from 'node:test';
import assert from 'node:assert/strict';
import estructura from '../../sitio/app/estructuras/pilas/simbolos-balanceados/index.js';
import { MAXIMO } from '../../sitio/app/estructuras/pilas/simbolos-balanceados/modelo.js';
import { inventarTexto } from '../../sitio/app/estructuras/pilas/simbolos-balanceados/inventar.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { rellenar } from '../../sitio/app/nucleo/textos.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;
const CIERRE = { '(': ')', '[': ']', '{': '}' };

function comprobar(valor) {
	const sesion = new Sesion(estructura);
	sesion.ejecutar('comprobar', { valor });
	return sesion;
}

// ---- La referencia --------------------------------------------------------------

/** Lo que no se puede tachar. */
function tachar(texto) {
	const limpio = texto.replace(/[^()[\]{}]/g, '');
	const menos = limpio.replace(/\(\)|\[\]|\{\}/, '');
	return menos === limpio ? limpio : tachar(menos);
}

/** Qué tiene que pasar: el final esperado y dónde se detecta. */
function esperado(texto) {
	const simbolos = [...texto];
	for (let k = 0; k < simbolos.length; k++) {
		if (/[)\]}]/.test(tachar(texto.slice(0, k + 1)))) {
			return { final: tachar(texto.slice(0, k)) === '' ? 'error.sobra' : 'error.cruzado', lugar: k };
		}
	}
	const pendientes = tachar(texto);
	if (pendientes === '') {
		return { final: !texto ? 'vacio' : /[()[\]{}]/.test(texto) ? 'fin.bien' : 'sinSimbolos' };
	}
	return { final: pendientes.length === 1 ? 'fin.falta' : 'fin.faltan', pendientes };
}

/** La pareja de una apertura es el primer cierre suyo que deja dentro un trozo bien escrito. */
function parejasDe(texto, hasta) {
	const parejas = [];
	for (let i = 0; i < hasta; i++) {
		for (let j = i + 1; j < hasta && CIERRE[texto[i]]; j++) {
			if (texto[j] === CIERRE[texto[i]] && tachar(texto.slice(i + 1, j)) === '') {
				parejas.push(`${i}-${j}`);
				break;
			}
		}
	}
	return parejas.sort();
}

function revisar(sesion, texto, contexto) {
	const { modelo, traza } = sesion;
	const { final, lugar, pendientes = '' } = esperado(texto);
	const ultimo = traza.at(-1);
	assert.equal(ultimo.clave, final, contexto);
	assert.equal(modelo.correcto, tachar(texto) === '', `${contexto}: veredicto`);
	if (lugar !== undefined) {
		assert.equal(ultimo.datos.lugar.texto, String(lugar), `${contexto}: lugar del error`);
		assert.equal(modelo.cuenta.leidos, lugar + 1, `${contexto}: se deja de leer en el error`);
	}
	else {
		assert.equal(modelo.pila.map(s => s.v).join(''), pendientes, `${contexto}: lo que queda en la pila`);
		assert.equal(modelo.cuenta.leidos || 0, texto.length, `${contexto}: se lee entero`);
	}
	assert.deepEqual(modelo.parejas.map(p => `${p.abre.lugar}-${p.cierra.lugar}`).sort(), parejasDe(texto, lugar ?? texto.length), `${contexto}: parejas`);
	return final;
}

// ---- Pruebas ----------------------------------------------------------------------

test('textos al azar: el veredicto, el lugar del error y las parejas son los que tocan', () => {
	const vistos = new Set();
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(estructura, 'texto', { semilla, revisar(sesion, contexto, nombre, { valor }) {
			vistos.add(revisar(sesion, valor, contexto));
		} });
	}
	for (const final of ['fin.bien', 'fin.falta', 'fin.faltan', 'error.sobra', 'error.cruzado']) {
		assert.ok(vistos.has(final), `las pruebas al azar no han pasado por ${final}`);
	}
});

test('todos los textos de hasta cinco símbolos con paréntesis y corchetes', () => {
	const probar = texto => {
		revisar(comprobar(texto), texto, `«${texto}»`);
		if (texto.length < 5) {
			['(', ')', '[', ']'].forEach(s => probar(texto + s));
		}
	};
	probar('');
});

test('los casos de los libros', () => {
	const casos = {
		'{[()()]}': 'fin.bien', '([)]': 'error.cruzado', '(()': 'fin.falta', '())': 'error.sobra', '': 'vacio', 'hola': 'sinSimbolos',
		')(': 'error.sobra', '((': 'fin.faltan', '(a+b)×[c−d]': 'fin.bien', '[(])': 'error.cruzado', ')': 'error.sobra', '{': 'fin.falta'
	};
	for (const [texto, final] of Object.entries(casos)) {
		assert.equal(comprobar(texto).traza.at(-1).clave, final, `«${texto}»`);
	}
});

test('en cada paso, la pila guarda lo que está abierto y ningún símbolo se dibuja dos veces', () => {
	const azar = crearAzar(77);
	for (let k = 0; k < 60; k++) {
		const texto = inventarTexto(azar);
		const sesion = comprobar(texto);
		for (const { figura, clave, cuenta } of sesion.traza) {
			// Un cierre recién leído todavía no ha sacado a nadie de la pila.
			const sinResolver = clave === 'cierra.mira' || clave.startsWith('error.') ? 1 : 0;
			const contexto = `«${texto}», ${clave}`;
			const piezas = [...figura.piezas.values()];
			const enPila = piezas.filter(p => p.tipo === 'casilla' && /^pila\[/.test(p.id) && p.tono === 'normal').length;
			assert.equal(enPila, tachar(texto.slice(0, (cuenta.leidos || 0) - sinResolver)).length, `${contexto}: altura de la pila`);
			// Cada símbolo está en un solo sitio: en el texto, en la pila o ya pasado de largo.
			const enTexto = piezas.filter(p => p.tipo === 'casilla' && /^texto\[/.test(p.id));
			const apagados = enTexto.filter(p => p.texto !== undefined).length;
			const sueltos = piezas.filter(p => p.tipo === 'valor').length;
			assert.equal(sueltos + apagados - enPila, [...texto].length, `${contexto}: símbolos dibujados`);
			const cima = figura.piezas.get('puntero:cima');
			assert.equal(cima?.a, enPila ? `pila[${enPila - 1}]` : undefined, `${contexto}: cima`);
		}
	}
});

test('cada pregunta da por buena la respuesta cierta', () => {
	const respuesta = (texto, clave) => {
		const cuadro = comprobar(texto).traza.find(c => c.clave === clave);
		return rellenar(estructura.textos[clave].pregunta.opciones[cuadro.respuesta], cuadro.datos);
	};
	assert.equal(respuesta('()', 'cierra.encaja'), 'Son pareja: ( sale de la pila');
	assert.equal(respuesta('(]', 'error.cruzado'), 'No encajan: el texto está mal');
	assert.equal(respuesta(')', 'error.sobra'), 'Parar: el texto está mal');
	assert.equal(respuesta('()', 'fin.bien'), 'Sí: cada uno ha encontrado su pareja');
	assert.equal(respuesta('(', 'fin.falta'), 'No: alguien se ha quedado sin cerrar');
	assert.equal(respuesta('((', 'fin.faltan'), 'No: alguien se ha quedado sin cerrar');
});

test('los espacios no cuentan y un texto demasiado largo no cambia nada', () => {
	const sesion = comprobar(' ( a [ ] ) ');
	assert.equal(sesion.modelo.texto, '(a[])');
	assert.equal(sesion.modelo.correcto, true);
	const antes = sesion.modelo.texto;
	sesion.ejecutar('comprobar', { valor: '('.repeat(MAXIMO + 1) });
	assert.deepEqual(sesion.traza.map(c => c.clave), ['largo']);
	assert.equal(sesion.modelo.texto, antes);
	sesion.ejecutar('comprobar', { valor: '('.repeat(MAXIMO) });
	assert.equal(sesion.modelo.pila.length, MAXIMO);
});

test('el trabajo crece con el largo del texto y nada más', () => {
	for (const texto of ['(((())))', '()()()()', '([{x}])a']) {
		const { cuenta } = comprobar(texto).modelo;
		assert.equal(cuenta.leidos, texto.length, texto);
		assert.ok(cuenta.comparaciones <= texto.length / 2, texto);
	}
});

test('los textos que se proponen caben y la mitad, más o menos, están bien', () => {
	const azar = crearAzar(5);
	const textos = Array.from({ length: 400 }, () => inventarTexto(azar));
	assert.ok(textos.every(t => t.length >= 1 && [...t].length <= MAXIMO), 'alguno no cabe');
	const bien = textos.filter(t => tachar(t) === '').length;
	assert.ok(bien > 140 && bien < 280, `están bien ${bien} de 400`);
});
