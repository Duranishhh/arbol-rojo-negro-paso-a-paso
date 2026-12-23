import test from 'node:test';
import assert from 'node:assert/strict';
import dinamico from '../../sitio/app/estructuras/arreglos/arreglo-dinamico/index.js';
import { TOPE } from '../../sitio/app/estructuras/arreglos/arreglo-dinamico/modelo.js';
import { alAzar } from '../kit/bateria.js';

const SEMILLAS = 20;

const CASOS = [
	['duplicar', { inicial: 1 }], ['duplicar', { inicial: 2 }], ['duplicar', { inicial: 4 }], ['duplicar', { inicial: 8 }],
	['sumar', {}], ['encoger', { umbral: 4 }], ['encoger', { umbral: 2 }]
];

/** La misma política, llevada solo con números y un arreglo normal. */
class Referencia {
	constructor(variante, { inicial = 4, umbral = 4 }) {
		Object.assign(this, { variante, inicial, umbral, valores: [], capacidad: inicial, copias: 0, escrituras: 0, operaciones: 0 });
	}

	anadir(valor) {
		if (this.valores.length === TOPE) {
			return;
		}
		this.operaciones++;
		if (this.valores.length === this.capacidad) {
			this.mudar(this.variante === 'sumar' ? this.capacidad + 4 : this.capacidad * 2);
		}
		this.valores.push(valor);
		this.escrituras++;
	}

	quitar() {
		if (this.valores.length === 0) {
			return;
		}
		this.operaciones++;
		this.valores.pop();
		const n = this.valores.length;
		const toca = this.umbral === 4 ? n < this.capacidad / 4 : n <= this.capacidad / 2;
		if (this.variante === 'encoger' && this.capacidad > this.inicial && toca) {
			this.mudar(this.capacidad / 2);
		}
	}

	mudar(capacidad) {
		this.capacidad = capacidad;
		this.copias += this.valores.length;
		this.escrituras += this.valores.length;
	}
}

for (const [variante, parametros] of CASOS) {
	const nombre = `${variante} ${JSON.stringify(parametros)}`;

	test(`${nombre}: mismos valores, capacidad y copias que la cuenta a mano`, () => {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			let r = new Referencia(variante, parametros);
			alAzar(dinamico, variante, { semilla, operaciones: 90, parametros, revisar({ modelo, traza }, contexto, operacion, args) {
				const antes = { ...r, n: r.valores.length };
				if (operacion === 'anadir') { r.anadir(args.valor); }
				if (operacion === 'quitar') { r.quitar(); }
				if (operacion === 'vaciar') { r = new Referencia(variante, parametros); }
				if (operacion === 'rellenar') {
					// Los valores salen del azar: se toman del modelo, pero cuántos y dónde, no.
					modelo.valores().slice(antes.n).forEach(v => r.anadir(v));
					assert.equal(r.valores.length, r.capacidad, `${contexto}: no lo ha llenado`);
				}
				assert.deepEqual(modelo.valores(), r.valores, contexto);
				assert.equal(modelo.capacidad, r.capacidad, `${contexto}: capacidad`);
				assert.deepEqual([modelo.copias, modelo.escrituras, modelo.operaciones], [r.copias, r.escrituras, r.operaciones], `${contexto}: cuentas`);
				if (operacion !== 'vaciar') {
					assert.equal(traza.at(-1).cuenta.copias ?? 0, r.copias - antes.copias, `${contexto}: copias de esta operación`);
				}
				assert.equal(modelo.bloques.filter(Boolean).length, 1, `${contexto}: queda un bloque sin devolver`);
			} });
		}
	});
}

/** Un modelo suelto. ejecutar() devuelve cada paso con una copia del estado. */
function montar(variante, parametros = {}) {
	const m = new dinamico.variantes[variante].modelo();
	m.crear(parametros);
	return {
		m,
		ejecutar(operacion, args = {}) {
			const pasos = [];
			m.cuenta = {};
			m.grabador = { pasos: 0, alPaso: (clave, datos) => pasos.push({ clave, datos, bloques: structuredClone(m.bloques), actual: m.actual, media: m.media, descripcion: m.describir() }) };
			m[operacion](args);
			m.grabador = null;
			return pasos;
		}
	};
}

test('empezando en 1, las mudanzas llegan con el 2.º, el 3.º, el 5.º y el 9.º valor', () => {
	const { m, ejecutar } = montar('duplicar', { inicial: 1 });
	const conMudanza = Array.from({ length: TOPE }, (_, i) => i + 1).filter(valor => ejecutar('anadir', { valor }).some(p => p.clave === 'mudanza.libera'));
	assert.deepEqual(conMudanza, [2, 3, 5, 9]);
	assert.equal(m.copias, 1 + 2 + 4 + 8);
});

test('durante la mudanza no se pierde nadie y el bloque nuevo está en otro sitio', () => {
	for (const [variante, parametros] of CASOS) {
		const { m, ejecutar } = montar(variante, parametros);
		const guion = [...Array.from({ length: TOPE }, (_, i) => ['anadir', { valor: 100 + i }]), ...Array.from({ length: TOPE }, () => ['quitar'])];
		for (const [operacion, args] of guion) {
			const capacidad = m.capacidad;
			const direccion = m.bloque.direccion;
			const pasos = ejecutar(operacion, args);
			const quedan = operacion === 'anadir' ? m.valores().slice(0, -1) : m.valores();
			if (!pasos.some(p => p.clave === 'mudanza.libera')) {
				assert.equal(m.bloque.direccion, direccion, 'cambia de sitio sin mudarse');
				continue;
			}
			for (const { clave, bloques, actual } of pasos) {
				// Los de antes están enteros en el bloque en uso, copiados ya o por copiar.
				const enUso = bloques[actual].casillas.filter(Boolean).map(d => d.v);
				assert.deepEqual(enUso.slice(0, quedan.length), quedan, `${variante}, ${clave}`);
				if (bloques.every(Boolean)) {
					const [a, b] = [...bloques].sort((x, y) => x.direccion - y.direccion);
					assert.ok(a.direccion + 4 * a.casillas.length <= b.direccion, `${variante}, ${clave}: los bloques se pisan`);
				}
			}
			assert.notEqual(m.capacidad, capacidad);
			assert.notEqual(m.bloque.direccion, direccion);
		}
	}
});

test('la media solo cambia al acabar la operación, y la descripción nunca pierde a nadie', () => {
	for (const [variante, parametros] of CASOS) {
		const { m, ejecutar } = montar(variante, parametros);
		const guion = [...Array.from({ length: TOPE }, (_, i) => ['anadir', { valor: 100 + i }]), ...Array.from({ length: TOPE }, () => ['quitar'])];
		for (const [operacion, args] of guion) {
			const antes = m.media;
			const pasos = ejecutar(operacion, args);
			const contexto = `${variante}, ${operacion} con tamaño ${m.tamano}`;
			pasos.slice(0, -1).forEach(p => assert.equal(p.media, antes, `${contexto}, ${p.clave}: la media cambia a medias`));
			assert.equal(pasos.at(-1).media, m.escrituras / m.operaciones, contexto);
			const quedan = operacion === 'anadir' ? m.valores().slice(0, -1) : m.valores();
			pasos.forEach(p => assert.ok(p.descripcion.includes(quedan.join(', ')), `${contexto}, ${p.clave}: ${p.descripcion}`));
		}
	}
});

test('solo se dice «detrás del último» si hay alguien delante', () => {
	for (const [variante, parametros] of CASOS) {
		const { ejecutar } = montar(variante, parametros);
		assert.equal(ejecutar('anadir', { valor: 5 }).at(-1).clave, 'anadir.primero');
		assert.notEqual(ejecutar('anadir', { valor: 6 }).at(-1).clave, 'anadir.primero');
	}
});

test('la media: duplicando y encogiendo en un cuarto no pasa de 3', () => {
	for (const [variante, parametros] of CASOS.filter(([v, p]) => v === 'duplicar' || p.umbral === 4)) {
		for (let semilla = 1; semilla <= SEMILLAS; semilla++) {
			alAzar(dinamico, variante, { semilla, operaciones: 90, parametros, revisar({ modelo }, contexto) {
				assert.ok(modelo.escrituras <= 3 * modelo.operaciones, `${contexto}: media ${modelo.media}`);
			} });
		}
	}
});

test('en la frontera, un cuarto se muda una vez y la mitad se muda siempre', () => {
	const mudanzas = umbral => {
		const { ejecutar } = montar('encoger', { umbral });
		[1, 2, 3, 4].forEach(valor => ejecutar('anadir', { valor }));
		return Array.from({ length: 10 }, (_, i) => ejecutar(i % 2 ? 'quitar' : 'anadir', { valor: 5 })).filter(pasos => pasos.some(p => p.clave === 'mudanza.libera')).length;
	};
	assert.equal(mudanzas(4), 1);
	assert.equal(mudanzas(2), 10);
});

test('los números que dan los textos salen de la cuenta', () => {
	const copias = (n, crecer) => {
		let [capacidad, total] = [4, 0];
		for (let i = 0; i < n; i++) {
			if (i === capacidad) {
				total += i;
				capacidad = crecer(capacidad);
			}
		}
		return total;
	};
	assert.equal(copias(1000, c => c + 4), 124500);
	assert.equal(copias(1000, c => c * 2), 1020);
	assert.equal(copias(13, c => c + 4), 24);
	assert.equal(copias(13, c => c * 2), 12);
});

test('al llegar al tope del dibujo no cambia nada', () => {
	for (const [variante, parametros] of CASOS) {
		const { m, ejecutar } = montar(variante, parametros);
		Array.from({ length: TOPE }, (_, i) => ejecutar('anadir', { valor: i }));
		const antes = [m.valores(), m.operaciones, m.escrituras];
		assert.equal(ejecutar('anadir', { valor: 99 }).at(-1).clave, 'tope');
		assert.deepEqual([m.valores(), m.operaciones, m.escrituras], antes);
		assert.equal(m.aparte, null);
	}
});
