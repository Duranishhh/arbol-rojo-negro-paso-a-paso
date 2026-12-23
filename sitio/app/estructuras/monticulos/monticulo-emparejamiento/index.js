import { definir, numero, presente, lista } from '../../../nucleo/definir.js';
import { MonticuloEmparejamiento, nodosDe } from './modelo.js';
import { dibujarArbol, dibujarEnlaces } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const unir = (...valores) => ['unir', { valores }];
const extraer = ['extraer', {}];

/** Un valor de los que hay y otro más pequeño por el que cambiarlo. */
function proponerDisminuir(m, azar) {
	const dentro = m.valores();
	const valor = dentro.length && azar.real() < 0.9 ? azar.elegir(dentro) : azar.entre(1, 99);
	return { valor, nuevo: azar.real() < 0.9 ? Math.max(-999, valor - azar.entre(1, 40)) : Math.min(999, valor + 5) };
}

const reglas = [
	{
		texto: 'Cada padre es menor o igual que sus hijos.',
		revisar: m => {
			const mal = m.raices().flatMap(nodosDe).flatMap(n => n.hijos.filter(h => h.v < n.v));
			return mal.length === 0 || mal;
		}
	},
	{
		texto: 'Todos los valores están en un solo árbol.',
		revisar: m => m.raices().length <= 1 || m.sueltos
	}
];

export default definir({
	id: 'monticulo-emparejamiento',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'frontera'],
	variantes: {
		clasico: {
			titulo: 'Dos pasadas',
			resumen: 'De mínimos: el menor valor está siempre en la raíz.',
			modelo: MonticuloEmparejamiento,
			dibujar: dibujarArbol,
			vistas: {
				arbol: { titulo: 'Árbol', dibujar: dibujarArbol },
				enlaces: { titulo: 'Primer hijo y hermano', dibujar: dibujarEnlaces }
			},
			reglas,
			leyenda: { encontrado: 'Es el mínimo', frontera: 'Sin pareja' },
			contadores: { uniones: 'Uniones' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero()], ayuda: 'Lo une como un árbol de un solo nodo' },
				extraer: { titulo: 'Sacar el mínimo', ayuda: 'Quita la raíz y junta a sus hijos en dos pasadas' },
				consultar: { titulo: 'Consultar el mínimo', ayuda: 'Mira la raíz sin sacarla' },
				disminuir: { titulo: 'Disminuir', ayuda: 'Cambia un valor por otro menor', campos: [presente(m => m.valores()), numero('nuevo', 'Nuevo valor')], proponer: proponerDisminuir },
				unir: {
					titulo: 'Unir con otro', ayuda: 'Junta un segundo montículo hecho con estos valores',
					campos: [lista('valores', 'Valores del otro', { maximo: 8, proponer: (m, azar) => Array.from({ length: azar.entre(2, 5) }, () => azar.entre(1, 99)) })]
				},
				eliminar: { titulo: 'Eliminar', ayuda: 'Quita un valor cualquiera', campos: [presente(m => m.valores())] },
				vaciar: { titulo: 'Vaciar' }
			},
			escenarios: [
				{
					titulo: 'Sacar el mínimo', texto: 'La raíz tiene 6 hijos. Primero se unen por parejas y después, de derecha a izquierda, en uno solo.',
					preparar: insertar(2, 14, 6, 21, 9, 17, 11), mostrar: [extraer], muestra: ['quitar.hijos', 'primera.compara', 'segunda.empieza', 'segunda.cuelga', 'extraer.fin']
				},
				{
					titulo: 'Insertar', texto: 'El 30 se cuelga de la raíz. El 7 es menor que ella y se queda arriba.',
					preparar: insertar(12, 20, 15), mostrar: insertar(30, 7), muestra: ['union.cuelga', 'union.cuelgaCon']
				},
				{
					titulo: 'Un número impar de hijos', texto: 'Con 5 hijos, el último se queda sin pareja y espera a la segunda pasada.',
					preparar: insertar(3, 5, 28, 16, 22, 10), mostrar: [extraer], muestra: ['primera.impar', 'segunda.compara']
				},
				{
					titulo: 'Un valor que baja', texto: 'El 9 pasa a ser 1: se corta con lo que tiene debajo y se une con la raíz.',
					preparar: [...insertar(2, 14, 6, 21, 9, 17, 11), extraer, ...insertar(3)], mostrar: [['disminuir', { valor: 9, nuevo: 1 }]], muestra: ['disminuir.cambia', 'disminuir.corta', 'union.compara']
				},
				{
					titulo: 'Tras una lenta, una rápida', texto: 'La primera extracción tiene que juntar 6 árboles. La segunda, muchos menos.',
					preparar: insertar(1, 2, 3, 4, 5, 6, 7), mostrar: [extraer, extraer], muestra: ['extraer.fin']
				},
				{
					titulo: 'Eliminar uno cualquiera', texto: 'El 9 se corta, se junta lo que tenía debajo y se devuelve al montículo.',
					preparar: [unir(9, 25, 13, 18), ...insertar(5, 31)], mostrar: [['eliminar', { valor: 9 }]], muestra: ['eliminar.corta', 'primera.impar', 'eliminar.vuelve']
				}
			],
			retos: [
				{
					titulo: 'En fila india', texto: 'Con 5 inserciones, consigue que ningún nodo tenga más de un hijo.',
					limite: 5, pista: 'Quien llega se cuelga de la raíz si es mayor. ¿Y si es menor?',
					solucion: insertar(50, 40, 30, 20, 10),
					logrado: ({ modelo }) => modelo.valores().length === 5 && modelo.raices().flatMap(nodosDe).every(n => n.hijos.length <= 1)
				},
				{
					titulo: 'Sacar sin comparar', texto: 'La raíz tiene 3 hijos. En dos operaciones, consigue una extracción que no haga ninguna comparación.',
					preparar: insertar(12, 20, 15, 31), limite: 2, pista: 'No hay nada que comparar si la raíz que sale tiene un solo hijo.',
					solucion: [...insertar(4), extraer], logrado: ({ claves }) => claves.includes('quitar.unHijo')
				}
			],
			casosLimite: [
				[extraer, ['consultar', {}], ['disminuir', { valor: 1, nuevo: 0 }], ['eliminar', { valor: 1 }], ...insertar(5), ['consultar', {}], extraer],
				[...insertar(3, 3, 3, 3, 3, 3), extraer, extraer, extraer, extraer, extraer, extraer],
				[...insertar(...Array.from({ length: 16 }, (_, i) => i + 1)), extraer, unir(1, 2, 3), extraer],
				[...insertar(...Array.from({ length: 15 }, (_, i) => 40 - i)), extraer, ['vaciar', {}], unir(7), unir(4, 9)],
				[...insertar(6, 8), ['disminuir', { valor: 6, nuevo: 2 }], ['disminuir', { valor: 8, nuevo: 8 }], ['disminuir', { valor: 8, nuevo: 5 }], ['disminuir', { valor: 5, nuevo: 1 }], ['eliminar', { valor: 1 }]],
				[...insertar(9, 5, 1), ['eliminar', { valor: 5 }], ['eliminar', { valor: 9 }]]
			]
		}
	}
});
