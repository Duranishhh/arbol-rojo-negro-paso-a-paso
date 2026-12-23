import { definir, numero, presente } from '../../../nucleo/definir.js';
import { Arbol23, MAXIMO_CLAVES } from './modelo.js';
import { reglaClaves, reglaHojas, reglaOrden } from '../../_comun/multicamino.js';
import { dibujar, dibujarComparado } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const eliminar = (...valores) => valores.map(valor => ['eliminar', { valor }]);
const hasta = n => Array.from({ length: n }, (_, i) => i + 1);

export default definir({
	id: 'arbol-2-3',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'visitado', 'error'],
	leyenda: { error: 'Claves de más o de menos' },
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'Con claves en todos los nodos. Se parte o se une de abajo arriba.',
			modelo: Arbol23,
			dibujar,
			vistas: {
				arbol: { titulo: 'Solo el árbol 2-3', dibujar },
				comparado: { titulo: 'Junto a un árbol corriente', dibujar: dibujarComparado }
			},
			vistaMovil: 'arbol',
			contadores: { prestamos: 'Préstamos', fusiones: 'Uniones' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero('valor', 'Clave')] },
				buscar: { titulo: 'Buscar', campos: [presente(m => m.valores(), { titulo: 'Clave' })] },
				eliminar: { titulo: 'Eliminar', campos: [presente(m => m.valores(), { titulo: 'Clave' })], frecuencia: 8 },
				recorrer: { titulo: 'Recorrer en orden', ayuda: 'Saca todas las claves de menor a mayor' },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				reglaClaves('Cada nodo tiene una o dos claves y, si no es una hoja, un hijo más que claves.'),
				reglaHojas,
				reglaOrden
			],
			escenarios: [
				{
					titulo: 'El árbol crece hacia arriba', texto: 'El 45 llega a una hoja llena y el padre también está llena. El árbol acaba ganando un nivel por la raíz.',
					preparar: insertar(10, 30, 60, 40, 80, 20, 50, 70), mostrar: insertar(45), muestra: ['insertar.desborda', 'dividir.hoja', 'dividir.sigue', 'dividir.conHijos', 'dividir.raiz']
				},
				{
					titulo: 'Donde cabe y donde no', texto: 'El 50 encuentra sitio en una hoja. El 55 llega a la misma y ya no cabe.',
					preparar: insertar(20, 40, 60, 10), mostrar: insertar(50, 55), muestra: ['insertar.cabe', 'insertar.desborda', 'dividir.sube']
				},
				{
					titulo: 'Eliminar con un préstamo', texto: 'Se va el 40 y su hoja queda vacía. El hermano tiene dos claves y ayuda, pero pasando por el padre.',
					preparar: insertar(10, 30, 60, 40, 80, 20), mostrar: eliminar(40), muestra: ['quitar.hueco', 'prestar.izquierda', 'prestar.gira']
				},
				{
					titulo: 'Eliminar uniendo nodos', texto: 'Nadie puede prestar: los nodos se unen, el hueco sube hasta la raíz y el árbol pierde un nivel.',
					preparar: insertar(15, 25, 35, 45, 55, 65, 75), mostrar: eliminar(35), muestra: ['fusion.une', 'padre.hueco', 'padre.raiz', 'raiz.fuera']
				},
				{
					titulo: 'Eliminar la clave de la raíz', texto: 'Otra clave ocupa el sitio del 60 y deja un hueco. El hueco sube un nivel, y allí un hermano presta una clave y también un hijo.',
					preparar: insertar(90, 80, 70, 60, 50, 40, 30, 20, 10), mostrar: eliminar(60), muestra: ['eliminar.interna', 'relevo.baja', 'relevo.sube', 'padre.hueco', 'prestar.giraConHijo']
				},
				{
					titulo: 'Claves en orden', texto: 'El peor caso de un árbol corriente: se vuelve una lista. El 2-3 sigue igual de bajo.', ajustes: { vista: 'comparado' },
					preparar: insertar(1, 2, 3, 4, 5, 6), mostrar: [...insertar(7), ['buscar', { valor: 7 }]], muestra: ['dividir.raiz', 'buscar.si']
				}
			],
			retos: [
				{
					titulo: 'Ocho claves en dos niveles', texto: 'Empieza con el árbol vacío y mete ocho claves sin que pase de dos niveles.', limite: 8,
					pista: 'Tienen que acabar llenos todos los nodos. Reparte las claves nuevas entre las hojas que tengan sitio.',
					solucion: insertar(10, 30, 60, 40, 80, 20, 50, 70), logrado: ({ modelo }) => modelo.valores().length === 8 && modelo.altura() === 2
				},
				{
					titulo: 'Un nivel menos', texto: 'Con un solo borrado, haz que el árbol pierda un nivel.', preparar: insertar(10, 30, 60, 40, 80, 20, 50, 45), limite: 1,
					pista: 'Busca una hoja con una sola clave cuyo hermano tampoco pueda prestar.', solucion: eliminar(50), logrado: ({ claves }) => claves.includes('raiz.fuera')
				}
			],
			casosLimite: [
				[['buscar', { valor: 1 }], ['eliminar', { valor: 1 }], ['recorrer', {}], ...insertar(5, 5), ['recorrer', {}], ...eliminar(4, 5), ['vaciar', {}]],
				[...insertar(...hasta(MAXIMO_CLAVES + 1)), ['recorrer', {}], ...eliminar(...hasta(MAXIMO_CLAVES))],
				[...insertar(...hasta(MAXIMO_CLAVES).reverse()), ...eliminar(...hasta(MAXIMO_CLAVES).reverse())]
			]
		}
	}
});
