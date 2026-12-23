import { definir } from '../../../nucleo/definir.js';
import { vertice, parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { Articulaciones, Puentes } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const buscar = origen => ['buscar', { origen }];
const fallaVertice = v => ['fallar', { vertice: v }];
const fallaArista = (de, a) => ['fallar', { de, a }];
const unir = (de, a) => ['conectar', { de, a }];
const separar = (de, a) => ['desconectar', { de, a }];
const quitar = v => ['quitarVertice', { vertice: v }];
const cumplen = mal => mal.length === 0 || mal;

// ---- Reglas ---------------------------------------------------------------------

const alcanceMenor = {
	texto: 'El alcance de un vértice nunca es mayor que su número.',
	revisar: m => cumplen(Object.keys(m.numero).filter(v => m.alcance[v] > m.numero[v]))
};
const alcanceDeVerdad = {
	texto: 'Desde cada vértice hay camino hasta el de su alcance sin usar la arista por la que se llegó.',
	revisar: m => cumplen(Object.keys(m.numero).filter(v => {
		const meta = Object.keys(m.numero).find(w => m.numero[w] === m.alcance[v]);
		return !m.alcanzables(v, m.llegada[v]?.arista).includes(meta);
	}))
};
const verticesQueParten = {
	texto: 'Sin un punto de articulación, sus vecinos quedan en trozos sin camino entre ellos.',
	revisar: m => cumplen(m.debiles.filter(v => m.trozosSin(v, m.vecinos(v).map(n => n.vertice.id)).length < 2))
};
const aristasQueParten = {
	texto: 'Sin un puente, no queda camino entre sus dos puntas.',
	revisar: m => cumplen(m.aristas.filter(e => m.debiles.includes(e.id) && m.trozosSin(e.id, [e.de, e.a]).length < 2).map(e => e.id))
};

// ---- Lo que comparten las variantes ---------------------------------------------

const comun = {
	arrastrar,
	dibujar,
	parametros: parametrosGrafo({ ejemplos: GRAFOS }),
	contadores: { visitas: 'Vértices visitados' }
};
const BUSCAR = { principal: true, campos: [vertice('origen', 'Empezar por')], ayuda: 'Recorre todo el grafo desde el vértice que elijas. El resultado no depende de por dónde se empiece.' };
const ESTADOS = ['activo', 'comparando', 'nuevo', 'frontera', 'visitado', 'borrar'];
const LEYENDA = { activo: 'Aquí estamos', comparando: 'Lo que se mira', frontera: 'A medias', visitado: 'Terminado', borrar: 'Falla' };
const vaciarMenosUno = [...'ABCDE'].map(quitar);

/** Dos vértices que estén unidos, para no proponer casi siempre una arista que no existe. */
const unaArista = (m, azar) => {
	const e = azar.elegir(m.aristas);
	return e ? { de: e.de, a: e.a } : {};
};

export default definir({
	id: 'articulacion',
	textos,
	guia,
	comun,
	variantes: {
		vertices: {
			titulo: 'Puntos de articulación',
			resumen: 'Los vértices que, si fallan, parten el grafo. Se encuentran todos en un solo recorrido.',
			modelo: Articulaciones,
			estados: [...ESTADOS, 'encontrado'],
			leyenda: { ...LEYENDA, encontrado: 'Punto de articulación' },
			operaciones: {
				buscar: { titulo: 'Buscar puntos', ...BUSCAR },
				fallar: { titulo: '¿Y si falla?', campos: [vertice('vertice', 'Vértice')], ayuda: 'Imagina que un vértice falla y mira cómo quedan los demás. El grafo no se cambia.' },
				...operacionesEditar()
			},
			reglas: [alcanceMenor, alcanceDeVerdad, verticesQueParten],
			escenarios: [
				{ titulo: 'Dos triángulos y una arista', texto: 'Los triángulos aguantan, pero lo que hay a un lado depende de C y de D para llegar al otro.', mostrar: [buscar('A')], muestra: ['baja', 'vuelta', 'corta.justo', 'corta.nada', 'pasa', 'raiz.una', 'fin.hay'] },
				{ titulo: '¿Qué pasa si falla?', texto: 'Con B no ocurre nada. Con C, el grafo se parte.', mostrar: [fallaVertice('B'), fallaVertice('C')], muestra: ['falla.aguanta', 'falla.parte'] },
				{ titulo: 'Empezar justo en él', texto: 'C une los dos triángulos y es el primero: se descubre contando las ramas que salen de él.', parametros: { ejemplo: 'pajarita' }, mostrar: [buscar('C')], muestra: ['raiz.primera', 'raiz.segunda', 'fin.hay'] },
				{ titulo: 'Un círculo', texto: 'La última arista vuelve al principio, y la noticia sube de uno en uno.', parametros: { ejemplo: 'circulo' }, mostrar: [buscar('A')], muestra: ['vuelta', 'pasa', 'raiz.una', 'fin.ninguno'] },
				{ titulo: 'Sin ciclos', texto: 'En un árbol, todo vértice con más de un vecino es imprescindible.', parametros: { ejemplo: 'arbol' }, mostrar: [buscar('A')], muestra: ['corta.nada', 'corta.otra', 'raiz.segunda'] }
			],
			retos: [
				{
					titulo: 'Una red sin puntos débiles', texto: 'Añade una sola arista a los dos triángulos para que no quede ningún punto de articulación. Después búscalos.', limite: 2,
					pista: 'Hace falta otro camino entre los dos lados que no pase ni por C ni por D.', solucion: [unir('A', 'E'), buscar('A')],
					logrado: ({ modelo, claves }) => claves.includes('fin.ninguno') && modelo.vertices.length === 6 && modelo.aristas.length === 8
				}
			],
			casosLimite: [
				...casosLimiteGrafo,
				[...vaciarMenosUno, fallaVertice('F'), buscar('F'), ['agregarVertice', {}], unir('A', 'F'), fallaVertice('A'), buscar('F'), buscar('Z'), fallaVertice('Z')],
				[unir('B', 'D'), unir('A', 'D'), buscar('A'), buscar('C'), buscar('E')],
				{ parametros: { ejemplo: 'dosPartes' }, acciones: [buscar('F'), quitar('A'), quitar('D'), buscar('B')] },
				{ parametros: { ejemplo: 'arbol' }, acciones: [unir('A', 'D'), unir('A', 'F'), buscar('B'), ['agregarVertice', {}], unir('A', 'H'), buscar('A')] },
				{ parametros: { ejemplo: 'dobles' }, acciones: [buscar('A'), fallaVertice('A'), fallaVertice('B')] }
			]
		},
		aristas: {
			titulo: 'Puentes',
			resumen: 'Las aristas que, si se cortan, parten el grafo. El mismo recorrido, con otra comparación.',
			modelo: Puentes,
			estados: [...ESTADOS, 'solucion'],
			leyenda: { ...LEYENDA, activo: 'Aquí estamos, o el rodeo', solucion: 'Puente' },
			operaciones: {
				buscar: { titulo: 'Buscar puentes', ...BUSCAR },
				fallar: { titulo: '¿Y si falla?', campos: [vertice('de', 'Desde'), vertice('a', 'Hasta')], proponer: unaArista, ayuda: 'Imagina que una arista falla y busca otro camino entre sus dos puntas. El grafo no se cambia.' },
				...operacionesEditar()
			},
			reglas: [alcanceMenor, alcanceDeVerdad, aristasQueParten],
			escenarios: [
				{ titulo: 'Un puente entre dos triángulos', texto: 'Cada triángulo ofrece un rodeo. La arista que los une, no.', mostrar: [buscar('A')], muestra: ['vuelta', 'rodeo.justo', 'puente', 'rodeo', 'fin.puentes'] },
				{ titulo: '¿Qué pasa si falla?', texto: 'Si se corta A–B se puede ir por C. Si se corta C–D, no hay por dónde.', mostrar: [fallaArista('A', 'B'), fallaArista('C', 'D')], muestra: ['falla.rodeo', 'falla.puente'] },
				{ titulo: 'Un punto débil sin puentes', texto: 'Si falla el vértice C, el grafo se parte. Pero ninguna arista es imprescindible.', parametros: { ejemplo: 'pajarita' }, mostrar: [buscar('A')], muestra: ['rodeo.justo', 'fin.sinPuentes'] },
				{ titulo: 'Aristas dobles', texto: 'Entre A y B hay dos aristas: si falla una, queda la otra. Entre B y C solo hay una.', parametros: { ejemplo: 'dobles' }, mostrar: [buscar('A')], muestra: ['vuelta.doble', 'rodeo.justo', 'puente', 'fin.puentes'] },
				{ titulo: 'Sin ciclos', texto: 'En un árbol no hay rodeos: todas las aristas son puentes.', parametros: { ejemplo: 'arbol' }, mostrar: [buscar('A')], muestra: ['puente', 'fin.todas'] }
			],
			retos: [
				{
					titulo: 'Dos aristas para no depender de ninguna', texto: 'Añade dos aristas al árbol para que no quede ningún puente. Después búscalos.', parametros: { ejemplo: 'arbol' }, limite: 3,
					pista: 'Los cuatro de abajo solo tienen una arista cada uno. Todos necesitan otra, y cada rodeo tiene que cruzar de un lado al otro.', solucion: [unir('D', 'F'), unir('E', 'G'), buscar('A')],
					logrado: ({ modelo, claves }) => claves.includes('fin.sinPuentes') && modelo.vertices.length === 7 && modelo.aristas.length === 8
				}
			],
			casosLimite: [
				...casosLimiteGrafo,
				[...vaciarMenosUno, fallaArista('F', 'F'), buscar('F'), ['agregarVertice', {}], unir('A', 'F'), fallaArista('A', 'F'), buscar('F'), buscar('Z'), fallaArista('A', 'Z')],
				[unir('B', 'D'), unir('A', 'D'), buscar('A'), buscar('C'), separar('C', 'D'), buscar('E')],
				{ parametros: { ejemplo: 'dosPartes' }, acciones: [buscar('F'), quitar('A'), quitar('D'), buscar('B')] },
				{ parametros: { ejemplo: 'dobles' }, acciones: [fallaArista('A', 'B'), fallaArista('B', 'C'), separar('A', 'B'), buscar('D'), fallaArista('A', 'B')] }
			]
		}
	}
});
