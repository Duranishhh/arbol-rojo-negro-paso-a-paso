import { definir, numero, presente, posicion } from '../../../nucleo/definir.js';
import { ListaCabeza, ListaCola, ListaCentinela } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const alInicio = (...valores) => valores.map(valor => ['insertarInicio', { valor }]);
const alFinal = (...valores) => valores.map(valor => ['insertarFinal', { valor }]);
const eliminar = (...valores) => valores.map(valor => ['eliminar', { valor }]);
const existentes = () => presente(m => m.nodos.map(n => n.v));

const operaciones = {
	insertarInicio: { titulo: 'Insertar al inicio', principal: true, campos: [numero()] },
	insertarFinal: { titulo: 'Insertar al final', campos: [numero()] },
	insertarEn: { titulo: 'Insertar en…', campos: [numero(), posicion(m => m.tamano)], ayuda: 'Lo coloca en la posición que elijas. La primera es la 0.' },
	buscar: { titulo: 'Buscar', campos: [existentes()] },
	eliminar: { titulo: 'Eliminar', campos: [existentes()], ayuda: 'Quita el primer nodo con ese valor.' },
	eliminarInicio: { titulo: 'Quitar el primero' },
	eliminarFinal: { titulo: 'Quitar el último' },
	invertir: { titulo: 'Invertir', ayuda: 'Deja la lista al revés.' },
	vaciar: { titulo: 'Vaciar' }
};

const estados = ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar'];
const leyenda = { activo: 'Donde estamos, o lo que acaba de cambiar', encontrado: 'Es el que buscábamos' };

// Solo en la primera variante: con verlo una vez basta.
const insertarMal = {
	titulo: 'Insertar en mal orden', campos: [numero(), posicion(m => m.tamano - 1)], frecuencia: 2,
	ayuda: 'Cambia los enlaces en el orden equivocado, para ver qué se pierde.'
};

const seLlegaATodos = {
	texto: 'Desde la cabeza se llega a todos los nodos.',
	revisar: m => {
		const alcanzados = m.nodos;
		const perdidos = (m.fila || []).filter(n => !alcanzados.includes(n));
		return (perdidos.length === 0 && alcanzados.length === m.tamano) || perdidos;
	}
};

const acabaEnNulo = {
	texto: 'Siguiendo los enlaces se llega a un nulo: la lista no da vueltas.',
	revisar: m => {
		const ultimo = m.nodos.at(-1);
		return !ultimo || ultimo.sig === null || [ultimo];
	}
};

const costes = alFinalDeLaLista => [
	{ operacion: 'Insertar al inicio', medio: '1', peor: '1' },
	{ operacion: 'Insertar al final', ...alFinalDeLaLista },
	{ operacion: 'Insertar en una posición', mejor: '1', medio: 'n', peor: 'n', porque: 'Cambiar los enlaces cuesta siempre lo mismo. Lo caro es llegar.' },
	{ operacion: 'Buscar un valor', mejor: '1', medio: 'n', peor: 'n' },
	{ operacion: 'Eliminar un valor', mejor: '1', medio: 'n', peor: 'n', porque: 'Primero hay que encontrarlo.' },
	{ operacion: 'Quitar el primero', medio: '1', peor: '1' },
	{ operacion: 'Quitar el último', medio: 'n', peor: 'n', porque: 'Hay que llegar al penúltimo desde el principio, aunque haya cola.' },
	{ operacion: 'Invertir', medio: 'n', peor: 'n', porque: 'Un solo recorrido, sin copiar nada.' }
];
const recorriendo = { medio: 'n', peor: 'n', porque: 'Hay que recorrerla entera para llegar al último.' };

export default definir({
	id: 'lista-simple',
	textos,
	guia,
	estados: [...estados, 'error'],
	variantes: {
		cabeza: {
			titulo: 'Solo con cabeza',
			resumen: 'Un único puntero, al primer nodo. A los demás se llega siguiendo los enlaces.',
			modelo: ListaCabeza,
			dibujar,
			leyenda: { ...leyenda, error: 'Perdido: no se llega desde la cabeza' },
			operaciones: { ...operaciones, insertarMal },
			reglas: [seLlegaATodos, acabaEnNulo],
			costes: costes(recorriendo),
			memoria: 'un enlace por cada dato, y la cabeza.',
			escenarios: [
				{ titulo: 'Añadir al final', texto: 'Solo se sabe dónde está el primero, así que hay que recorrerla entera.', preparar: alFinal(8, 3, 15, 6), mostrar: alFinal(20), muestra: ['final.busca', 'final.avanza', 'final.esUltimo', 'insertar.alFinal'] },
				{ titulo: 'Insertar en medio', texto: 'Dos enlaces, y el orden importa.', preparar: alFinal(10, 20, 30, 40), mostrar: [['insertarEn', { valor: 25, posicion: 2 }]], muestra: ['posicion.busca', 'posicion.llega', 'insertar.suSiguiente', 'insertar.enMedio'] },
				{ titulo: 'Lo mismo, en mal orden', texto: 'Los mismos dos enlaces al revés, y media lista se pierde.', preparar: alFinal(10, 20, 30, 40), mostrar: [['insertarMal', { valor: 25, posicion: 2 }]], muestra: ['mal.enlace', 'mal.copiaEnlace', 'mal.perdidos'] },
				{ titulo: 'Tres seguidos al inicio', texto: 'Entran el 1, el 2 y el 3, y quedan al revés.', mostrar: alInicio(1, 2, 3), muestra: ['insertar.unico', 'insertar.miraAlPrimero', 'insertar.alInicio'] },
				{ titulo: 'Quitar: en medio, el primero y el último', texto: 'Lo que cambia es quién lo señalaba: un nodo o la cabeza.', preparar: alFinal(5, 12, 9, 17), mostrar: [...eliminar(12, 5), ['eliminarFinal', {}]], muestra: ['eliminar.salta', 'eliminar.primero', 'ultimo.halla', 'eliminar.ultimo'] },
				{ titulo: 'Darle la vuelta', texto: 'Con tres punteros y un solo recorrido.', preparar: alFinal(1, 2, 3, 4), mostrar: [['invertir', {}]], muestra: ['invertir.guarda', 'invertir.gira', 'invertir.cabeza', 'invertir.fin'] }
			],
			retos: [
				{
					titulo: 'Perderlo todo', texto: 'Con una sola inserción en mal orden, haz que se pierda la lista entera.', preparar: alFinal(4, 8, 15, 16), limite: 1,
					pista: '¿Qué señala al primer nodo?', solucion: [['insertarMal', { valor: 2, posicion: 0 }]], logrado: ({ claves }) => claves.includes('mal.cabeza')
				},
				{
					titulo: 'Sin recorrer nada', texto: 'Añade dos nodos sin visitar ninguno de los que ya había.', preparar: alFinal(7, 11, 23), limite: 2,
					pista: 'La cabeza lleva directa a uno de los extremos.', solucion: alInicio(5, 2),
					logrado: ({ modelo, pasos }) => modelo.tamano === 5 && pasos.every(p => !p.cuenta.visitas)
				}
			],
			casosLimite: [
				[['buscar', { valor: 1 }], ['eliminar', { valor: 1 }], ['eliminarInicio', {}], ['eliminarFinal', {}], ['invertir', {}], ['vaciar', {}], ['insertarMal', { valor: 1, posicion: 0 }], ['insertarEn', { valor: 1, posicion: 5 }]],
				[...alFinal(7), ['eliminarFinal', {}], ...alInicio(7), ...eliminar(7), ...alInicio(4), ['invertir', {}], ['eliminarInicio', {}]],
				[...alFinal(3, 3, 3), ...eliminar(3), ['buscar', { valor: 3 }], ['insertarEn', { valor: 5, posicion: 2 }], ['insertarEn', { valor: 1, posicion: 0 }], ['insertarMal', { valor: 9, posicion: 0 }], ['insertarMal', { valor: 9, posicion: 3 }], ['vaciar', {}]],
				[...alFinal(-999, 999, -888, 777, -666, 555, -444, 333, -222, 111), ...alFinal(1), ...alInicio(1), ['invertir', {}]]
			]
		},
		cola: {
			titulo: 'Con cabeza y cola',
			resumen: 'Un puntero más, al último nodo: añadir al final ya no obliga a recorrerla.',
			modelo: ListaCola,
			dibujar,
			estados,
			leyenda,
			operaciones,
			reglas: [
				seLlegaATodos,
				{ texto: 'La cola señala siempre al último nodo.', revisar: m => m.cola === (m.nodos.at(-1) || null) || [m.cola].filter(Boolean) },
				acabaEnNulo
			],
			costes: costes({ medio: '1', peor: '1', porque: 'La cola lleva directa al último.' }),
			memoria: 'un enlace por cada dato, y dos punteros para toda la lista.',
			escenarios: [
				{ titulo: 'Añadir al final sin recorrer', texto: 'La cola lleva directa al último. Después hay que acordarse de moverla.', preparar: alFinal(8, 3, 15, 6), mostrar: alFinal(20), muestra: ['cola.directo', 'insertar.alFinal', 'cola.avanza'] },
				{ titulo: 'Quitar el último', texto: 'Aquí la cola no ayuda: hace falta el penúltimo.', preparar: alFinal(8, 3, 15, 6), mostrar: [['eliminarFinal', {}]], muestra: ['cola.noBasta', 'ultimo.avanza', 'ultimo.halla', 'cola.retrocede'] },
				{ titulo: 'El primero que entra y el último que sale', texto: 'Con un solo nodo hay que mover los dos punteros.', mostrar: [...alFinal(14), ['eliminarInicio', {}]], muestra: ['insertar.unico', 'cola.tambien', 'eliminar.unico', 'cola.nula'] },
				{ titulo: 'Darle la vuelta', texto: 'La cola y la cabeza se cambian de extremo, y en ese orden.', preparar: alFinal(1, 2, 3), mostrar: [['invertir', {}]], muestra: ['cola.invierte', 'invertir.cabeza'] }
			],
			retos: [
				{
					titulo: 'Mover la cola sin añadir nada', texto: 'Haz que la cola señale a otro nodo sin insertar ninguno.', preparar: alFinal(6, 13, 21, 34), limite: 1,
					pista: 'La cola señala al último. ¿Cuándo deja de serlo?', solucion: eliminar(34),
					logrado: ({ claves }) => claves.includes('cola.retrocede') || claves.includes('cola.invierte')
				},
				{
					titulo: 'Por los dos lados', texto: 'Haz crecer la lista por delante y por detrás sin visitar ningún nodo.', preparar: alFinal(10, 20), limite: 2,
					pista: 'Hay un puntero a cada extremo.', solucion: [...alInicio(5), ...alFinal(25)],
					logrado: ({ modelo, claves, pasos }) => modelo.tamano === 4 && claves.includes('insertar.alInicio') && claves.includes('insertar.alFinal') && pasos.every(p => !p.cuenta.visitas)
				}
			],
			casosLimite: [
				[['buscar', { valor: 1 }], ['eliminarFinal', {}], ['invertir', {}], ['vaciar', {}], ['insertarEn', { valor: 8, posicion: 0 }], ['eliminarFinal', {}]],
				[...alInicio(2, 1), ['insertarEn', { valor: 3, posicion: 2 }], ['insertarEn', { valor: 9, posicion: 1 }], ...eliminar(3), ...alFinal(4), ['vaciar', {}], ...alFinal(5)],
				[...alFinal(...Array.from({ length: 11 }, (_, i) => i)), ['invertir', {}], ['eliminarFinal', {}]]
			]
		},
		centinela: {
			titulo: 'Con centinela',
			resumen: 'Un nodo sin dato va siempre delante. Así no hay casos especiales.',
			modelo: ListaCentinela,
			dibujar,
			estados,
			leyenda,
			operaciones,
			reglas: [
				{ texto: 'La cabeza señala siempre al centinela.', revisar: m => m.cabeza === m.centinela || [m.centinela] },
				seLlegaATodos,
				acabaEnNulo
			],
			costes: costes(recorriendo),
			memoria: 'un enlace por cada dato, y un nodo de más para toda la lista. Con miles de listas cortas, ese nodo pesa.',
			escenarios: [
				{ titulo: 'Tres sitios, los mismos pasos', texto: 'En la lista vacía, al principio y en medio: siempre los mismos dos enlaces.', mostrar: [...alInicio(20, 10), ['insertarEn', { valor: 15, posicion: 1 }]], muestra: ['centinela.copia', 'centinela.engancha', 'centinela.posicion'] },
				{ titulo: 'Quitar el primero y el único', texto: 'La cabeza no se mueve en ningún momento.', preparar: alFinal(7, 18), mostrar: [...eliminar(7), ['eliminarFinal', {}]], muestra: ['centinela.dosPunteros', 'centinela.salta', 'centinela.ultimo'] },
				{ titulo: 'Añadir al final', texto: 'El centinela no ahorra camino: hay que pasar por todos.', preparar: alFinal(8, 3, 15), mostrar: alFinal(6), muestra: ['centinela.final', 'final.esUltimo'] },
				{ titulo: 'Darle la vuelta', texto: 'El centinela se queda donde está y solo cambia su enlace.', preparar: alFinal(1, 2, 3), mostrar: [['invertir', {}]], muestra: ['invertir.gira', 'centinela.invierte'] }
			],
			retos: [
				{
					titulo: 'Solo el centinela', texto: 'Deja la lista sin ningún dato, sin usar «Vaciar».', preparar: alFinal(9, 27), limite: 2,
					pista: 'Quita los nodos uno a uno.', solucion: [['eliminarInicio', {}], ['eliminarInicio', {}]],
					logrado: ({ modelo, operaciones: hechas }) => modelo.tamano === 0 && !hechas.includes('vaciar')
				}
			],
			casosLimite: [
				[['buscar', { valor: 1 }], ['eliminar', { valor: 1 }], ['eliminarInicio', {}], ['eliminarFinal', {}], ['invertir', {}], ['vaciar', {}], ...alFinal(5), ['eliminarInicio', {}]],
				[...alFinal(1), ['insertarEn', { valor: 0, posicion: 0 }], ['insertarEn', { valor: 2, posicion: 2 }], ['buscar', { valor: 2 }], ['buscar', { valor: 7 }], ['vaciar', {}], ...alFinal(1)],
				[...alInicio(...Array.from({ length: 11 }, (_, i) => i)), ['invertir', {}]]
			]
		}
	}
});
