import test from 'node:test';
import assert from 'node:assert/strict';
import ordenado from '../../sitio/app/estructuras/arreglos/arreglo-ordenado/index.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;
const VARIANTES = Object.keys(ordenado.variantes);
const deMenorAMayor = valores => [...valores].sort((a, b) => a - b);

/** Lo que debería pasar, hecho a lo bruto: añadir, volver a ordenar y quitar. */
const REFERENCIA = {
	insertar: (r, capacidad, { valor }) => (r.length < capacidad ? deMenorAMayor([...r, valor]) : r),
	eliminar: (r, _, { valor }) => (r.includes(valor) ? r.toSpliced(r.indexOf(valor), 1) : r),
	cargar: (r, capacidad, { valores }) => (valores.length <= capacidad ? deMenorAMayor(valores) : r),
	vaciar: () => []
};

/** Un modelo suelto con estos valores. ejecutar() devuelve sus pasos y su trabajo. */
function montar(variante, valores) {
	const m = new ordenado.variantes[variante].modelo();
	m.crear({ capacidad: 16 });
	m.cargar({ valores });
	return {
		m,
		ejecutar(operacion, args) {
			const pasos = [];
			m.cuenta = {};
			m.grabador = { pasos: 0, alPaso: (clave, datos, _, { respuesta }) => pasos.push({ clave, datos, respuesta, izq: m.izq, der: m.der, mirando: m.mirando }) };
			m[operacion](args);
			m.grabador = null;
			return { pasos, ultimo: pasos.at(-1), comparaciones: m.cuenta.comparaciones ?? 0, movimientos: m.cuenta.movimientos ?? 0 };
		}
	};
}

/** Arreglos variados: repartidos, con repetidos, exponenciales y con un valor enorme. */
function* ejemplos() {
	for (let n = 1; n <= 16; n++) {
		yield Array.from({ length: n }, (_, i) => 3 * i - 5);
		yield Array.from({ length: n }, (_, i) => Math.floor(i / 3) * 4);
		yield Array.from({ length: n }, (_, i) => Math.min(999, 2 ** i));
		yield Array.from({ length: n }, (_, i) => (i === n - 1 ? 900 : i));
		yield Array.from({ length: n }, () => 7);
	}
}

/** Todos los que están, sus vecinos inmediatos y los de fuera. */
const buscables = valores => new Set([...valores.flatMap(v => [v - 1, v, v + 1]), -999, 999]);

for (const variante of VARIANTES) {
	test(`${variante}: guarda lo mismo que un arreglo que se vuelve a ordenar`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let esperado = null;
			alAzar(ordenado, variante, { semilla, operaciones: 70, revisar({ modelo, historial }, contexto, nombre, args) {
				esperado ??= historial[0].antes.casillas.filter(Boolean).map(d => d.v);
				esperado = REFERENCIA[nombre]?.(esperado, modelo.capacidad, args) ?? esperado;
				assert.deepEqual(modelo.valores(), esperado, contexto);
				assert.equal(modelo.buscado, null, `${contexto}: queda algo fuera de la fila`);
			} });
		}
	});

	test(`${variante}: encuentra lo que está y, si no, dice dónde iría`, () => {
		for (const valores of ejemplos()) {
			const { ejecutar } = montar(variante, valores);
			for (const valor of buscables(valores)) {
				const contexto = `buscar ${valor} en ${valores}`;
				const { ultimo } = ejecutar('buscar', { valor });
				const { posicion } = ultimo.datos;
				if (valores.includes(valor)) {
					assert.match(ultimo.clave, /(igual|Igual|extremo|mitades)$/, contexto);
					assert.equal(valores[posicion], valor, contexto);
				}
				else {
					assert.match(ultimo.clave, /^no\./, contexto);
					assert.equal(posicion, valores.filter(v => v < valor).length, contexto);
				}
			}
		}
	});

	test(`${variante}: nunca descarta el valor que busca y la zona siempre encoge`, () => {
		for (const valores of ejemplos()) {
			const { ejecutar } = montar(variante, valores);
			for (const valor of buscables(valores)) {
				let queda = valores.length;
				for (const { clave, izq, der } of ejecutar('buscar', { valor }).pasos) {
					const contexto = `buscar ${valor} en ${valores}, ${clave}`;
					assert.ok(der - izq + 1 <= queda, `${contexto}: la zona crece`);
					queda = der - izq + 1;
					assert.ok(!valores.includes(valor) || valores.slice(izq, der + 1).includes(valor), `${contexto}: se ha descartado`);
				}
			}
		}
	});

	test(`${variante}: insertar y eliminar mueven justo a los de detrás`, () => {
		for (const valores of ejemplos()) {
			for (const valor of buscables(valores)) {
				const { m, ejecutar } = montar(variante, valores);
				const contexto = `${valor} en ${valores}`;
				if (valores.length < 16) {
					const { movimientos } = ejecutar('insertar', { valor });
					assert.deepEqual(m.valores(), deMenorAMayor([...valores, valor]), `insertar ${contexto}`);
					// Con repetidos puede ir detrás de cualquiera de sus iguales.
					const [mayores, iguales] = [valores.filter(v => v > valor).length, valores.filter(v => v === valor).length];
					assert.ok(movimientos >= mayores && movimientos <= mayores + Math.max(0, iguales - 1), `insertar ${contexto}: ${movimientos} movimientos`);
				}
				const antes = m.valores();
				const { movimientos, ultimo } = ejecutar('eliminar', { valor });
				if (antes.includes(valor)) {
					assert.deepEqual(m.valores(), antes.toSpliced(antes.indexOf(valor), 1), `eliminar ${contexto}`);
					assert.ok(movimientos >= antes.length - 1 - antes.lastIndexOf(valor) && movimientos <= antes.length - 1 - antes.indexOf(valor), `eliminar ${contexto}`);
				}
				else {
					assert.equal(ultimo.clave, 'eliminar.no', contexto);
				}
			}
		}
	});
}

/** Lo que se hace con cada valor: buscarlo y, por mitades, también el primero y cuántos hay. */
const busquedasDe = variante => ['buscar', 'buscarPrimero', 'cuantosHay'].filter(nombre => nombre in ordenado.variantes[variante].operaciones);

test('ninguna frase dice que se sigue cuando ya no queda nada, ni al revés', () => {
	const siguen = /^(lineal\.(menor|tanda)|binaria\.(derecha|izquierda)|(primero|ultimo)\.apunta|interpolacion\.(corto|pasado)|exponencial\.(primera|salta|pasa|pasaUna|seSale)|saltos\.(salta|entra|sigue))$/;
	const acaban = /^(lineal\.(acaba|mayor)|binaria\.cruza|apuntado\.vale|(primero|ultimo)\.seguro|interpolacion\.(fuera|noEs)|exponencial\.(nada|seAcaba)|saltos\.(agotado|solo|acaba|para)|no\..*)$/;
	for (const variante of VARIANTES) {
		for (const valores of ejemplos()) {
			const { ejecutar } = montar(variante, valores);
			for (const valor of buscables(valores)) {
				for (const operacion of busquedasDe(variante)) {
					for (const { clave, izq, der, respuesta } of ejecutar(operacion, { valor }).pasos) {
						const contexto = `${variante}, ${operacion} ${valor} en ${valores}, ${clave}`;
						const quedan = clave === 'lineal.mayor' ? 0 : der - izq + 1;
						assert.ok(!siguen.test(clave) || quedan > 0, `${contexto}: dice que sigue y no queda nada`);
						assert.ok(!acaban.test(clave) || quedan <= 0, `${contexto}: dice que acaba y quedan ${quedan}`);
						if (respuesta === undefined || clave === 'binaria.medio' || clave === 'interpolacion.calcula') {
							continue;
						}
						// La opción correcta también tiene que ser verdad.
						const parar = ordenado.textos[clave].pregunta.opciones[respuesta].startsWith('Parar');
						assert.equal(parar, !siguen.test(clave), `${contexto}: la respuesta buena no casa con el paso`);
					}
				}
			}
		}
	}
});

test('la comparación con ir casilla a casilla cuenta hasta el primero de los iguales', () => {
	for (const valores of ejemplos()) {
		const [lineal, binaria] = [montar('lineal', valores), montar('binaria', valores)];
		for (const valor of new Set(valores)) {
			assert.equal(binaria.ejecutar('buscar', { valor }).ultimo.datos.unaAUna, lineal.ejecutar('buscar', { valor }).comparaciones, `${valor} en ${valores}`);
		}
	}
});

test('la cuenta de la interpolación es la que se escribe', () => {
	for (const valores of ejemplos()) {
		const { ejecutar } = montar('interpolacion', valores);
		for (const valor of buscables(valores)) {
			for (const { datos } of ejecutar('buscar', { valor }).pasos.filter(p => p.clave === 'interpolacion.calcula')) {
				const contexto = `buscar ${valor} en ${valores}`;
				assert.equal(datos.dista, valor - valores[datos.izq], contexto);
				assert.equal(datos.total, valores[datos.der] - valores[datos.izq], contexto);
				assert.equal(datos.posicion, datos.izq + datos.avance, contexto);
				assert.equal(Number.parseInt(datos.exacto, 10), datos.avance, `${contexto}: ${datos.exacto}`);
			}
		}
	}
});

test('cada manera de buscar compara lo que promete como mucho', () => {
	const log = n => Math.floor(Math.log2(n));
	const topes = {
		lineal: n => n,
		binaria: n => log(n) + 1,
		// Los dos extremos y, en cada vuelta, la casilla calculada y el extremo nuevo.
		interpolacion: n => 2 * n,
		exponencial: n => 2 * log(n) + 3,
		saltos: n => Math.ceil(n / Math.floor(Math.sqrt(n))) + Math.floor(Math.sqrt(n)) - 1
	};
	for (const variante of VARIANTES) {
		for (const valores of ejemplos()) {
			const { ejecutar } = montar(variante, valores);
			for (const valor of buscables(valores)) {
				const { comparaciones, ultimo } = ejecutar('buscar', { valor });
				const tope = topes[variante](valores.length);
				assert.ok(comparaciones <= tope, `${variante}, buscar ${valor} en ${valores}: ${comparaciones} comparaciones, y el tope es ${tope}`);
				assert.equal(ultimo.datos.comparaciones, comparaciones, `${variante}: el texto cuenta otra cosa`);
			}
		}
	}
});

test('la lineal compara exactamente hasta donde llega', () => {
	for (const valores of ejemplos()) {
		const { ejecutar } = montar('lineal', valores);
		for (const valor of buscables(valores)) {
			const hasta = valores.findIndex(v => v >= valor);
			assert.equal(ejecutar('buscar', { valor }).comparaciones, hasta < 0 ? valores.length : hasta + 1, `buscar ${valor} en ${valores}`);
		}
	}
});

test('la binaria mira siempre la de en medio, redondeando hacia abajo', () => {
	const { ejecutar } = montar('binaria', [3, 8, 14, 19, 23, 27, 31, 38, 42, 55, 61, 70]);
	const miradas = ejecutar('buscar', { valor: 38 }).pasos.filter(p => p.clave === 'binaria.medio' || p.clave === 'binaria.unica');
	assert.deepEqual(miradas.map(p => p.mirando), [5, 8, 6, 7]);
});

test('con valores bien repartidos, la interpolación acierta con la cuenta exacta', () => {
	const valores = Array.from({ length: 16 }, (_, i) => 10 + 6 * i);
	const { ejecutar } = montar('interpolacion', valores);
	for (const valor of valores.slice(1, -1)) {
		assert.equal(ejecutar('buscar', { valor }).pasos.filter(p => p.clave === 'interpolacion.calcula').length, 1, `buscar ${valor}`);
	}
});

test('los saltos de la exponencial caen en 0, 1, 2, 4 y 8', () => {
	const { ejecutar } = montar('exponencial', Array.from({ length: 16 }, (_, i) => i * 5));
	const saltos = ejecutar('buscar', { valor: 74 }).pasos.filter(p => p.clave.startsWith('exponencial.') && p.mirando !== null);
	assert.deepEqual(saltos.map(p => p.mirando), [0, 1, 2, 4, 8]);
});

test('la exponencial no se deja ningún salto que quepa, y nunca se sale', () => {
	for (let n = 1; n <= 16; n++) {
		const { ejecutar } = montar('exponencial', Array.from({ length: n }, (_, i) => i));
		const miradas = ejecutar('buscar', { valor: 99 }).pasos.filter(p => p.clave.startsWith('exponencial.') && p.mirando !== null).map(p => p.mirando);
		assert.deepEqual(miradas, [0, 1, 2, 4, 8].filter(i => i < n), `con ${n} valores`);
	}
});

test('buscar el primero y contar los repetidos dan lo mismo que mirarlos todos', () => {
	for (const valores of ejemplos()) {
		const { ejecutar } = montar('binaria', valores);
		for (const valor of buscables(valores)) {
			const contexto = `${valor} en ${valores}`;
			const primero = ejecutar('buscarPrimero', { valor });
			const cuantos = ejecutar('cuantosHay', { valor });
			assert.ok(primero.comparaciones <= Math.floor(Math.log2(valores.length)) + 1, contexto);
			if (!valores.includes(valor)) {
				assert.match(primero.ultimo.clave, /^no\./, contexto);
				assert.match(cuantos.ultimo.clave, /^no\./, contexto);
				continue;
			}
			assert.equal(primero.ultimo.datos.posicion, valores.indexOf(valor), contexto);
			assert.equal(cuantos.ultimo.datos.primero, valores.indexOf(valor), contexto);
			assert.equal(cuantos.ultimo.datos.ultimo, valores.lastIndexOf(valor), contexto);
			assert.equal(cuantos.ultimo.datos.cuantos, valores.filter(v => v === valor).length, contexto);
		}
	}
});

test('lo que no cabe no cambia nada', () => {
	for (const variante of VARIANTES) {
		const valores = Array.from({ length: 16 }, (_, i) => i);
		const { m, ejecutar } = montar(variante, valores);
		assert.equal(ejecutar('insertar', { valor: 5 }).ultimo.clave, 'lleno');
		assert.equal(ejecutar('cargar', { valores: [...valores, 16] }).ultimo.clave, 'cargar.noCaben');
		assert.deepEqual(m.valores(), valores);
	}
});
