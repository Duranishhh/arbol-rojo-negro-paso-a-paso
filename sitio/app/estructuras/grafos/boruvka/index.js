import { definir } from '../../../nucleo/definir.js';
import { parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { Boruvka, nombre } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const construir = ['construir', {}];
const avanzar = ['avanzar', {}];
const unir = (de, a, peso) => ['conectar', { de, a, peso }];
const separar = (de, a) => ['desconectar', { de, a }];
const quitar = (...vertices) => vertices.map(vertice => ['quitarVertice', { vertice }]);

// ---- Reglas ---------------------------------------------------------------------

/** Las partes que forman las aristas del árbol, calculadas aparte de los grupos del modelo. */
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
	texto: 'Las aristas del árbol nunca forman un ciclo.',
	revisar: m => new Set(Object.values(partes(m))).size === m.vertices.length - m.elegidas.length || m.elegidas
};
const gruposExactos = {
	texto: 'Dos vértices están en el mismo grupo solo si las aristas del árbol llevan de uno a otro.',
	revisar: m => {
		const parte = partes(m);
		const mal = m.grupos.filter(g => m.vertices.some(v => g.miembros.includes(v.id) !== (parte[v.id] === parte[g.miembros[0]])));
		return mal.length === 0 || mal.flatMap(g => g.miembros);
	}
};
const laMasBarata = {
	texto: 'Lo que elige un grupo es su salida más barata y, si hay empate, la primera por orden alfabético.',
	revisar: m => {
		const mal = m.grupos.filter(g => g.elige).filter(g => {
			const suya = m.arista(g.elige);
			const salidas = m.aristas.filter(e => g.miembros.includes(e.de) !== g.miembros.includes(e.a));
			return !salidas.includes(suya) || salidas.some(e => e.peso < suya.peso || (e.peso === suya.peso && nombre(e) < nombre(suya)));
		});
		return mal.length === 0 || mal.map(g => g.elige);
	}
};

export default definir({
	id: 'boruvka',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'frontera', 'solucion', 'visitado', 'descartado', 'borrar', 'error'],
	leyenda: {
		activo: 'El grupo que elige', comparando: 'Las otras salidas del grupo', nuevo: 'Recién elegida o añadida', frontera: 'Elegida, a la espera de los demás',
		solucion: 'Del árbol', visitado: 'Grupo sin salidas', descartado: 'Descartada', error: 'Cerraría un ciclo'
	},
	variantes: {
		rondas: {
			titulo: 'Por rondas',
			resumen: 'En cada ronda, todos los grupos eligen su salida más barata y se añaden a la vez.',
			modelo: Boruvka,
			dibujar,
			arrastrar,
			parametros: parametrosGrafo({ ejemplos: GRAFOS }),
			operaciones: {
				construir: { titulo: 'Construir el árbol', principal: true, ayuda: 'Empieza de cero y hace todas las rondas que hagan falta.' },
				avanzar: { titulo: 'Una ronda', ayuda: 'Hace una sola ronda y se detiene. Si vuelves a pulsar, sigue con la siguiente.' },
				...operacionesEditar({ conPeso: true })
			},
			contadores: { rondas: 'Rondas', aristas: 'Salidas miradas', elegidas: 'Aristas añadidas', peso: 'Peso añadido' },
			reglas: [sinCiclos, gruposExactos, laMasBarata],
			escenarios: [
				{ titulo: 'Todos eligen a la vez', texto: 'Siete vértices se unen en dos rondas: primero eligen siete grupos y después solo dos.', mostrar: [construir], muestra: ['elige.barata', 'elige.barata.repetida', 'anade', 'funde', 'descarta', 'ronda.otra', 'fin.sobran'] },
				{ titulo: 'Siempre de dos en dos', texto: 'El caso más lento: todas las elecciones se repiten y los grupos solo se juntan por parejas. De ocho a cuatro, a dos y a uno.', parametros: { ejemplo: 'tresRondas' }, mostrar: [construir], muestra: ['elige.barata.repetida', 'ronda.otra', 'fin.sobran'] },
				{ titulo: 'Una sola ronda', texto: 'El caso más rápido: cada vértice elige hacia el anterior, salvo A, que no tiene, y quedan todos enganchados a la primera.', parametros: { ejemplo: 'cadena' }, mostrar: [construir], muestra: ['funde.todos', 'fin.sobran'] },
				{ titulo: 'Empates en un triángulo', texto: 'Las tres aristas pesan lo mismo. Sin una regla común se podrían elegir las tres y cerrar un ciclo.', parametros: { ejemplo: 'triangulo' }, mostrar: [construir], muestra: ['regla.empates', 'elige.empate', 'elige.empate.repetida'] },
				{ titulo: 'Dos partes que no se tocan', texto: 'Una parte termina antes que la otra y deja de elegir. Al final sale un árbol en cada una.', parametros: { ejemplo: 'dosPartes' }, mostrar: [construir], muestra: ['sinSalida', 'fin.partes'] }
			],
			retos: [
				{
					titulo: 'A la primera', texto: 'El grafo de siete vértices necesita dos rondas. Cambia un solo peso para que baste con una, y construye el árbol.', limite: 2,
					pista: 'Los dos grupos de la primera ronda se unirían si alguien eligiera una arista entre ellos. Fíjate en E y en la regla de los empates.', solucion: [unir('C', 'E', 1), construir],
					logrado: ({ modelo }) => modelo.vertices.length === 7 && modelo.aristas.length === 9 && modelo.grupos.length === 1 && modelo.ronda === 1
				},
				{
					titulo: 'Romper la cadena', texto: 'Aquí basta una ronda. Cambia un solo peso para que hagan falta dos, y construye el árbol.', parametros: { ejemplo: 'cadena' }, limite: 2,
					pista: 'Desde B, cada vértice elige hacia el anterior. Haz que uno del medio prefiera mirar hacia el otro lado.', solucion: [unir('C', 'D', 10), construir],
					logrado: ({ modelo }) => modelo.vertices.length === 6 && modelo.aristas.length === 9 && modelo.grupos.length === 1 && modelo.ronda === 2
				}
			],
			casosLimite: [
				...casosLimiteGrafo,
				[...quitar('A', 'B', 'C', 'D', 'E'), construir, avanzar, avanzar, separar('F', 'G'), construir, avanzar, ...quitar('F'), construir, avanzar, ...quitar('G'), construir, avanzar],
				[avanzar, avanzar, avanzar, avanzar, construir, construir],
				[separar('F', 'G'), avanzar, avanzar, avanzar, unir('F', 'G', 2), avanzar],
				{ parametros: { ejemplo: 'cadena' }, acciones: [...[['A', 'C'], ['B', 'D'], ['C', 'E'], ['D', 'F']].map(([de, a]) => separar(de, a)), construir] },
				[...Array.from({ length: 5 }, () => ['agregarVertice', {}]), unir('H', 'I', 1), unir('J', 'K', 1), unir('A', 'L', 1), construir]
			]
		}
	}
});
