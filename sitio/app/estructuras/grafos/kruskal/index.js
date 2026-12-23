import { definir, numero } from '../../../nucleo/definir.js';
import { parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { Kruskal } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const construir = ['construir', {}];
const unir = (de, a, peso) => ['conectar', { de, a, peso }];
const quitar = (...vertices) => vertices.map(vertice => ['quitarVertice', { vertice }]);

// ---- Reglas ---------------------------------------------------------------------

/** Las partes que forman las aristas elegidas, calculadas aparte de los grupos del modelo. */
function partes(m) {
	const parte = Object.fromEntries(m.vertices.map(v => [v.id, v.id]));
	for (const id of m.elegidas) {
		const { de, a } = m.arista(id);
		const [vieja, nueva] = [parte[a], parte[de]];
		Object.keys(parte).forEach(v => { parte[v] = parte[v] === vieja ? nueva : parte[v]; });
	}
	return parte;
}

const sinCiclos = {
	texto: 'Las aristas elegidas nunca forman un ciclo.',
	revisar: m => new Set(Object.values(partes(m))).size === m.vertices.length - m.elegidas.length || m.elegidas
};
const gruposExactos = {
	texto: 'Dos vértices están en el mismo grupo solo si las aristas elegidas llevan de uno a otro.',
	revisar: m => {
		const parte = partes(m);
		const mal = m.grupos.filter(g => m.vertices.some(v => g.miembros.includes(v.id) !== (parte[v.id] === parte[g.miembros[0]])));
		return mal.length === 0 || mal.flatMap(g => g.miembros);
	}
};
const enOrden = {
	texto: 'Ninguna arista sin mirar pesa menos que una ya mirada.',
	revisar: m => {
		const sinMirar = m.sinMirar();
		const mayor = Math.max(...m.lista.filter(id => !sinMirar.includes(id)).map(id => m.arista(id).peso));
		const mal = sinMirar.filter(id => m.arista(id).peso < mayor);
		return mal.length === 0 || mal;
	}
};

export default definir({
	id: 'kruskal',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'solucion', 'descartado', 'borrar', 'error'],
	leyenda: { activo: 'La arista que toca', comparando: 'Los que se comparan, o el camino que ya los une', nuevo: 'Recién elegida', solucion: 'Elegida', descartado: 'Descartada', error: 'Cierra un ciclo' },
	variantes: {
		ordenadas: {
			titulo: 'Con aristas ordenadas',
			resumen: 'Se ordenan todas las aristas y se van eligiendo las que unen dos grupos distintos.',
			modelo: Kruskal,
			dibujar,
			arrastrar,
			parametros: parametrosGrafo({ ejemplos: GRAFOS }),
			operaciones: {
				construir: { titulo: 'Construir el árbol', principal: true, ayuda: 'Une todos los vértices con el menor peso total.' },
				agrupar: { titulo: 'Formar grupos', campos: [numero('grupos', 'Cuántos grupos', { min: 2, max: m => m.vertices.length - 1 })], ayuda: 'Hace lo mismo, pero se detiene cuando quedan tantos grupos como digas.' },
				...operacionesEditar({ conPeso: true })
			},
			contadores: { elegidas: 'Aristas elegidas', peso: 'Peso total' },
			reglas: [sinCiclos, gruposExactos, enOrden],
			escenarios: [
				{ titulo: 'De la más barata a la más cara', texto: 'Seis aristas bastan para unir siete vértices. Una se descarta y dos ni se miran.', mostrar: [construir], muestra: ['lista.ordena', 'elige', 'descarta', 'fin.sobran'] },
				{ titulo: 'Tres descartes seguidos', texto: 'A, B, C y D se unen enseguida. Hasta que llega una arista hacia E, todas las demás sobran.', parametros: { ejemplo: 'alejado' }, mostrar: [construir], muestra: ['descarta', 'elige', 'fin.sobran'] },
				{ titulo: 'Dos partes que no se tocan', texto: 'Se acaba la lista y siguen quedando dos grupos: sale un árbol en cada parte.', parametros: { ejemplo: 'dosPartes' }, mostrar: [construir], muestra: ['fin.partes'] },
				{ titulo: 'Todas pesan lo mismo', texto: 'Cualquier orden vale. Lo único que importa es no cerrar ciclos.', parametros: { ejemplo: 'iguales' }, mostrar: [construir], muestra: ['lista.yaEstaba', 'descarta'] },
				{ titulo: 'Parar antes para agrupar', texto: 'Si nos detenemos con tres grupos, cada uno reúne a los que están más cerca.', parametros: { ejemplo: 'racimos' }, mostrar: [['agrupar', { grupos: 3 }]], muestra: ['lista.agrupa', 'fin.grupos'] },
				{ titulo: 'Un grafo que ya era un árbol', texto: 'Sin ciclos no hay nada que descartar: hacen falta todas.', parametros: { ejemplo: 'arbol' }, mostrar: [construir], muestra: ['fin.justas'] }
			],
			retos: [
				{
					titulo: 'Una rebaja', texto: 'La arista entre C y E pesa 8 y se queda fuera. Cámbiale el peso para que forme parte del árbol, y constrúyelo.', limite: 2,
					pista: 'Unir dos vértices que ya están unidos cambia el peso. Tiene que mirarse antes de que C y E estén en el mismo grupo.', solucion: [unir('C', 'E', 4), construir],
					logrado: ({ modelo }) => modelo.grupos.length === 1 && modelo.aristas.length === 9 && modelo.elegidas.includes('C>E') && modelo.arista('C>E').peso !== 8
				},
				{
					titulo: 'Ni un descarte', texto: 'Con un solo cambio en el grafo de siete vértices, consigue que el árbol salga sin descartar ninguna arista.', limite: 2,
					pista: 'Mira cuál se descarta y haz que no llegue a mirarse.', solucion: [unir('A', 'B', 7), construir],
					logrado: ({ modelo, claves }) => modelo.vertices.length === 7 && modelo.grupos.length === 1 && !claves.includes('descarta')
				}
			],
			casosLimite: [
				...casosLimiteGrafo,
				[...quitar('A', 'B', 'C', 'D', 'E'), construir, ['desconectar', { de: 'F', a: 'G' }], construir, ['agrupar', { grupos: 2 }], ...quitar('F'), construir, ['agrupar', { grupos: 2 }], ...quitar('G'), construir],
				[unir('C', 'E', 8), ['agrupar', { grupos: 7 }], ['agrupar', { grupos: 40 }], construir, construir],
				[...Array.from({ length: 5 }, () => ['agregarVertice', {}]), unir('H', 'I', 1), unir('J', 'K', 1), unir('A', 'L', 1), construir]
			]
		}
	}
});
