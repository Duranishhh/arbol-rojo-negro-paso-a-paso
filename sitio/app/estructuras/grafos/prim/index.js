import { definir } from '../../../nucleo/definir.js';
import { vertice, parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { Prim } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const construir = origen => ['construir', { origen }];
const ir = (de, a) => ['irPorElArbol', { de, a }];
const unir = (de, a, peso) => ['conectar', { de, a, peso }];
const quitar = vertices => [...vertices].map(v => ['quitarVertice', { vertice: v }]);
const OTRO = ['agregarVertice', {}];

// ---- Reglas ---------------------------------------------------------------------

const unSoloArbol = {
	texto: 'Las aristas elegidas unen a todos los vértices del árbol sin cerrar ningún ciclo.',
	revisar: m => {
		const alcanzados = new Set(m.dentro.slice(0, 1));
		m.dentro.forEach(() => m.elegidas.map(id => m.arista(id)).filter(e => alcanzados.has(e.de) || alcanzados.has(e.a)).forEach(e => alcanzados.add(e.de).add(e.a)));
		const sueltos = m.dentro.filter(v => !alcanzados.has(v));
		return (sueltos.length === 0 && m.elegidas.length === Math.max(0, m.dentro.length - 1)) || [...sueltos, ...m.elegidas];
	}
};
const fronteraExacta = {
	texto: 'En la frontera están justo las aristas con un extremo en el árbol y el otro fuera.',
	revisar: m => {
		const cruza = e => m.dentro.includes(e.de) !== m.dentro.includes(e.a);
		const mal = m.aristas.filter(e => cruza(e) !== m.frontera.includes(e.id));
		return mal.length === 0 || mal;
	}
};

export default definir({
	id: 'prim',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'frontera', 'solucion', 'descartado', 'borrar'],
	leyenda: { activo: 'Entra en la frontera, o el camino pedido', comparando: 'Un camino mejor', nuevo: 'Entra en el árbol', frontera: 'En la frontera', solucion: 'En el árbol', descartado: 'Fuera: no hace falta o no se llega', borrar: 'Ya no sirve' },
	variantes: {
		frontera: {
			titulo: 'Con frontera',
			resumen: 'Un solo árbol que crece: en cada vuelta entra la arista más barata de las que salen de él.',
			modelo: Prim,
			dibujar,
			arrastrar,
			parametros: parametrosGrafo({ ejemplos: GRAFOS }),
			operaciones: {
				construir: { titulo: 'Construir el árbol', principal: true, campos: [vertice('origen', 'Desde')], ayuda: 'Elige por dónde empezar. También puedes tocar un vértice.' },
				irPorElArbol: { titulo: 'Ir por el árbol', campos: [vertice('de', 'Desde'), vertice('a', 'Hasta')], ayuda: 'Con el árbol hecho, mira si también da el camino más corto entre dos vértices.' },
				...operacionesEditar({ conPeso: true })
			},
			reglas: [unSoloArbol, fronteraExacta],
			escenarios: [
				{ titulo: 'Crecer desde A', texto: 'Siempre entra la más barata de las que salen del árbol, aunque en otra parte del grafo haya una más barata todavía.', mostrar: [construir('A')], muestra: ['frontera.primera', 'elige', 'sobra', 'frontera.crece', 'elige.unica', 'fin.todos'] },
				{ titulo: 'Empezar en otro sitio', texto: 'El mismo grafo desde G. Las aristas entran en otro orden, pero el peso total vuelve a ser 14.', mostrar: [construir('G')], muestra: ['elige', 'fin.todos'] },
				{ titulo: 'El árbol no da el camino más corto', texto: 'La arista entre A y E se queda fuera. Para unirlos a todos es lo mejor; para ir de A a E, no.', parametros: { ejemplo: 'circulo' }, mostrar: [construir('A'), ir('A', 'E')], muestra: ['elige', 'fin.todos', 'ir.camino', 'ir.rodeo'] },
				{ titulo: 'Todas pesan lo mismo', texto: 'Hay empate en todas las vueltas. Cualquier elección da un árbol igual de barato.', parametros: { ejemplo: 'iguales' }, mostrar: [construir('A')], muestra: ['elige.empate', 'fin.todos'] },
				{ titulo: 'Dos partes que no se tocan', texto: 'La frontera se queda vacía antes de haber llegado a todos.', parametros: { ejemplo: 'dosPartes' }, mostrar: [construir('A')], muestra: ['fin.faltan'] }
			],
			retos: [
				{
					titulo: 'Un sitio para A–B', texto: 'La arista entre A y B pesa 4 y se queda fuera del árbol. Sin tocarla, cambia el peso de otra para que entre, y construye el árbol.', limite: 2,
					pista: 'A y B se unen por C. Unir dos vértices que ya están unidos cambia el peso.', solucion: [unir('A', 'C', 5), construir('A')],
					logrado: ({ modelo }) => modelo.dentro.length === 7 && modelo.aristas.length === 9 && modelo.elegidas.includes('A>B') && modelo.arista('A>B').peso === 4
				},
				{
					titulo: 'Sin nada que elegir', texto: 'En este grafo en círculo, consigue que la frontera nunca tenga más de una arista y que todos queden unidos.', parametros: { ejemplo: 'circulo' }, limite: 2,
					pista: 'Ábrelo por algún lado y piensa bien por dónde empezar.', solucion: [['desconectar', { de: 'A', a: 'E' }], construir('A')],
					logrado: ({ modelo, claves }) => modelo.vertices.length === 5 && claves.includes('fin.todos') && !claves.includes('elige') && !claves.includes('elige.empate')
				}
			],
			casosLimite: [
				...casosLimiteGrafo,
				[unir('A', 'B', 7), unir('A', 'B', 7), ir('A', 'B'), construir('Z'), construir('A'), ir('B', 'B'), ir('A', 'Z'), ir('A', 'B'), construir('D')],
				[OTRO, construir('H'), construir('A'), ir('A', 'H')],
				[...quitar('ABCDEF'), construir('G'), ...quitar('G'), OTRO, construir('A')]
			]
		}
	}
});
