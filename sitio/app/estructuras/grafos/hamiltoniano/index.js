import { definir, opcion } from '../../../nucleo/definir.js';
import { vertice, parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { GRAFOS, CIUDADES } from './grafos.js';
import { Hamiltoniano } from './modelo.js';
import { Viajante } from './modelo-viajante.js';
import { dibujarBusqueda, dibujarRutas } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const ciclo = origen => ['buscar', { origen, meta: 'ciclo' }];
const camino = origen => ['buscar', { origen, meta: 'camino' }];
const cercano = origen => ['vecinoCercano', { origen }];
const mejor = origen => ['mejorRuta', { origen }];
const unir = (de, a, peso) => ['conectar', { de, a, peso }];
const cortar = (de, a) => ['desconectar', { de, a }];
const quitar = letras => [...letras].map(v => ['quitarVertice', { vertice: v }]);
const anadir = n => Array.from({ length: n }, () => ['agregarVertice', {}]);

/** Todas las uniones entre dos grupos de vértices, o dentro de uno, que no estaban en el ejemplo. */
const unirBandos = (unos, otros, nuevos) => [...unos].flatMap(v => [...otros].filter(w => nuevos.includes(v) || nuevos.includes(w)).map(w => unir(v, w)));
const unirTodos = (letras, antes) => [...letras].flatMap((v, i) => [...letras.slice(i + 1)].filter(w => !(antes.includes(v) && antes.includes(w))).map((w, j) => unir(v, w, 20 + (i * 7 + j * 5) % 9)));

// ---- Reglas ---------------------------------------------------------------------

const sinRepetir = {
	texto: 'Ningún vértice está dos veces en el camino.',
	revisar: m => {
		const repetidos = m.camino.map(n => n.v).filter((v, i, todos) => todos.indexOf(v) !== i);
		return repetidos.length === 0 || repetidos;
	}
};
const porAristas = {
	texto: 'Cada vértice del camino está unido al siguiente por una arista del grafo.',
	revisar: m => {
		const ruta = m.ruta();
		const mal = ruta.slice(1).filter((v, i) => !m.aristaEntre(ruta[i], v));
		return mal.length === 0 || mal;
	}
};
const mejorDeVerdad = {
	texto: 'La mejor ruta conocida pasa por todas las ciudades, vuelve al principio y cuesta lo que suman sus aristas.',
	revisar: m => {
		if (!m.mejor) {
			return true;
		}
		const { ruta, coste } = m.mejor;
		const suma = ruta.slice(1).reduce((total, v, i) => total + (m.peso(ruta[i], v) ?? NaN), 0);
		return (suma === coste && new Set(ruta).size === m.vertices.length && ruta.length === m.vertices.length + 1 && ruta[0] === ruta.at(-1)) || ruta.slice(1);
	}
};

// ---- Variantes ------------------------------------------------------------------

const CONTADORES = { avances: 'Avances', vueltas: 'Vueltas atrás' };

export default definir({
	id: 'hamiltoniano',
	textos,
	guia,
	estados: ['activo', 'visitado', 'solucion', 'borrar', 'frontera', 'comparando', 'descartado', 'error', 'nuevo'],
	comun: { arrastrar, contadores: CONTADORES },
	variantes: {
		vueltaAtras: {
			titulo: 'Ciclo hamiltoniano',
			resumen: 'Alargar un camino sin repetir vértices y, cuando no se puede seguir, volver atrás y probar otra salida.',
			modelo: Hamiltoniano,
			dibujar: dibujarBusqueda,
			leyenda: { activo: 'Final del camino', visitado: 'En el camino', solucion: 'Aristas del camino, o el resultado', borrar: 'Aquí no se puede seguir', frontera: 'Falta por visitar', comparando: 'Hay que volver aquí', descartado: 'Ya usado o probado', error: 'Lo hace imposible' },
			parametros: parametrosGrafo({ ejemplos: GRAFOS }),
			operaciones: {
				buscar: { titulo: 'Buscar', principal: true, campos: [vertice('origen', 'Desde'), opcion('meta', 'Qué', [['ciclo', 'Ciclo'], ['camino', 'Camino']])], ayuda: 'Un ciclo tiene que volver al principio; un camino, no.' },
				...operacionesEditar()
			},
			costes: [{ operacion: 'Buscar un ciclo o un camino', mejor: 'V + A', medio: 'n!', peor: 'n!', porque: 'Con suerte no hay que volver atrás nunca. En el peor caso se prueban casi todos los órdenes posibles de los n vértices.' }],
			reglas: [sinRepetir, porAristas],
			escenarios: [
				{ titulo: 'Equivocarse y rectificar', texto: 'El camino avanza por el primer vecino libre. Cuando no puede seguir, o no puede volver a A, deshace lo justo.', mostrar: [ciclo('A')], muestra: ['avanza', 'callejon', 'vuelve', 'avanza.otro', 'noCierra', 'fin.ciclo'] },
				{ titulo: 'Petersen: camino sí, ciclo no', texto: 'Todos los vértices tienen tres aristas. Hay un camino que pasa por todos, pero ninguno puede volver al principio.', parametros: { ejemplo: 'petersen' }, mostrar: [camino('A'), ciclo('A')], muestra: ['fin.camino', 'noCierra', 'deprisa.nada', 'fin.sin.ciclo'] },
				{ titulo: 'Lo que se ve a simple vista', texto: 'G está en una punta: se puede entrar, pero no salir. Para un ciclo no hace falta ni empezar; para un camino, sí.', parametros: { ejemplo: 'barrio' }, mostrar: [ciclo('A'), camino('A')], muestra: ['imposible.grado', 'fin.camino'] },
				{ titulo: 'Tres contra cuatro', texto: 'Los tres de arriba solo se unen con los cuatro de abajo. Al ir alternando no pueden salir las cuentas, pero la búsqueda no lo sabe y lo prueba todo.', parametros: { ejemplo: 'bandos' }, mostrar: [ciclo('A')], muestra: ['callejon', 'deprisa.nada', 'fin.sin.ciclo'] },
				{ titulo: 'El caballo, en un tablero pequeño', texto: 'Cada vértice es una casilla de un tablero de cuatro por tres, y cada arista, un salto de caballo. Se busca pisarlas todas sin repetir.', parametros: { ejemplo: 'caballo' }, mostrar: [camino('E')], muestra: ['callejon', 'vuelve', 'fin.camino'] },
				{ titulo: 'La vuelta al dodecaedro', texto: 'Es el juego que inventó Hamilton y que se vendió desde 1859: pasar por las veinte esquinas de un dodecaedro y volver a la primera.', parametros: { ejemplo: 'dodecaedro' }, mostrar: [ciclo('A')], muestra: ['fin.ciclo'] }
			],
			retos: [
				{
					titulo: 'Uno sobra', texto: 'En el grafo de Petersen no hay ciclo que pase por los diez vértices. Quita uno solo y encuentra un ciclo que pase por los otros nueve.', parametros: { ejemplo: 'petersen' }, limite: 2,
					pista: 'No hace falta tocar ninguna arista más. ¿Importa cuál quites?', solucion: [...quitar('J'), ciclo('A')],
					logrado: ({ modelo }) => modelo.cerrado && modelo.vertices.length === 9 && modelo.aristas.length === 12
				}
			],
			casosLimite: [
				...casosLimiteGrafo,
				[ciclo('Z'), ...quitar('ABCD'), ciclo('E'), camino('E'), ...quitar('F'), ciclo('E'), ...quitar('G'), ciclo('E'), camino('E'), ...quitar('E'), ciclo('A'), ...anadir(1), camino('A')],
				{ parametros: { ejemplo: 'completo' }, acciones: [ciclo('C'), ...anadir(3), unir('F', 'G'), unir('G', 'H'), unir('F', 'H'), ciclo('A'), camino('A')] },
				{ parametros: { ejemplo: 'bandos' }, acciones: [camino('A'), camino('D'), ...anadir(5), ...unirBandos('ABCHI', 'DEFGJKL', 'HIJKL'), ciclo('A')] }
			]
		},
		viajante: {
			titulo: 'El viajante',
			resumen: 'Cada arista tiene un precio. Una regla rápida que puede fallar, y la búsqueda de la ruta más barata abandonando lo que ya no puede ganar.',
			modelo: Viajante,
			dibujar: dibujarRutas,
			leyenda: { activo: 'Última ciudad del camino', visitado: 'En el camino', solucion: 'Aristas del camino, o la mejor ruta', borrar: 'Aquí no se sigue', frontera: 'Falta por visitar', comparando: 'Adonde se querría ir', descartado: 'Ya usada, probada o cara', error: 'Lo hace imposible' },
			parametros: parametrosGrafo({ ejemplos: CIUDADES }),
			operaciones: {
				vecinoCercano: { titulo: 'Vecino más cercano', principal: true, campos: [vertice('origen', 'Desde')], ayuda: 'Va siempre a la ciudad sin visitar más barata, sin rectificar.' },
				mejorRuta: { titulo: 'Mejor ruta', principal: true, campos: [vertice('origen', 'Desde')], ayuda: 'Prueba todas las posibilidades, menos las que ya no pueden ganar.' },
				...operacionesEditar({ conPeso: true })
			},
			costes: [
				{ operacion: 'Vecino más cercano', medio: 'V²', peor: 'V²', porque: 'En cada ciudad se miran las que faltan, y se hace una vez por ciudad.' },
				{ operacion: 'Mejor ruta', medio: 'n!', peor: 'n!', porque: 'Abandonar pronto ahorra muchísimo, pero no cambia el fondo: cada ciudad nueva multiplica las rutas posibles.' }
			],
			reglas: [sinRepetir, porAristas, mejorDeVerdad],
			escenarios: [
				{ titulo: 'Lo barato sale caro', texto: 'Ir siempre a la ciudad más barata parece buena idea, hasta que toca volver a casa.', mostrar: [cercano('A')], muestra: ['cerca.va', 'cerca.unica', 'cerca.vuelve'] },
				{ titulo: 'La mejor ruta', texto: 'Las mismas ciudades. Ahora se prueba todo, menos lo que ya cuesta tanto como la mejor ruta conocida.', mostrar: [mejor('A')], muestra: ['ruta.referencia', 'ruta.poda', 'ruta.vuelve', 'ruta.gana', 'fin.mejora'] },
				{ titulo: 'Solo cuatro ciudades', texto: 'Con cuatro solo hay tres vueltas distintas, y cada una se puede recorrer en los dos sentidos.', parametros: { ejemplo: 'cuatro' }, mostrar: [cercano('A'), mejor('A')], muestra: ['cerca.vuelve', 'ruta.gana', 'fin.mejora'] },
				{ titulo: 'Faltan carreteras', texto: 'No todas las ciudades están unidas. La regla rápida pasa por todas y luego no puede volver; la búsqueda rectifica y encuentra una ruta.', parametros: { ejemplo: 'carreteras' }, mostrar: [cercano('A'), mejor('A')], muestra: ['cerca.noVuelve', 'ruta.sinReferencia', 'ruta.primera', 'fin.ruta'] }
			],
			retos: [
				{
					titulo: 'Salir de otro sitio', texto: 'Saliendo de A, la regla del vecino más cercano da una ruta por 13. Sin cambiar el grafo, encuentra una salida con la que esa misma regla dé una por 9.', limite: 2,
					pista: 'El problema era volver de B a A, que cuesta 7. ¿Desde dónde saldrías para no tener que usar esa arista?', solucion: [cercano('D')],
					logrado: ({ modelo }) => modelo.cerrado && modelo.costeCerrado() === 9 && modelo.aristas.length === 10 && modelo.aristas.reduce((suma, e) => suma + e.peso, 0) === 49
				}
			],
			casosLimite: [
				...casosLimiteGrafo,
				[cercano('Z'), unir('A', 'B', 9), mejor('B'), ...quitar('AB'), cercano('C'), mejor('C'), ...quitar('C'), cercano('D'), ...quitar('DE'), mejor('A'), ...anadir(1), mejor('A')],
				{ parametros: { ejemplo: 'cuatro' }, acciones: [unir('A', 'B', 2), unir('A', 'C', 2), unir('A', 'D', 2), unir('B', 'C', 2), unir('B', 'D', 2), unir('C', 'D', 2), cercano('A'), mejor('A'), cortar('A', 'D'), cercano('A'), mejor('A')] },
				{ parametros: { ejemplo: 'carreteras' }, acciones: [cortar('B', 'D'), cercano('A'), mejor('A')] },
				[...anadir(7), ...unirTodos('ABCDEFGHIJKL', 'ABCDE'), mejor('A')]
			]
		}
	}
});
