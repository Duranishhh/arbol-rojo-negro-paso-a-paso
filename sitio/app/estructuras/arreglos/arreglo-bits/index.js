import { definir, numero, presente } from '../../../nucleo/definir.js';
import { ArregloBits, TOTAL, BYTES, numerosDe } from './modelo.js';
import { dibujar, dibujarDebajo } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const limites = { min: 0, max: TOTAL - 1 };
const cualquiera = numero('valor', 'Número', limites);
const deDentro = presente(m => numerosDe(m.bytes), {
	titulo: 'Número', ...limites,
	proponer: (m, azar) => {
		const dentro = numerosDe(m.bytes);
		return dentro.length > 0 && azar.real() < 0.7 ? azar.elegir(dentro) : azar.entero(TOTAL);
	}
});

const anadir = (...valores) => valores.map(valor => ['anadir', { valor }]);
const desde = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export default definir({
	id: 'arreglo-bits',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'encontrado', 'borrar', 'descartado'],
	leyenda: { activo: 'Lo que se está mirando', nuevo: 'Acaba de entrar', borrar: 'Acaba de salir', descartado: 'Se salta entero' },
	variantes: {
		conjunto: {
			titulo: 'Conjunto',
			resumen: `Los números del 0 al ${TOTAL - 1}, con un bit para cada uno.`,
			modelo: ArregloBits,
			dibujar,
			vistas: { lado: { titulo: 'La cuenta al lado', dibujar }, debajo: { titulo: 'La cuenta debajo', dibujar: dibujarDebajo } },
			vistaMovil: 'debajo',
			parametros: { otro: { titulo: 'El otro conjunto', opciones: [['primos', 'los primos'], ['pares', 'los pares'], ['tercios', 'los múltiplos de 3']], inicial: 'primos' } },
			contadores: { bytes: 'Bytes leídos', logicas: 'Operaciones «O» e «Y»' },
			operaciones: {
				anadir: { titulo: 'Añadir', principal: true, campos: [cualquiera], ayuda: 'Mete un número en el conjunto' },
				quitar: { titulo: 'Quitar', campos: [deDentro], ayuda: 'Lo saca del conjunto' },
				consultar: { titulo: 'Consultar', campos: [deDentro], ayuda: 'Dice si está' },
				unir: { titulo: 'Unir', frecuencia: 1, ayuda: 'Añade todos los del otro conjunto' },
				intersecar: { titulo: 'Intersecar', frecuencia: 2, ayuda: 'Deja solo los que están también en el otro' },
				cardinal: { titulo: 'Contar', ayuda: 'Cuántos números hay' },
				hueco: { titulo: 'Primer hueco', ayuda: 'El menor número que falta' },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{ texto: `Siempre ocupa ${BYTES} bytes, haya un número dentro o los ${TOTAL}.`, revisar: m => m.bytes.length === BYTES && m.bytes.every(b => Number.isInteger(b) && b >= 0 && b <= 255) },
				{ texto: 'Al añadir o quitar un número, los otros siete bits de su byte no cambian.', revisar: soloCambiaSuBit }
			],
			escenarios: [
				{ titulo: 'Añadir un número', texto: 'Una división dice qué bit es el suyo, y una máscara lo enciende sin tocar los demás.', preparar: anadir(1, 5, 9, 12, 22, 30), mostrar: anadir(13), muestra: ['localizar', 'leer', 'anadir.mascara', 'anadir.o', 'anadir.guardar'] },
				{ titulo: 'Quitar sin tocar a los vecinos', texto: 'El byte del 13 guarda también otros números, y tienen que seguir ahí.', preparar: anadir(3, 9, 12, 13, 15, 26), mostrar: [['quitar', { valor: 13 }]], muestra: ['quitar.mascara', 'quitar.y', 'quitar.guardar'] },
				{ titulo: '¿Está el 20?', texto: 'La máscara tapa a los demás y solo queda una respuesta: algo o nada.', preparar: anadir(4, 16, 18, 21, 29), mostrar: [['consultar', { valor: 20 }], ['consultar', { valor: 21 }]], muestra: ['consultar.no', 'consultar.si'] },
				{ titulo: 'Unir de ocho en ocho', texto: 'Dos conjuntos enteros se juntan con cuatro operaciones. Después se cuentan.', preparar: anadir(2, 4, 8, 9, 11, 16, 25, 29), mostrar: [['unir', {}], ['cardinal', {}]], muestra: ['unir.byte', 'unir.fin', 'cardinal.fin'] },
				{ titulo: '¿Cuáles son primos?', texto: 'Se cruza el conjunto con el de los primos y quedan los que están en los dos.', preparar: anadir(2, 3, 6, 7, 9, 11, 15, 17, 24, 29), mostrar: [['intersecar', {}]], muestra: ['intersecar.byte', 'intersecar.fin'] },
				{ titulo: 'El primer sitio libre', texto: 'Como en un disco: cada 1 es un bloque ocupado y hay que encontrar el primero libre.', preparar: anadir(...desde(0, 9), 11, 14, 20), mostrar: [['hueco', {}]], muestra: ['hueco.lleno', 'hueco.hay', 'hueco.bit'] }
			],
			retos: [
				{
					titulo: 'Un byte lleno', texto: 'Deja el byte 2 con todos sus bits a 1.', preparar: anadir(16, 17, 19, 20, 21, 23), limite: 2,
					pista: 'El byte 2 empieza en 2 veces 8. Mira qué números le faltan.', solucion: anadir(18, 22), logrado: ({ modelo }) => modelo.bytes[2] === 255
				},
				{
					titulo: 'Siete de un golpe', texto: 'Deja en el conjunto solo el 5, el 13 y el 23, con una sola operación.', preparar: anadir(0, 4, 5, 6, 13, 15, 22, 23, 27, 30), limite: 1,
					pista: 'Los tres tienen algo que los demás no tienen. Fíjate en el otro conjunto.', solucion: [['intersecar', {}]], logrado: ({ modelo }) => numerosDe(modelo.bytes).join() === '5,13,23'
				}
			],
			casosLimite: [
				[['consultar', { valor: 0 }], ['quitar', { valor: 31 }], ['cardinal', {}], ['intersecar', {}], ['hueco', {}], ...anadir(0, 31, 31, 7, 8), ['consultar', { valor: 31 }], ['quitar', { valor: 0 }]],
				[...anadir(...desde(0, 31)), ['hueco', {}], ['cardinal', {}], ['unir', {}], ['quitar', { valor: 31 }], ['hueco', {}]]
			]
		}
	}
});

/** Compara el byte que se trajo con el que hay ahora: fuera del bit elegido tienen que ser iguales. */
function soloCambiaSuBit({ mesa, bytes }) {
	const traido = mesa?.valor === undefined ? undefined : mesa.filas[0];
	if (!traido) {
		return true;
	}
	const cambiados = traido.contenido ^ bytes[mesa.byte];
	return cambiados === 0 || cambiados === 1 << mesa.bit;
}
