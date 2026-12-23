import { definir, numero } from '../../../nucleo/definir.js';
import { vertice, parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { GRAFOS, PROYECTOS } from './grafos.js';
import { CaminoCorto, CaminoLargo } from './modelo.js';
import { RutaCritica, MAX_DIAS } from './modelo-critica.js';
import { dibujar, dibujarSinTabla } from './dibujo.js';
import { dibujarProyecto, dibujarSoloPlan, dibujarTareas } from './dibujo-critica.js';
import textos from './textos.js';
import guia from './guia.js';

const recorrer = origen => ['recorrer', { origen }];
const leer = destino => ['leerCamino', { destino }];
const pesar = (de, a, peso) => ['conectar', { de, a, peso }];
const calcular = ['calcular', {}];
const retrasar = (tarea, dias) => ['retrasar', { tarea, dias }];
const durar = (tarea, dias) => ['cambiarDuracion', { tarea, dias }];
const quitarTodos = [...'ABCDEFGH'].map(v => ['quitarVertice', { vertice: v }]);
const cumplen = mal => mal.length === 0 || mal;

// ---- Los caminos ------------------------------------------------------------

const haciaLaDerecha = {
	texto: 'Nadie se coloca en la fila antes que quien tiene una flecha hacia él.',
	revisar: m => cumplen(m.aristas.filter(e => m.orden.includes(e.a) && !(m.orden.includes(e.de) && m.orden.indexOf(e.de) < m.orden.indexOf(e.a))))
};
const cuentaExacta = {
	texto: 'Cada distancia es la del vértice del que viene más el peso de la flecha que los une.',
	revisar: m => cumplen(Object.entries(m.previo).filter(([v, previo]) => m.distancia[v].v !== m.distancia[previo].v + m.aristaEntre(previo, v).peso).map(([v]) => v))
};
const definitivas = {
	texto: 'La distancia de quien ya ha tenido su turno no se puede mejorar.',
	revisar: m => {
		const cerrados = m.orden.filter(v => m.mirados.includes(v) || v === m.actual);
		return cumplen(m.aristas.filter(e => cerrados.includes(e.a) && e.de in m.distancia && m.mejora(m.distancia[e.de].v + e.peso, m.distancia[e.a]?.v ?? m.sinCamino)));
	}
};

const caminos = {
	dibujar,
	// Puestos en fila, cada uno tiene su sitio y no se mueven.
	arrastrar: (m, id) => !m.enFila && arrastrar(m, id),
	vistas: { tabla: { titulo: 'Grafo y tabla', dibujar }, grafo: { titulo: 'Solo el grafo', dibujar: dibujarSinTabla } },
	parametros: parametrosGrafo({ ejemplos: GRAFOS }),
	operaciones: {
		recorrer: { titulo: 'Calcular', principal: true, campos: [vertice('origen', 'Desde')], ayuda: 'Pone los vértices en orden y calcula la distancia a todos. También puedes tocar un vértice.' },
		leerCamino: { titulo: 'Leer camino', campos: [vertice('destino', 'Hasta')], ayuda: 'Con la tabla ya calculada, saca el camino hasta un vértice.' },
		...operacionesEditar({ conPeso: true, minimo: -99 })
	},
	reglas: [haciaLaDerecha, cuentaExacta, definitivas],
	costes: [
		{ operacion: 'Poner en orden', medio: 'V + A', peor: 'V + A', porque: 'V es el número de vértices y A, el de flechas: cada vértice se coloca una vez y cada flecha se descuenta una vez.' },
		{ operacion: 'Distancias a todos', medio: 'V + A', peor: 'V + A', porque: 'Cada vértice tiene un turno y cada flecha se mira como mucho una vez.' },
		{ operacion: 'Leer un camino', mejor: '1', medio: 'n', peor: 'n', porque: 'Con n vértices, un paso atrás por cada flecha del camino.' }
	],
	memoria: 'una fila de la tabla por vértice, y el orden.',
	casosLimite: [
		...casosLimiteGrafo.map(acciones => acciones.map(([nombre, args]) => [nombre, nombre === 'conectar' ? { peso: 3, ...args } : args])),
		[leer('A'), recorrer('Z'), recorrer('F'), leer('F'), leer('A'), leer('Z'), recorrer('A'), pesar('F', 'D', 1), recorrer('A'), leer('B')],
		[pesar('B', 'F', -2), pesar('B', 'F', -2), recorrer('D')],
		[...quitarTodos.slice(0, 5), recorrer('F'), leer('F'), ...quitarTodos.slice(5, 6), recorrer('F')]
	]
};

// ---- La ruta crítica --------------------------------------------------------

const seEsperan = {
	texto: 'Ninguna tarea empieza antes de que acaben las que necesita.',
	revisar: m => cumplen(m.aristas.filter(e => e.a in m.empieza && !(m.fin(e.de) <= m.empieza[e.a])).map(e => `barra.${e.a}`))
};
const prontoAntesQueTarde = {
	texto: 'El comienzo más tarde nunca cae antes que el más pronto.',
	revisar: m => cumplen(Object.keys(m.tarde).filter(id => m.tarde[id] < m.pronto[id]))
};
const deExtremoAExtremo = {
	texto: 'Con el plan hecho, una cadena de tareas sin holgura va del día 0 al último, sin huecos.',
	revisar: m => !m.completo || m.rutasCriticas().some(ruta => ruta.reduce((dias, id) => dias + m.dura(id), 0) === m.total)
};

const dias = (titulo, max, extra) => numero('dias', titulo, { min: 1, max, proponer: (m, azar) => azar.entre(1, Math.min(max, 8)), ...extra });

export default definir({
	id: 'caminos-dag',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado', 'descartado', 'solucion', 'borrar', 'error'],
	variantes: {
		corto: {
			...caminos,
			titulo: 'Camino más corto',
			resumen: 'Primero se ponen los vértices en orden y luego se recorren una sola vez. Admite pesos negativos.',
			modelo: CaminoCorto,
			leyenda: { activo: 'A quién le toca', visitado: 'Ya mirado', descartado: 'No cuenta', solucion: 'Camino más corto', error: 'Ciclo' },
			escenarios: [
				{ titulo: 'Desde D, el primero de la fila', texto: 'Seis vértices, dos pesos negativos y una sola pasada.', mostrar: [recorrer('D')], muestra: ['orden.empieza', 'orden.fila', 'turno', 'primera', 'mejora', 'peor', 'fin'] },
				{ titulo: 'Empezar a media fila', texto: 'D va antes que A, así que desde A no se puede llegar a D.', preparar: [recorrer('D')], mostrar: [recorrer('A')], muestra: ['orden.yaEsta', 'antes', 'mejora', 'fin'] },
				{ titulo: 'El que engaña a Dijkstra', texto: 'Dijkstra da B por definitivo con 2. Siguiendo el orden, C va antes que B y se ve que cuesta 1.', parametros: { ejemplo: 'engano' }, mostrar: [recorrer('A')], muestra: ['mejora', 'fin'] },
				{ titulo: 'Un vértice al que no se llega', texto: 'B va después que A en la fila, pero desde A no hay camino hasta B.', parametros: { ejemplo: 'dosSalidas' }, mostrar: [recorrer('A')], muestra: ['salta', 'faltan', 'fin'] },
				{ titulo: 'Con un ciclo no hay orden', texto: 'B, C y D van cada uno antes que el siguiente, en círculo.', parametros: { ejemplo: 'circulo' }, mostrar: [recorrer('A')], muestra: ['orden.ciclo'] },
				{ titulo: 'Leer un camino en la tabla', texto: 'La tabla solo guarda de quién viene cada uno, y con eso basta.', preparar: [recorrer('D')], mostrar: [leer('F')], muestra: ['camino.empieza', 'camino.atras', 'camino.fin'] }
			],
			retos: [{
				titulo: 'Un solo peso', texto: 'En el grafo de seis vértices, cambia a 1 el peso de una sola flecha para que F quede a distancia 1 desde D. Calcula después desde D.', limite: 2,
				pista: 'Mira por dónde pasa ahora el mejor camino hasta F.', solucion: [pesar('C', 'B', 1), recorrer('D')],
				logrado: ({ modelo }) => {
					const cambiadas = GRAFOS.ruta.aristas.filter(([de, a, peso]) => modelo.aristaEntre(de, a)?.peso !== peso);
					return modelo.origen === 'D' && modelo.distancia.F?.v === 1 && modelo.aristas.length === 10 && cambiadas.length === 1 && modelo.aristaEntre(cambiadas[0][0], cambiadas[0][1])?.peso === 1;
				}
			}]
		},
		largo: {
			...caminos,
			titulo: 'Camino más largo',
			resumen: 'La misma pasada, quedándose con lo que suma más. Solo es así de fácil porque no hay ciclos.',
			modelo: CaminoLargo,
			leyenda: { activo: 'A quién le toca', visitado: 'Ya mirado', descartado: 'No cuenta', solucion: 'Camino más largo', error: 'Ciclo' },
			escenarios: [
				{ titulo: 'Desde D, lo más largo', texto: 'El mismo grafo que en el camino más corto. Lo único que cambia es quién gana en cada comparación.', mostrar: [recorrer('D')], muestra: ['orden.fila', 'primera', 'mejora.largo', 'peor.largo', 'fin.largo'] },
				{ titulo: 'Leer el camino más largo', texto: 'Pasa por casi todos los vértices antes de llegar a F.', preparar: [recorrer('D')], mostrar: [leer('F')], muestra: ['camino.atras', 'camino.fin.largo'] },
				{ titulo: 'Un vértice al que no se llega', texto: 'Aquí «no hay camino» se apunta como menos infinito: así cualquier camino es más largo.', parametros: { ejemplo: 'dosSalidas' }, mostrar: [recorrer('A')], muestra: ['salta', 'faltan'] },
				{ titulo: 'Con un ciclo no tiene sentido', texto: 'Dando vueltas al ciclo, el camino crecería sin fin.', parametros: { ejemplo: 'circulo' }, mostrar: [recorrer('A')], muestra: ['orden.ciclo'] }
			],
			retos: [{
				titulo: 'Un camino de diez', texto: 'En el grafo de seis vértices, elige un origen para que el camino más largo hasta F mida 10.', limite: 1,
				pista: 'Desde el primero de la fila sale más de 10.', solucion: [recorrer('A')],
				logrado: ({ modelo }) => modelo.aristas.length === 10 && modelo.distancia.F?.v === 10
			}]
		},
		critica: {
			titulo: 'Ruta crítica',
			resumen: 'Las tareas de un proyecto, cuáles se esperan entre sí y cuáles marcan la fecha final.',
			modelo: RutaCritica,
			dibujar: dibujarProyecto,
			arrastrar,
			vistas: {
				juntos: { titulo: 'Tareas y calendario', dibujar: dibujarProyecto },
				plan: { titulo: 'Solo el calendario', dibujar: dibujarSoloPlan },
				tareas: { titulo: 'Solo las tareas', dibujar: dibujarTareas }
			},
			vistaMovil: 'plan',
			leyenda: { activo: 'La tarea que toca', comparando: 'Lo que hay que esperar', nuevo: 'Recién calculado', encontrado: 'La última en acabar', solucion: 'Tarea crítica', error: 'Fuera de plazo o en círculo', borrar: 'A punto de quitarse' },
			parametros: parametrosGrafo({ ejemplos: PROYECTOS }),
			operaciones: {
				calcular: { titulo: 'Calcular', principal: true, ayuda: 'Hace el plan entero: hacia delante, hacia atrás y las tareas críticas.' },
				retrasar: { titulo: 'Retrasar', campos: [vertice('tarea', 'Tarea'), dias('Días de retraso', 10)], ayuda: 'Con el plan hecho, prueba qué pasa si una tarea empieza más tarde.' },
				cambiarDuracion: { titulo: 'Duración', campos: [vertice('tarea', 'Tarea'), dias('Días', MAX_DIAS)], ayuda: 'Cambia lo que dura una tarea.', frecuencia: 2 },
				...operacionesEditar(),
				conectar: { titulo: 'Esperar', campos: [vertice('a', 'Esta tarea'), vertice('de', 'Espera a')], ayuda: 'La primera no podrá empezar hasta que acabe la segunda.', frecuencia: 2 },
				desconectar: { titulo: 'No esperar', campos: [vertice('a', 'Esta tarea'), vertice('de', 'Ya no espera a')], frecuencia: 2 },
				agregarVertice: { titulo: 'Añadir tarea', frecuencia: 1 },
				quitarVertice: { titulo: 'Quitar tarea', campos: [vertice('vertice', 'Tarea')], frecuencia: 1 }
			},
			reglas: [seEsperan, prontoAntesQueTarde, deExtremoAExtremo],
			costes: [
				{ operacion: 'Hacer el plan', medio: 'V + A', peor: 'V + A', porque: 'V es el número de tareas y A, el de flechas: una pasada hacia delante y otra hacia atrás.' },
				{ operacion: 'Propagar un retraso', mejor: '1', medio: 'V + A', peor: 'V + A', porque: 'Solo se mueven las tareas que se quedan sin hueco.' }
			],
			memoria: 'dos días por tarea, además del grafo.',
			escenarios: [
				{ titulo: 'Un proyecto de ocho tareas', texto: 'Qué día empieza cada una, cuánto margen tiene y cuáles deciden la fecha final.', mostrar: [calcular], muestra: ['orden.tareas', 'pronto.varias', 'total', 'tarde.varias', 'holgura', 'critica.una'] },
				{ titulo: 'Un retraso que nadie nota', texto: 'D tiene un día de holgura. Se retrasa uno, empuja a otras dos y aun así el proyecto acaba a tiempo.', preparar: [calcular], mostrar: [retrasar('D', 1)], muestra: ['retraso.empieza', 'retraso.empuja', 'retraso.cabe'] },
				{ titulo: 'Un retraso que lo mueve todo', texto: 'C es crítica: cada día que se retrasa lo pierde el proyecto.', preparar: [calcular], mostrar: [retrasar('C', 2)], muestra: ['retraso.empuja', 'retraso.alarga'] },
				{ titulo: 'Agotar la holgura', texto: 'F tenía un día de margen. Si dura uno más, aparece una segunda ruta crítica.', preparar: [calcular], mostrar: [durar('F', 7), calcular], muestra: ['duracion.cambia', 'critica.varias'] },
				{ titulo: 'Dos rutas igual de largas', texto: 'B y C duran lo mismo: acortar solo una no sirve de nada.', parametros: { ejemplo: 'empate' }, mostrar: [calcular], muestra: ['critica.varias'] },
				{ titulo: 'Un proyecto imposible', texto: 'B espera a D, D espera a C y C espera a B.', parametros: { ejemplo: 'circulo' }, mostrar: [calcular], muestra: ['orden.imposible'] }
			],
			retos: [{
				titulo: 'Dos días antes', texto: 'El proyecto de ocho tareas dura 15 días. Cambia la duración de una sola tarea, que no sea G, para que dure 13. Después calcula.', limite: 2,
				pista: 'Acortar una ruta no basta si hay otra casi igual de larga. ¿Qué tarea está en las dos?', solucion: [durar('A', 1), calcular],
				logrado: ({ modelo, operaciones }) => modelo.completo && modelo.total === 13 && modelo.dura('G') === 3 && operaciones.includes('cambiarDuracion') && modelo.vertices.length === 8 && modelo.aristas.length === 8
			}],
			casosLimite: [
				...casosLimiteGrafo,
				[retrasar('A', 2), retrasar('Z', 1), durar('Z', 1), durar('A', 3), durar('A', 20), calcular, retrasar('G', 1), retrasar('H', 1)],
				[...quitarTodos.slice(0, 7), calcular, retrasar('H', 10), ...quitarTodos.slice(7), calcular, ['agregarVertice', {}], calcular]
			]
		}
	}
});
