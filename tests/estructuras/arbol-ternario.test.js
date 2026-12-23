import test from 'node:test';
import assert from 'node:assert/strict';
import ternario from '../../sitio/app/estructuras/textos/arbol-ternario/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { alAzar } from '../kit/bateria.js';

// ---- Referencia: un conjunto de palabras y todos sus comienzos --------------------

const SEMILLAS = 20;
const orden = new Intl.Collator('es').compare;
const enOrden = palabras => [...palabras].sort(orden);
const comienzos = palabras => new Set([...palabras].flatMap(p => [...p].map((_, i) => p.slice(0, i + 1))));

const clavesDe = sesion => sesion.traza.map(c => c.clave);
const ultima = sesion => sesion.traza.at(-1);
const hacer = (sesion, nombre, ...palabras) => palabras.forEach(palabra => sesion.ejecutar(nombre, { palabra }));

function sesionCon(...palabras) {
	const sesion = new Sesion(ternario);
	hacer(sesion, 'insertar', ...palabras);
	return sesion;
}

/**
 * Comparaciones que cuesta encontrar una palabra, sin construir ningún árbol. Al
 * buscar una letra entre las que llegaron a su mismo sitio, estorba cada una que
 * llegó antes y que no tiene en medio a otra todavía más antigua.
 */
function comparacionesDe(palabra, llegadas) {
	return [...palabra].reduce((suma, letra, i) => {
		const mismas = [...new Set(llegadas.filter(p => p.length > i && p.startsWith(palabra.slice(0, i))).map(p => p[i]))];
		const antes = mismas.slice(0, mismas.indexOf(letra));
		const enMedio = (x, a, b) => orden(x, a) * orden(x, b) < 0;
		return suma + 1 + antes.filter((y, k) => !antes.slice(0, k).some(z => enMedio(z, y, letra))).length;
	}, 0);
}

/** Lee las palabras mirando solo el dibujo: nodos, contornos dobles y enlaces. */
function palabrasDibujadas({ piezas }) {
	const raiz = piezas.get(piezas.get('puntero:raíz').a);
	const seguir = (nodo, salida) => {
		const enlace = piezas.get(`${nodo.clave}.${salida}`);
		const hijo = enlace && piezas.get(enlace.a);
		return hijo?.tipo === 'nodo' ? hijo : null;
	};
	const leer = (nodo, antes) => (nodo ? [
		...leer(seguir(nodo, 'menor'), antes),
		...(nodo.doble ? [antes + nodo.texto] : []),
		...leer(seguir(nodo, 'igual'), antes + nodo.texto),
		...leer(seguir(nodo, 'mayor'), antes)
	] : []);
	return raiz.tipo === 'nodo' ? leer(raiz, '') : [];
}

// ---- Pruebas ------------------------------------------------------------------------

test('guarda, encuentra y olvida lo mismo que un conjunto', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		const guardadas = new Set();
		alAzar(ternario, 'clasico', { semilla, operaciones: 70, revisar(sesion, contexto, nombre, { palabra }) {
			const claves = clavesDe(sesion);
			const estaba = guardadas.has(palabra);
			if (nombre === 'insertar' && !claves.includes('lleno')) {
				assert.equal(claves.includes('insertar.repetida'), estaba, contexto);
				guardadas.add(palabra);
			}
			if (nombre === 'buscar') {
				assert.equal(claves.includes('buscar.si'), estaba, contexto);
				assert.equal(claves.includes('buscar.prefijo'), !estaba && comienzos(guardadas).has(palabra), contexto);
			}
			if (nombre === 'eliminar') {
				assert.equal(claves.includes('eliminar.marca'), estaba, contexto);
				guardadas.delete(palabra);
			}
			if (nombre === 'vaciar') {
				guardadas.clear();
			}
			assert.deepEqual(sesion.modelo.palabras(), enOrden(guardadas), contexto);
			assert.equal(sesion.modelo.nodos().length, comienzos(guardadas).size, `${contexto}: un nodo por comienzo distinto, ni uno de sobra`);
		} });
	}
});

test('autocompletar y leer todas sacan justo las que tocan, por orden alfabético', () => {
	let hechas = 0;
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(ternario, 'clasico', { semilla: semilla + 100, revisar(sesion, contexto, nombre, { palabra = '' }) {
			if (!['autocompletar', 'listar'].includes(nombre)) {
				return;
			}
			const esperadas = enOrden(sesion.modelo.palabras().filter(p => p.startsWith(palabra)));
			const salida = [...ultima(sesion).figura.piezas.values()].filter(p => p.clave.startsWith('salida/s')).map(p => p.texto);
			assert.deepEqual(salida, esperadas, contexto);
			hechas += esperadas.length > 1 ? 1 : 0;
		} });
	}
	assert.ok(hechas > SEMILLAS);
});

test('si nada continúa al prefijo, no se habla de ningún recuadro', () => {
	const sesion = sesionCon('sol', 'mar', 'marea');
	hacer(sesion, 'autocompletar', 'sol');
	assert.deepEqual(clavesDe(sesion).slice(-2), ['completar.propia', 'completar.sola']);
	hacer(sesion, 'autocompletar', 'mar');
	assert.equal(clavesDe(sesion).at(-1), 'completar.fin');
	assert.ok(ultima(sesion).figura.piezas.has('zona'));
});

test('buscar cuesta una comparación por letra y otra por cada letra que estorba', () => {
	const letras = 'abcdeñ';
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		// Palabras muy parecidas, para que compitan muchas letras por el mismo sitio.
		const palabras = [...new Set(Array.from({ length: 10 }, (_, i) => [0, 1, 2].map(k => letras[(semilla * 7 + i * i * (k + 3) + k * i) % letras.length]).join('')))];
		const sesion = sesionCon(...palabras);
		for (const palabra of palabras) {
			hacer(sesion, 'buscar', palabra);
			assert.equal(ultima(sesion).cuenta.comparaciones, comparacionesDe(palabra, palabras), `semilla ${semilla}, «${palabra}» en ${palabras}`);
		}
	}
});

test('por orden alfabético sale una escalera; empezando por la del medio, no', () => {
	const palabras = ['ala', 'eco', 'luz', 'paz', 'uva'];
	const coste = llegadas => {
		const sesion = sesionCon(...llegadas);
		hacer(sesion, 'buscar', 'uva');
		return ultima(sesion).cuenta.comparaciones;
	};
	assert.equal(coste(palabras), 7);
	assert.equal(coste(['luz', 'eco', 'paz', 'ala', 'uva']), 5);
});

test('la cinta solo avanza cuando se acierta una letra', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(ternario, 'clasico', { semilla: semilla + 200, operaciones: 30, revisar(sesion, contexto) {
			let leidas = 0;
			for (const { clave, figura } of sesion.traza.filter(c => /^bajar/.test(c.clave))) {
				const ahora = [...figura.piezas.values()].filter(p => p.clave.startsWith('cinta[') && p.tono === 'tenue').length;
				assert.equal(ahora - leidas, /igual|ultima/.test(clave) ? 1 : 0, `${contexto}: ${clave}`);
				leidas = ahora;
			}
		} });
	}
});

test('el dibujo de cada paso enseña las palabras que hay, y cada salida va hacia su lado', () => {
	for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
		alAzar(ternario, 'clasico', { semilla: semilla + 300, operaciones: 25, revisar(sesion, contexto) {
			sesion.traza.forEach(({ figura, descripcion }, i) => {
				const descritas = descripcion.match(/guardadas: ([^.]*)\./)?.[1].split(', ').filter(Boolean) || [];
				assert.deepEqual(palabrasDibujadas(figura), descritas, `${contexto}, paso ${i + 1}`);
				for (const p of figura.piezas.values()) {
					const salida = p.tipo === 'arista' && /^n\d+\.(\w+)$/.exec(p.clave)?.[1];
					if (salida) {
						const [de, a] = [figura.piezas.get(p.de), figura.piezas.get(p.a)];
						assert.equal(Math.sign(a.y - de.y), { menor: -1, igual: 0, mayor: 1 }[salida], `${contexto}: ${p.clave}`);
						assert.ok(a.x > de.x, `${contexto}: ${p.clave}`);
					}
				}
			});
		} });
	}
});

test('al eliminar, un nodo desaparece, deja subir a otro o encuentra relevo', () => {
	const hoja = sesionCon('sol', 'mar', 'sal');
	hacer(hoja, 'eliminar', 'mar');
	assert.ok(clavesDe(hoja).includes('eliminar.hojaLado'));
	assert.equal(ultima(hoja).cuenta.borrados, 3);

	const unLado = sesionCon('sol', 'mar', 'casa');
	hacer(unLado, 'eliminar', 'sol');
	assert.ok(clavesDe(unLado).includes('eliminar.sube'));
	assert.equal(unLado.modelo.raiz.v, 'm');

	// La que sigue a la «m» no es la «s», que cuelga de ella, sino la «p».
	const dosLados = sesionCon('mes', 'casa', 'sol', 'pan', 'rosa');
	hacer(dosLados, 'eliminar', 'mes');
	assert.deepEqual(clavesDe(dosLados).slice(-2), ['eliminar.busca', 'eliminar.relevaDeja']);
	assert.equal(dosLados.modelo.raiz.v, 'p');
	assert.deepEqual([dosLados.modelo.raiz.menor.v, dosLados.modelo.raiz.mayor.v, dosLados.modelo.raiz.mayor.menor.v], ['c', 's', 'r']);

	const sinDejar = sesionCon('mes', 'casa', 'sol');
	hacer(sinDejar, 'eliminar', 'mes');
	assert.equal(clavesDe(sinDejar).at(-1), 'eliminar.releva');

	const dentro = sesionCon('casa', 'casas');
	hacer(dentro, 'eliminar', 'casa');
	assert.equal(ultima(dentro).cuenta.borrados, undefined, '«casas» sigue pasando por ahí');
	hacer(dentro, 'eliminar', 'casas');
	assert.equal(dentro.modelo.raiz, null);
});

test('la cuenta de salidas vacías es la que se ve', () => {
	const sesion = sesionCon('mesa', 'casa', 'caso', 'pan', 'sol');
	sesion.ejecutar('contarVacias', {});
	const { figura, datos } = sesion.traza[0];
	const puntos = [...figura.piezas.values()].filter(p => p.forma === 'punto').length;
	assert.equal(datos.vacias.texto, String(puntos));
	assert.equal(puntos, 2 * comienzos(sesion.modelo.palabras()).size + 1);
});
