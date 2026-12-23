import { Modelo } from '../../../nucleo/modelo.js';

export const BITS = 8;
export const BYTES = 4;
/** Los números que se pueden guardar: de 0 a TOTAL − 1. */
export const TOTAL = BITS * BYTES;
const TODO_UNOS = 255;

export const bitDe = (byte, bit) => (byte >> bit) & 1;
export const contarUnos = byte => Array.from({ length: BITS }, (_, bit) => bitDe(byte, bit)).reduce((s, b) => s + b, 0);
export const numerosDe = bytes => Array.from({ length: TOTAL }, (_, n) => n).filter(n => bitDe(bytes[Math.floor(n / BITS)], n % BITS));
const enBytes = pertenece => Array.from({ length: BYTES }, (_, i) => Array.from({ length: BITS }, (_, bit) => (pertenece(i * BITS + bit) ? 1 << bit : 0)).reduce((s, b) => s + b, 0));

const esPrimo = n => n > 1 && !Array.from({ length: n }, (_, d) => d).some(d => d > 1 && n % d === 0);
/** Los conjuntos con los que se puede unir o cruzar el del alumno. */
const OTROS = {
	primos: { nombre: 'los primos', pertenece: esPrimo },
	pares: { nombre: 'los pares', pertenece: n => n % 2 === 0 },
	tercios: { nombre: 'los múltiplos de 3', pertenece: n => n % 3 === 0 }
};

/**
 * Un conjunto de números del 0 al 31. No se guardan los números: cada uno tiene
 * un bit reservado, y ese bit dice si está o no.
 */
export class ArregloBits extends Modelo {
	crear({ otro = 'primos' } = {}) {
		this.bytes = Array(BYTES).fill(0);
		this.otro = { nombre: OTROS[otro].nombre, bytes: enBytes(OTROS[otro].pertenece) };
		// Lo que se tiene entre manos: { valor, byte, bit, filas, viaje }, { conteo } o { conOtro, filas }.
		this.mesa = null;
	}

	// ---- Un número ------------------------------------------------------------

	anadir({ valor }) {
		const { datos, byte, bit, mascara } = this.preparar('anadir', valor);
		const habia = this.bytes[byte];
		const queda = this.combinar('O', habia | mascara);
		const cambia = queda !== habia;
		this.paso(cambia ? 'anadir.o' : 'anadir.oIgual', datos, { activo: [`resultado${bit}`] }, { respuesta: cambia ? 0 : 1 });
		this.guardar(byte, queda);
		this.paso(cambia ? 'anadir.guardar' : 'anadir.igual', datos, { [cambia ? 'nuevo' : 'encontrado']: [casillaDe(valor)] });
	}

	quitar({ valor }) {
		const { datos, byte, bit, mascara } = this.preparar('quitar', valor);
		const habia = this.bytes[byte];
		const queda = this.combinar('Y', habia & mascara);
		const cambia = queda !== habia;
		this.paso(cambia ? 'quitar.y' : 'quitar.yIgual', datos, { activo: [`resultado${bit}`] }, { respuesta: cambia ? 0 : 1 });
		this.guardar(byte, queda);
		this.paso(cambia ? 'quitar.guardar' : 'quitar.igual', datos, { [cambia ? 'borrar' : 'activo']: [casillaDe(valor)] });
	}

	consultar({ valor }) {
		const { datos, byte, bit, mascara } = this.preparar('consultar', valor);
		const esta = this.combinar('Y', this.bytes[byte] & mascara) !== 0;
		this.paso(esta ? 'consultar.si' : 'consultar.no', datos, { [esta ? 'encontrado' : 'activo']: [`resultado${bit}`, casillaDe(valor)] }, { respuesta: esta ? 0 : 1 });
	}

	/** Lo que comparten las tres: encontrar el bit, traer su byte y preparar la máscara. */
	preparar(operacion, valor) {
		const byte = Math.floor(valor / BITS);
		const bit = valor % BITS;
		const datos = { valor: { texto: valor, id: casillaDe(valor) }, byte, bit };
		this.mesa = { valor, byte, bit, filas: [], viaje: null };
		this.paso('localizar', datos, { activo: [casillaDe(valor)] });

		this.mesa.filas.push({ id: 'antes', nombre: `byte ${byte}`, contenido: this.bytes[byte] });
		this.mesa.viaje = 'traer';
		this.contar('bytes');
		this.paso('leer', datos, { activo: [`byte${byte}`] });

		const mascara = operacion === 'quitar' ? TODO_UNOS - (1 << bit) : 1 << bit;
		this.mesa.filas.push({ id: 'mascara', nombre: 'máscara', contenido: mascara });
		this.mesa.viaje = null;
		this.paso(`${operacion}.mascara`, datos, { activo: [`mascara${bit}`] });
		return { datos, byte, bit, mascara };
	}

	/** Anota en la mesa el resultado de una operación lógica entre las dos filas. */
	combinar(signo, contenido) {
		this.contar('logicas');
		this.mesa.signo = signo;
		this.mesa.filas.push({ id: 'resultado', nombre: 'queda', contenido });
		return contenido;
	}

	guardar(byte, contenido) {
		this.bytes[byte] = contenido;
		this.mesa.viaje = 'guardar';
	}

	// ---- El conjunto entero ---------------------------------------------------

	unir() {
		this.conElOtro('unir', 'O', (mio, suyo) => mio | suyo, (antes, queda) => queda - antes);
	}

	intersecar() {
		this.conElOtro('intersecar', 'Y', (mio, suyo) => mio & suyo, (antes, queda) => antes - queda);
	}

	/** Byte a byte: ocho números resueltos con una sola operación. */
	conElOtro(operacion, signo, juntar, cambio) {
		const datos = { otro: this.otro.nombre, cuantos: BYTES, total: TOTAL };
		this.mesa = { conOtro: true, filas: [] };
		this.paso(`${operacion}.inicio`, datos);
		for (let i = 0; i < BYTES; i++) {
			const mio = this.bytes[i];
			const suyo = this.otro.bytes[i];
			this.mesa.filas = [{ id: 'antes', nombre: 'el tuyo', contenido: mio }, { id: 'suyo', nombre: 'el otro', contenido: suyo }];
			this.contar('bytes', 2);
			const queda = this.combinar(signo, juntar(mio, suyo));
			this.bytes[i] = queda;
			const distintos = numerosDelByte(i, cambio(mio, queda));
			this.paso(distintos.length > 0 ? `${operacion}.byte` : `${operacion}.byteIgual`, { byte: i, numeros: distintos, unos: contarUnos(queda) },
				{ activo: [`byte${i}`, `otroByte${i}`], [operacion === 'unir' ? 'nuevo' : 'borrar']: distintos.map(n => casillaDe(n)) },
				cuantosPosibles(contarUnos(queda), contarUnos(mio | suyo), contarUnos(mio & suyo), contarUnos(suyo)));
		}
		this.mesa = { conOtro: true, filas: [] };
		this.paso(`${operacion}.fin`, { ...datos, dentro: numerosDe(this.bytes).length });
	}

	cardinal() {
		this.mesa = { conteo: [] };
		let llevamos = 0;
		this.bytes.forEach((byte, i) => {
			const unos = contarUnos(byte);
			llevamos += unos;
			this.mesa.conteo.push(unos);
			this.contar('bytes');
			this.paso('cardinal.byte', { byte: i, unos, llevamos }, { activo: [`byte${i}`] });
		});
		this.paso('cardinal.fin', { llevamos, cuantos: BYTES, total: TOTAL }, { encontrado: ['total'] });
	}

	/** El menor número que no está, saltando de ocho en ocho los bytes llenos. */
	hueco() {
		this.mesa = null;
		for (let i = 0; i < BYTES; i++) {
			this.contar('bytes');
			if (this.bytes[i] === TODO_UNOS) {
				this.paso('hueco.lleno', { byte: i }, { descartado: [`byte${i}`] });
				continue;
			}
			this.paso('hueco.hay', { byte: i }, { activo: [`byte${i}`] });
			const bit = Array.from({ length: BITS }, (_, b) => b).find(b => !bitDe(this.bytes[i], b));
			const valor = i * BITS + bit;
			this.mesa = { valor, byte: i, bit, filas: [], viaje: null };
			this.paso('hueco.bit', { byte: i, bit, valor: { texto: valor, id: casillaDe(valor) } }, { encontrado: [casillaDe(valor)] });
			return;
		}
		this.paso('hueco.ninguno', { total: TOTAL });
	}

	vaciar() {
		this.bytes = Array(BYTES).fill(0);
		this.mesa = null;
		this.paso('vaciar', { cuantos: BYTES });
	}

	describir() {
		const dentro = numerosDe(this.bytes);
		return dentro.length === 0 ? `Conjunto vacío: ${BYTES} bytes a cero.` : `En el conjunto (${dentro.length}): ${dentro.join(', ')}.`;
	}
}

export const casillaDe = n => `b${n}`;
const numerosDelByte = (i, contenido) => Array.from({ length: BITS }, (_, bit) => bit).filter(bit => bitDe(contenido, bit)).map(bit => i * BITS + bit);

/** «¿Cuántos unos salen?», si las otras cuentas dan algo distinto. */
function cuantosPosibles(buena, ...otras) {
	const opciones = [...new Set([buena, ...otras])].slice(0, 3).sort((a, b) => a - b);
	return opciones.length > 1 ? { respuesta: { correcta: opciones.indexOf(buena), opciones: opciones.map(String) } } : {};
}
