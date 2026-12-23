import test from 'node:test';
import assert from 'node:assert/strict';
import rapida from '../../sitio/app/estructuras/ordenacion/ordenacion-rapida/index.js';
import { Sesion } from '../../sitio/app/nucleo/sesion.js';
import { crearAzar } from '../../sitio/app/nucleo/azar.js';
import { alAzar } from '../kit/bateria.js';

const VARIANTES = Object.keys(rapida.variantes);
const PIVOTES = ['ultimo', 'primero', 'mediana'];

// ---- Referencias ----------------------------------------------------------------

const valores = datos => datos.map(d => d.v);
const ids = datos => datos.map(d => d.id);
const crecientes = numeros => [...numeros].sort((a, b) => a - b);

/** Cambiar una casilla consigo misma no cuenta. */
function cambiar(a, i, j, cuenta) {
	[a[i], a[j]] = [a[j], a[i]];
	cuenta.intercambios += i === j ? 0 : 1;
}

function posicionDelPivote(a, p, r, eleccion) {
	if (eleccion !== 'mediana') {
		return eleccion === 'ultimo' ? r : p;
	}
	const q = Math.floor((p + r) / 2);
	return [p, q, r].sort((i, j) => a[i] - a[j])[1];
}

/** PARTITION de Lomuto como en los libros, con la comparación estricta. */
function repartoLomuto(a, p, r, cuenta) {
	const x = a[r];
	let i = p - 1;
	for (let j = p; j < r; j++) {
		cuenta.comparaciones++;
		if (a[j] < x) {
			i++;
			cambiar(a, i, j, cuenta);
		}
	}
	cambiar(a, i + 1, r, cuenta);
	return [[p, i], [i + 2, r]];
}

/** PARTITION de Hoare como en los libros: devuelve j y corta detrás. */
function repartoHoare(a, p, r, cuenta) {
	const x = a[p];
	let i = p - 1;
	let j = r + 1;
	for (;;) {
		do { i++; cuenta.comparaciones++; } while (a[i] < x);
		do { j--; cuenta.comparaciones++; } while (a[j] > x);
		if (i >= j) {
			return [[p, j], [j + 1, r]];
		}
		cambiar(a, i, j, cuenta);
	}
}

/** La versión recursiva de siempre. Los tramos de dos se comparan sin más. */
function referencia(variante, eleccion, lista) {
	const a = [...lista];
	const cuenta = { comparaciones: 0, intercambios: 0, cortes: [] };
	const ordenar = (p, r) => {
		if (p >= r) {
			return;
		}
		if (r - p === 1) {
			cuenta.comparaciones++;
			if (a[p] > a[r]) { cambiar(a, p, r, cuenta); }
			return;
		}
		cuenta.comparaciones += eleccion === 'mediana' ? 3 : 0;
		cambiar(a, posicionDelPivote(a, p, r, eleccion), variante === 'lomuto' ? r : p, cuenta);
		const partes = (variante === 'lomuto' ? repartoLomuto : repartoHoare)(a, p, r, cuenta);
		cuenta.cortes.push(partes);
		partes.forEach(([desde, hasta]) => ordenar(desde, hasta));
	};
	ordenar(0, a.length - 1);
	return { a, ...cuenta };
}

function sesionCon(variante, pivote, lista) {
	const sesion = new Sesion(rapida, { variante, parametros: { pivote } });
	sesion.ejecutar('cargar', { valores: lista });
	return sesion;
}

function ordenar(variante, pivote, lista) {
	const sesion = sesionCon(variante, pivote, lista);
	sesion.ejecutar('ordenar');
	const { comparaciones = 0, intercambios = 0 } = sesion.traza.at(-1).cuenta;
	return { modelo: sesion.modelo, traza: sesion.traza, claves: sesion.traza.map(c => c.clave), comparaciones, intercambios };
}

function listasAlAzar(cuantas) {
	const azar = crearAzar(77);
	return Array.from({ length: cuantas }, (_, k) => {
		const tope = k % 3 === 0 ? 4 : 99;
		return Array.from({ length: azar.entre(2, 10) }, () => azar.entre(1, tope));
	});
}

const porCombinacion = hacer => VARIANTES.forEach(variante => PIVOTES.forEach(pivote => hacer(variante, pivote)));

// ---- Al azar --------------------------------------------------------------------

/**
 * Entre tramo y tramo, cada pendiente contiene justo los valores que acabarán en
 * sus casillas, y todo lo que no está pendiente ya está en su sitio.
 */
function revisarReparto(m, final, contexto) {
	const cubiertas = new Set();
	for (const { desde, hasta } of m.pendientes) {
		assert.ok(hasta > desde, `${contexto}: un tramo pendiente con menos de dos valores`);
		assert.deepEqual(crecientes(valores(m.casillas.slice(desde, hasta + 1))), final.slice(desde, hasta + 1), `${contexto}: tramo de ${desde} a ${hasta}`);
		for (let i = desde; i <= hasta; i++) {
			assert.ok(!cubiertas.has(i), `${contexto}: la posición ${i} está en dos tramos`);
			cubiertas.add(i);
		}
	}
	m.casillas.forEach((d, i) => {
		if (!cubiertas.has(i) && m.casillas.length > 1) {
			assert.ok(m.definitivos[i], `${contexto}: la posición ${i} no está ni pendiente ni terminada`);
			assert.equal(d.v, final[i], `${contexto}: la posición ${i} no era definitiva`);
		}
	});
}

for (const variante of VARIANTES) {
	test(`${variante}: ordena lo mismo que el sort de siempre, también tramo a tramo`, () => {
		for (const pivote of PIVOTES) {
			for (let semilla = 1; semilla <= 15; semilla++) {
				let llegada = new Sesion(rapida, { variante, parametros: { pivote } }).modelo.casillas;
				alAzar(rapida, variante, { semilla, operaciones: 50, parametros: { pivote }, revisar(sesion, contexto, nombre) {
					const { modelo: m } = sesion;
					if (nombre === 'cargar' || nombre === 'generar') {
						llegada = [...m.casillas];
						assert.equal(m.terminado, false, contexto);
						return;
					}
					const final = crecientes(valores(llegada));
					assert.deepEqual(ids(m.casillas).sort(), ids(llegada).sort(), `${contexto}: se ha perdido algún valor`);
					assert.equal(m.tramo ?? m.pivote ?? m.izq ?? m.der, null, `${contexto}: queda algo a medias`);
					revisarReparto(m, final, contexto);
					if (nombre === 'ordenar') {
						assert.equal(m.terminado, true, contexto);
					}
					if (m.terminado) {
						assert.deepEqual(valores(m.casillas), final, contexto);
					}
				} });
			}
		}
	});
}

test('compara, cambia y corta igual que la versión recursiva de los libros', () => {
	porCombinacion((variante, pivote) => {
		for (const lista of listasAlAzar(80)) {
			const esperado = referencia(variante, pivote, lista);
			const donde = `${variante}, ${pivote}, ${lista}`;
			const sesion = sesionCon(variante, pivote, lista);
			const cortes = [];
			while (!sesion.modelo.terminado) {
				const antes = sesion.modelo.pendientes.at(-1);
				sesion.ejecutar('vuelta');
				if (antes.hasta - antes.desde > 1) {
					cortes.push([antes, sesion.modelo.pendientes.filter(t => t.desde >= antes.desde && t.hasta <= antes.hasta).map(t => [t.desde, t.hasta])]);
				}
			}
			assert.deepEqual(valores(sesion.modelo.casillas), esperado.a, donde);
			assert.equal(sesion.modelo.trabajo.comparaciones, esperado.comparaciones, donde);
			assert.equal(sesion.modelo.trabajo.intercambios, esperado.intercambios, donde);
			// En la pila, el de la izquierda queda encima; en la recursión se atiende primero.
			assert.deepEqual(cortes.map(([, nuevos]) => nuevos.reverse()), esperado.cortes.map(partes => partes.filter(([p, r]) => r > p)), donde);
		}
	});
});

// ---- Lo que promete cada variante ---------------------------------------------------

test('Lomuto: con datos ya ordenados y el último de pivote, compara todas las parejas', () => {
	for (let n = 2; n <= 10; n++) {
		const lista = Array.from({ length: n }, (_, i) => i + 1);
		assert.equal(ordenar('lomuto', 'ultimo', lista).comparaciones, n * (n - 1) / 2, `${n} valores`);
		assert.equal(ordenar('lomuto', 'primero', lista.toReversed()).comparaciones, n * (n - 1) / 2, `${n} valores al revés`);
		assert.equal(ordenar('lomuto', 'ultimo', Array(n).fill(5)).comparaciones, n * (n - 1) / 2, `${n} iguales`);
	}
	assert.ok(ordenar('lomuto', 'mediana', [1, 2, 3, 4, 5, 6, 7, 8]).comparaciones < 28);
});

test('Lomuto: tras cada reparto, el pivote queda entre los menores y los demás', () => {
	for (const pivote of PIVOTES) {
		for (const lista of listasAlAzar(60)) {
			const sesion = sesionCon('lomuto', pivote, lista);
			while (!sesion.modelo.terminado) {
				const { desde, hasta } = sesion.modelo.pendientes.at(-1);
				sesion.ejecutar('vuelta');
				if (hasta - desde > 1) {
					const v = valores(sesion.modelo.casillas);
					const alguno = Array.from({ length: hasta - desde + 1 }, (_, k) => desde + k)
						.some(i => sesion.modelo.definitivos[i] && v.slice(desde, i).every(x => x < v[i]) && v.slice(i + 1, hasta + 1).every(x => x >= v[i]));
					assert.ok(alguno, `${pivote}, ${lista}, de ${desde} a ${hasta}`);
				}
			}
		}
	}
});

test('Hoare: los dos lados siempre tienen a alguien, y con todos iguales corta por la mitad', () => {
	for (const pivote of PIVOTES) {
		for (const lista of listasAlAzar(60)) {
			referencia('hoare', pivote, lista).cortes.forEach(([[p, j], [k, r]]) => assert.ok(p <= j && k <= r, `${pivote}, ${lista}`));
		}
		for (let n = 3; n <= 10; n++) {
			const sesion = sesionCon('hoare', pivote, Array(n).fill(6));
			sesion.ejecutar('vuelta');
			const corte = sesion.traza.find(c => ['hoare.cruzan', 'hoare.juntan'].includes(c.clave));
			assert.equal(corte.datos.corte.texto, String(Math.ceil(n / 2) - 1), `${n} iguales`);
		}
	}
});

test('la pila atiende primero al tramo de la izquierda', () => {
	porCombinacion((variante, pivote) => {
		for (const lista of listasAlAzar(40)) {
			const sesion = sesionCon(variante, pivote, lista);
			while (!sesion.modelo.terminado) {
				const inicios = sesion.modelo.pendientes.map(t => t.desde);
				assert.deepEqual(inicios, [...inicios].sort((a, b) => b - a), `${variante}, ${pivote}, ${lista}`);
				sesion.ejecutar('vuelta');
			}
		}
	});
});

test('lo que se cuenta de los repetidos es verdad', () => {
	porCombinacion((variante, pivote) => {
		for (const lista of listasAlAzar(60)) {
			const { modelo, claves } = ordenar(variante, pivote, lista);
			const adelanta = modelo.casillas.some((d, i) => i > 0 && modelo.casillas[i - 1].v === d.v && modelo.casillas[i - 1].texto > d.texto);
			const esperado = new Set(lista).size === lista.length ? undefined : adelanta ? 'repetidos.cambian' : 'repetidos.suerte';
			assert.equal(claves.find(c => c.startsWith('repetidos.')), esperado, `${variante}, ${pivote}, ${lista}`);
		}
	});
});

// ---- El dibujo -----------------------------------------------------------------------

test('el dibujo enseña cada valor en su casilla, y las zonas dicen la verdad', () => {
	porCombinacion((variante, pivote) => {
		for (const lista of [[5, 2, 8, 4, 7, 1, 9], [6, 6, 6, 6], [3, 1, 2], [1, 2, 3, 4, 5]]) {
			for (const { figura, clave } of ordenar(variante, pivote, lista).traza) {
				const piezas = [...figura.piezas.values()];
				const donde = `${variante}, ${pivote}, ${lista}, ${clave}`;
				const barras = piezas.filter(p => p.tipo === 'barra').sort((a, b) => a.x - b.x);
				assert.equal(barras.length, lista.length, donde);
				assert.equal(new Set(barras.map(b => b.x)).size, lista.length, `${donde}: dos barras en la misma columna`);
				const senal = piezas.find(p => p.clave === 'puntero:pivote');
				if (senal) {
					const x = Number.parseInt(figura.piezas.get(senal.a).texto, 10);
					const numeros = tono => barras.filter(b => b.tono === tono).map(b => Number.parseInt(b.texto, 10));
					assert.ok(numeros('a').every(v => (variante === 'lomuto' ? v < x : v <= x)), donde);
					assert.ok(numeros('b').every(v => v >= x), donde);
				}
			}
		}
	});
});
