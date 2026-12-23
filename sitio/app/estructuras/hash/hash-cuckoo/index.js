import { definir, numero, presente } from '../../../nucleo/definir.js';
import { HashCuckoo, TAMANOS } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...claves) => claves.map(clave => ['insertar', { clave }]);
const buscar = (...claves) => claves.map(clave => ['buscar', { clave }]);
const eliminar = (...claves) => claves.map(clave => ['eliminar', { clave }]);

const guardada = presente(m => m.claves.map(d => d.v), { nombre: 'clave', titulo: 'Clave', min: 0 });

const dosTablas = {
	titulo: 'Dos tablas',
	resumen: 'Una casa en cada tabla. Al buscar, dos casillas como mucho; al insertar, puede haber desalojos en cadena.',
	modelo: HashCuckoo,
	dibujar,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'descartado', 'error'],
	leyenda: { comparando: 'Lo que se está mirando', descartado: 'Se queda fuera', error: 'Con el tope alcanzado' },
	contadores: { sondeos: 'Casillas miradas', desalojos: 'Desalojos' },
	parametros: { casillas: { titulo: 'Casillas por tabla', opciones: TAMANOS.map(t => [t, String(t)]), inicial: 7 } },
	ajustes: { casas: { titulo: 'Ver la otra casa de cada clave', inicial: false } },
	operaciones: {
		insertar: { titulo: 'Insertar', principal: true, campos: [numero('clave', 'Clave', { min: 0 })], ayuda: 'Entra en su casa de la tabla A y, si hay otra clave, la echa' },
		buscar: { titulo: 'Buscar', campos: [guardada], ayuda: 'Mira sus dos casas y nada más' },
		eliminar: { titulo: 'Eliminar', campos: [guardada], ayuda: 'Vacía su casilla, sin dejar marca' },
		vaciar: { titulo: 'Vaciar' }
	},
	reglas: [
		{
			texto: 'Cada clave está en una de sus dos casas.',
			revisar: m => {
				const perdidas = ['A', 'B'].flatMap(t => m.tablas[t].filter((d, i) => d && m.casa(t, d.v) !== i));
				return perdidas.length === 0 || perdidas;
			}
		},
		{ texto: 'Una misma clave no aparece dos veces.', revisar: m => new Set(m.claves.map(d => d.v)).size === m.claves.length },
		{ texto: 'Como mucho está ocupada la mitad de las casillas.', revisar: m => m.claves.length <= m.m }
	],
	escenarios: [
		{ titulo: 'Desalojos en cadena', texto: 'La clave nueva echa a otra, que se va a su otra casa y echa a la siguiente.', preparar: insertar(33, 34, 12), mostrar: insertar(27), muestra: ['insertar.echa', 'otraCasa', 'mudanza.echa', 'mudanza.libre'] },
		{ titulo: 'Un ciclo obliga a rehacer', texto: 'Cuatro claves que solo tienen tres casillas entre todas.', preparar: insertar(1, 8, 50), mostrar: insertar(57), muestra: ['tope.ciclo', 'rehacer.saca', 'rehacer.cuentas', 'rehacer.desaloja', 'rehacer.fin'] },
		{ titulo: 'Buscar una que no está', texto: 'Dos casillas bastan para estar seguros.', preparar: insertar(33, 34, 12, 27), mostrar: buscar(13), muestra: ['buscar.otraA', 'buscar.otraB', 'buscar.no'] },
		{ titulo: 'Eliminar una y buscar otra', texto: 'La casilla se vacía sin más y la otra clave se sigue encontrando.', preparar: insertar(33, 34, 12), mostrar: [...eliminar(12), ...buscar(33)], muestra: ['eliminar.fin', 'buscar.vaciaA', 'buscar.enB'] },
		{ titulo: 'Ampliar al llegar a la mitad', texto: 'Con 7 claves en 14 casillas, la siguiente obliga a crecer.', preparar: insertar(5, 12, 24, 30, 41, 3, 16), mostrar: insertar(36), muestra: ['ampliar.mitad', 'ampliar.tablas', 'rehacer.fin'] },
		{ titulo: 'Siete desalojos para una clave', texto: 'Con las tablas casi a la mitad, las cadenas se alargan. Aquí todavía acaba bien.', parametros: { casillas: 11 }, preparar: insertar(20, 50, 53, 75, 100, 67, 105, 3, 36), mostrar: insertar(39), muestra: ['mudanza.echa', 'mudanza.libre'] }
	],
	retos: [
		{
			titulo: 'Tres desalojos', texto: 'Con una sola clave, provoca una cadena de tres desalojos que acabe bien.', preparar: insertar(17, 10, 14), limite: 1,
			pista: 'Activa «Ver la otra casa de cada clave» y sigue las flechas desde cada casilla ocupada de la tabla A.', solucion: insertar(42),
			logrado: ({ pasos }) => pasos.some(p => p.clave === 'mudanza.libre' && p.cuenta.desalojos === 3)
		},
		{
			titulo: 'Provoca un ciclo', texto: 'Con dos claves más, consigue que no quepan y haya que rehacer la tabla.', preparar: insertar(2, 9), limite: 2,
			pista: 'Con 7 casillas, una clave y la que vale 49 más tienen las mismas dos casas.', solucion: insertar(51, 58),
			logrado: ({ claves }) => claves.includes('tope.ciclo')
		}
	],
	casosLimite: [
		[...buscar(3), ...eliminar(3), ['vaciar', {}], ...insertar(0, 0), ...eliminar(0), ...insertar(999)],
		// 0, 49 y 98 coinciden en las dos casas con cualquier cuenta entre 7.
		insertar(0, 49, 98),
		{ parametros: { casillas: 13 }, acciones: [...insertar(0, 169, 338), ...buscar(338, 0, 169)] },
		{ parametros: { casillas: 13 }, acciones: [...insertar(...Array.from({ length: 14 }, (_, i) => i * 7)), ...eliminar(14), ...insertar(99)] },
		// Al pasar de 11 a 13 casillas, 0, 169 y 338 se vuelven inseparables: no se puede ampliar.
		{ parametros: { casillas: 11 }, acciones: [...insertar(0, 169, 338, 1, 2, 3, 4, 5, 6, 7, 8, 9), ...buscar(338, 9)] },
		insertar(43, 22, 16, 92, 75, 19),
		insertar(92, 57, 9, 58, 82, 43),
		[...insertar(20, 27), ...insertar(20), ...insertar(27), ...eliminar(27), ...insertar(20), ...buscar(20)]
	]
};

export default definir({ id: 'hash-cuckoo', textos, guia, variantes: { dosTablas } });
