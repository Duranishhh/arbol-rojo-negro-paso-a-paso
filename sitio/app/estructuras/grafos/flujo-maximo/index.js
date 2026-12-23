import { definir, numero } from '../../../nucleo/definir.js';
import { vertice, parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { REDES } from './redes.js';
import { PorProfundidad } from './modelo-profundidad.js';
import { PorAnchura } from './modelo-anchura.js';
import { PorNiveles } from './modelo-niveles.js';
import { dibujar, dibujarConResidual } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const CALCULAR = ['calcular', {}];
const UNO = ['unCamino', {}];
const FASE = ['unaFase', {}];
const unir = (de, a, peso) => ['conectar', { de, a, peso }];
const extremos = (fuente, sumidero) => ['elegirExtremos', { fuente, sumidero }];
const quitar = vertices => [...vertices].map(v => ['quitarVertice', { vertice: v }]);
const OTRO = ['agregarVertice', {}];

// ---- Reglas ---------------------------------------------------------------------

const cabeEnTodas = {
	texto: 'Por ninguna arista pasa más de lo que cabe, ni menos que nada.',
	revisar: m => {
		const mal = m.aristas.filter(e => m.flujoDe(e.id) < 0 || m.flujoDe(e.id) > e.peso);
		return mal.length === 0 || mal;
	}
};
const nadaSeGuarda = {
	texto: 'Lo que entra en cada vértice es lo mismo que sale, menos en la fuente y en el sumidero.',
	revisar: m => {
		const mal = m.vertices.filter(v => v.id !== m.fuente && v.id !== m.sumidero && m.sobra(v.id) !== 0);
		return mal.length === 0 || mal;
	}
};
const nuncaMasCortos = {
	texto: 'Ningún camino tiene menos aristas que el anterior.',
	revisar: m => {
		const largos = m.caminos.map(c => c.tramos);
		return largos.every((n, i) => i === 0 || n >= largos[i - 1]) || m.caminos;
	}
};
const deNivelEnNivel = {
	texto: 'Cada tramo del camino baja justo un nivel.',
	revisar: m => m.camino.every(t => m.nivel[t.a] === m.nivel[t.de] + 1) || m.camino.map(t => t.arista)
};

// ---- Lo común -------------------------------------------------------------------

const operaciones = {
	calcular: { titulo: 'Flujo máximo', principal: true, ayuda: 'Empieza de cero y sigue hasta que no cabe nada más.' },
	unCamino: { titulo: 'Un camino', ayuda: 'Añade un solo camino a lo que ya haya, con la búsqueda paso a paso.', frecuencia: 5 },
	elegirExtremos: { titulo: 'Extremos', campos: [vertice('fuente', 'Fuente'), vertice('sumidero', 'Sumidero')], ayuda: 'Elige la fuente, por donde entra el agua, y el sumidero, por donde sale.', frecuencia: 1 },
	...operacionesEditar({ conPeso: true }),
	conectar: {
		titulo: 'Unir', campos: [vertice('de', 'Desde'), vertice('a', 'Hasta'), numero('peso', 'Capacidad', { min: 1, max: 1000, proponer: (m, azar) => azar.entre(1, 10) })],
		ayuda: 'Si ya hay una arista en ese sentido, cambia su capacidad.', frecuencia: 3
	}
};

const { unCamino: _, ...sinUnCamino } = operaciones;

const comun = {
	dibujar,
	arrastrar,
	vistas: { red: { titulo: 'La red', dibujar }, residual: { titulo: 'Red y residual', dibujar: dibujarConResidual } },
	parametros: parametrosGrafo({ ejemplos: REDES }),
	operaciones,
	contadores: { caminos: 'Caminos usados', busquedas: 'Búsquedas' },
	reglas: [cabeEnTodas, nadaSeGuarda],
	casosLimite: [
		...casosLimiteGrafo.map(acciones => acciones.map(([nombre, args]) => [nombre, nombre === 'conectar' ? { peso: 3, ...args } : args])),
		[extremos('A', 'A'), extremos('A', 'Z'), extremos('Z', 'A'), extremos('S', 'F'), CALCULAR, extremos('A', 'D'), CALCULAR, unir('F', 'S', 20), extremos('F', 'S'), CALCULAR],
		[unir('F', 'A', 8), unir('B', 'A', 5), unir('S', 'F', 4), CALCULAR],
		[...quitar('AB'), CALCULAR, ...quitar('F'), CALCULAR, OTRO, extremos('A', 'S'), ...quitar('S'), CALCULAR, ...quitar('ACD'), CALCULAR]
	]
};

export default definir({
	id: 'flujo-maximo',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'frontera', 'visitado', 'descartado', 'solucion', 'borrar'],
	leyenda: { activo: 'El camino', comparando: 'Lo que se mira: cuello o marcha atrás', visitado: 'Ya mirado', descartado: 'Sin salida por ahora', solucion: 'Corte mínimo' },
	comun,
	variantes: {
		profundidad: {
			titulo: 'En profundidad',
			resumen: 'Ford y Fulkerson: vale el primer camino que aparezca, y si estorba se corrige después.',
			modelo: PorProfundidad,
			parametros: {
				...comun.parametros,
				orden: { titulo: 'Qué vecino se prueba antes', opciones: [['letra', 'El primero por orden alfabético'], ['turnos', 'El que lleva más tiempo sin usarse']], inicial: 'letra' }
			},
			costes: [
				{ operacion: 'Cada camino', medio: 'V + A', peor: 'V + A', porque: 'Es un recorrido en profundidad: cada vértice y cada arista se miran como mucho una vez. Lo que no tiene un límite bueno es el número de caminos: en el peor caso, uno por cada unidad de agua que llega.' }
			],
			escenarios: [
				{ titulo: 'Seis vértices, cuatro caminos', texto: 'El último camino solo existe si se devuelve agua que ya se había mandado.', mostrar: [CALCULAR], muestra: ['avanza', 'cuello', 'empujar', 'camino.rodeo', 'vuelta', 'empujar.vuelta', 'sinCamino', 'corte'] },
				{ titulo: 'Corregir una mala elección', texto: 'El primer camino ocupa el atajo del medio. Hay que deshacerlo para que quepa todo.', parametros: { ejemplo: 'rombo' }, mostrar: [CALCULAR], muestra: ['vuelta', 'empujar.vuelta', 'corte'] },
				{ titulo: 'De uno en uno hasta dos mil', texto: 'Los caminos pasan siempre por la arista estrecha, una vez hacia delante y otra marcha atrás.', parametros: { ejemplo: 'estrecha', orden: 'turnos' }, mostrar: [CALCULAR], muestra: ['vuelta', 'repetidos', 'corte'] },
				{ titulo: 'El grafo residual', texto: 'La segunda red enseña lo que aún se puede mover. Los caminos se buscan ahí.', parametros: { ejemplo: 'rombo' }, ajustes: { vista: 'residual' }, mostrar: [CALCULAR], muestra: ['vuelta', 'sinCamino'] }
			],
			retos: [
				{
					titulo: 'Ampliar donde hace falta', texto: 'En la red de seis vértices llegan 11. Cambia la capacidad de una sola arista, sin añadir ninguna, para que lleguen al menos 13.', limite: 2,
					pista: 'Fuera del corte mínimo no sirve de nada ampliar. Y dentro, mira a dónde va a parar el agua.', solucion: [unir('D', 'S', 4), CALCULAR],
					logrado: ({ modelo, claves }) => claves.includes('corte') && modelo.aristas.length === 9 && modelo.fuente === 'F' && modelo.sumidero === 'S' && modelo.total() >= 13
				}
			]
		},
		anchura: {
			titulo: 'En anchura',
			resumen: 'Edmonds y Karp: siempre el camino con menos aristas. Así nunca hacen falta demasiados.',
			modelo: PorAnchura,
			reglas: [cabeEnTodas, nadaSeGuarda, nuncaMasCortos],
			escenarios: [
				{ titulo: 'Seis vértices, tres caminos', texto: 'Siempre el camino con menos aristas. En esta red no hace falta corregir nada.', mostrar: [CALCULAR], muestra: ['ola.inicio', 'ola', 'ola.llega', 'cuello', 'corto', 'corte'] },
				{ titulo: 'Dos caminos en vez de dos mil', texto: 'La arista estrecha del medio no está en ningún camino corto, así que ni se toca.', parametros: { ejemplo: 'estrecha' }, mostrar: [CALCULAR], muestra: ['corto', 'corte'] },
				{ titulo: 'También hay que volver atrás', texto: 'Elegir el camino corto no libra de corregir: el segundo devuelve parte del primero.', parametros: { ejemplo: 'cruzada' }, mostrar: [CALCULAR], muestra: ['vuelta', 'empujar.vuelta', 'corte'] },
				{ titulo: 'El grafo residual', texto: 'La búsqueda se hace en la segunda red, donde están también las flechas para devolver.', parametros: { ejemplo: 'cruzada' }, ajustes: { vista: 'residual' }, mostrar: [CALCULAR], muestra: ['corto', 'vuelta'] }
			],
			costes: [
				{ operacion: 'Cada camino', medio: 'V + A', peor: 'V + A', porque: 'Es un recorrido en anchura.' },
				{ operacion: 'Cuántos caminos hacen falta', peor: 'V·A', porque: 'Cada camino llena alguna arista, y una misma arista solo puede volver a llenarse cuando los caminos se han alargado. El peor caso casi nunca se da.' }
			],
			retos: [
				{
					titulo: 'Sin marcha atrás', texto: 'Añade una sola arista a esta red para que lleguen al menos 10 sin devolver nada por el camino.', parametros: { ejemplo: 'cruzada' }, limite: 2,
					pista: 'El primer camino deja a B sin salida. Dale otra.', solucion: [unir('B', 'D', 5), CALCULAR],
					logrado: ({ modelo, claves }) => claves.includes('corte') && !claves.includes('vuelta') && modelo.aristas.length === 8 && modelo.total() >= 10
				}
			]
		},
		niveles: {
			titulo: 'Por niveles',
			resumen: 'Dinic: se miden los niveles una vez y se aprovechan para varios caminos.',
			modelo: PorNiveles,
			reglas: [cabeEnTodas, nadaSeGuarda, deNivelEnNivel],
			operaciones: { calcular: operaciones.calcular, unaFase: { titulo: 'Una fase', ayuda: 'Mide los niveles una vez y usa todos los caminos que salgan de ahí.', frecuencia: 5 }, ...sinUnCamino },
			contadores: { caminos: 'Caminos usados', busquedas: 'Mediciones de niveles' },
			casosLimite: comun.casosLimite.map(acciones => [...acciones, FASE, FASE]),
			escenarios: [
				{ titulo: 'Dos caminos con una sola medición', texto: 'La primera fase aprovecha los mismos niveles para dos caminos. El tercero es más largo y necesita otra.', mostrar: [CALCULAR], muestra: ['nivel.uno', 'nivel', 'nivel.llega', 'apagar', 'baja.rodeo', 'fase.fin', 'niveles.otra', 'corte'] },
				{ titulo: 'Una fase no basta', texto: 'Al acabar la primera parece que no cabe nada más. Con los niveles nuevos aparece un camino que devuelve agua.', parametros: { ejemplo: 'cruzada' }, mostrar: [CALCULAR], muestra: ['fase.fin', 'niveles.otra', 'vuelta', 'corte'] },
				{ titulo: 'Repartir de uno en uno', texto: 'Tres personas, A, B y C, y tres tareas, D, E y G. Con capacidad 1 en todas las aristas, el flujo máximo dice quién hace cada una.', parametros: { ejemplo: 'parejas' }, mostrar: [CALCULAR], muestra: ['apagar.ninguna', 'cuello.igual', 'niveles.otra', 'vuelta', 'corte'] },
				{ titulo: 'El grafo residual', texto: 'Los niveles se miden en la segunda red, que es la que dice por dónde se puede seguir.', ajustes: { vista: 'residual' }, mostrar: [CALCULAR], muestra: ['niveles.otra'] }
			],
			costes: [
				{ operacion: 'Medir los niveles', medio: 'V + A', peor: 'V + A', porque: 'Es un recorrido en anchura, uno por fase.' },
				{ operacion: 'Los caminos de una fase', peor: 'V·A', porque: 'Cada camino llena alguna arista, que ya no vuelve a usarse en esa fase.' },
				{ operacion: 'Cuántas fases', peor: 'V', porque: 'El sumidero queda más lejos en cada una, y no puede estar a más aristas que vértices hay.' }
			],
			retos: [
				{
					titulo: 'Todo en una fase', texto: 'Tres personas y tres tareas. Añade una sola arista para que las tres queden colocadas en la primera fase.', parametros: { ejemplo: 'parejas' }, limite: 2,
					pista: 'C solo sabe hacer D, y B se le adelanta. ¿Qué tarea quedaba libre?', solucion: [unir('C', 'G', 1), CALCULAR],
					logrado: ({ modelo, claves }) => claves.filter(c => c === 'fase.fin').length === 1 && claves.includes('corte') && modelo.aristas.length === 12 && modelo.total() >= 3
				}
			]
		}
	}
});
