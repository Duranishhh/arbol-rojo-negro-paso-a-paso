import { definir, elemento, opcion } from '../../../nucleo/definir.js';
import { vertice, operacionesEditar, arrastrar } from '../../_comun/grafo.js';
import { CASOS } from './casos.js';
import { aristasDe } from './modelo.js';
import { UnoAUno } from './modelo-uno.js';
import { PorFases } from './modelo-fases.js';
import { dibujar, dibujarConCapas } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const EMPAREJAR = ['emparejar', {}];
const VORAZ = ['sinRecolocar', {}];
const FASE = ['unaFase', {}];
const colocar = persona => ['colocar', { persona }];
const unir = (de, a) => ['conectar', { de, a }];
const separar = (de, a) => ['desconectar', { de, a }];
const otra = lado => ['agregarVertice', { lado }];
const quitar = vertices => [...vertices].map(v => ['quitarVertice', { vertice: v }]);

// ---- Reglas ---------------------------------------------------------------------

const nadieRepite = {
	texto: 'Nadie está en dos parejas, y toda pareja une a una persona con una tarea que sabe hacer.',
	revisar: m => {
		const mal = Object.entries(m.pareja).filter(([v, w]) => m.pareja[w] !== v || !m.aristaEntre(v, w));
		return mal.length === 0 || mal.map(([v]) => v);
	}
};
const vaAlternando = {
	texto: 'En el camino, las aristas van alternando: una suelta, una que es pareja, una suelta.',
	revisar: m => {
		const aristas = aristasDe(m.camino).map(id => m.aristas.find(e => e.id === id));
		// Después de darle la vuelta, justo al revés.
		return aristas.every((e, i) => m.esPareja(e) === ((i % 2 === 1) !== m.volteado)) || aristas;
	}
};

// ---- Lo común -------------------------------------------------------------------

const { agregarVertice: _agregar, ...editar } = operacionesEditar();
const operacionesComunes = {
	...editar,
	agregarVertice: { titulo: 'Añadir', campos: [opcion('lado', 'Qué', [['persona', 'Una persona'], ['tarea', 'Una tarea']])], frecuencia: 2 }
};
const emparejar = { titulo: 'Emparejar', principal: true, ayuda: 'Empieza de cero y sigue hasta que no se pueda formar ninguna pareja más.' };

const casosLimite = [
	[unir('A', 'A'), unir('A', 'B'), unir('2', '1'), unir('1', 'E'), unir('A', '1'), separar('A', '1'), separar('1', 'A'), EMPAREJAR, ...quitar('Z')],
	[...Array.from({ length: 4 }, () => otra('persona')), ...Array.from({ length: 4 }, () => otra('tarea')), EMPAREJAR],
	{ parametros: { ejemplo: 'atasco' }, acciones: [...quitar('12'), EMPAREJAR, ...quitar('3'), EMPAREJAR, ...quitar('ABC'), EMPAREJAR, otra('tarea'), EMPAREJAR, otra('persona'), unir('1', 'A'), EMPAREJAR] },
	{ parametros: { ejemplo: 'sobra' }, acciones: [EMPAREJAR] }
];

const comun = {
	arrastrar,
	parametros: { ejemplo: { titulo: 'Caso', opciones: Object.entries(CASOS).map(([id, c]) => [id, c.titulo]), inicial: 'equipo' } },
	reglas: [nadieRepite, vaAlternando]
};

export default definir({
	id: 'emparejamiento',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'descartado', 'solucion', 'borrar'],
	leyenda: { activo: 'Lo que se mira ahora', comparando: 'Aquí no cabe nadie más', encontrado: 'Lo que buscábamos', descartado: 'Ya mirado: no sirve', solucion: 'Pareja' },
	comun,
	variantes: {
		uno: {
			titulo: 'De uno en uno',
			resumen: 'Se busca sitio a cada persona por turno y, si hace falta, se cambia de tarea a las demás.',
			modelo: UnoAUno,
			dibujar,
			operaciones: {
				emparejar,
				sinRecolocar: { titulo: 'Sin recolocar', ayuda: 'Cada persona coge la primera tarea libre y nadie se mueve después. Sirve para comparar.' },
				colocar: { titulo: 'Buscar sitio', campos: [elemento('persona', 'A quién', m => m.personas().map(p => [p, p]))], ayuda: 'Solo para una persona, a partir de las parejas que ya haya.' },
				...operacionesComunes
			},
			contadores: { caminos: 'Cambios en cadena', busquedas: 'Búsquedas' },
			escenarios: [
				{ titulo: 'Hacer sitio a los demás', texto: 'Las tres primeras personas encuentran una tarea libre. Para D y E hay que mover a alguien.', mostrar: [EMPAREJAR], muestra: ['coge', 'ocupada', 'noSabeMas', 'directa', 'libre', 'voltear', 'fin.todos'] },
				{ titulo: 'Quedarse corto sin saberlo', texto: 'Sin recolocar salen dos parejas y C se queda fuera. Con un cambio en cadena caben las tres.', parametros: { ejemplo: 'atasco' }, mostrar: [VORAZ, colocar('C')], muestra: ['voraz.nada', 'voraz.corto', 'ocupada', 'libre', 'voltear'] },
				{ titulo: 'No hay tareas para todos', texto: 'A, B y C saben hacer lo mismo, y son solo dos tareas. Buscar más no lo arregla.', parametros: { ejemplo: 'sobra' }, mostrar: [EMPAREJAR], muestra: ['noPuede', 'falla', 'fin', 'cobertura'] },
				{ titulo: 'Un cambio que mueve a todos', texto: 'D solo sabe hacer la 1. Para dársela, las otras tres personas tienen que cambiar de tarea.', parametros: { ejemplo: 'cadena' }, mostrar: [EMPAREJAR], muestra: ['ocupada', 'libre', 'voltear', 'fin.todos'] }
			],
			costes: [
				{ operacion: 'Buscar sitio a una persona', mejor: '1', medio: 'V + A', peor: 'V + A', porque: 'En una búsqueda, cada tarea y cada arista se miran como mucho una vez.' },
				{ operacion: 'Emparejar a todas', medio: 'V·A', peor: 'V·A', porque: 'Una búsqueda por persona. En la práctica muchas acaban enseguida.' }
			],
			retos: [
				{
					titulo: 'Que quepan todos', texto: 'A, B y C se pelean por dos tareas y siempre sobra alguien. Añade una sola arista para que las cuatro personas tengan tarea.', parametros: { ejemplo: 'sobra' }, limite: 2,
					pista: 'Enseña a uno de los tres a hacer algo que no sea la 1 ni la 2.', solucion: [unir('A', '3'), EMPAREJAR],
					logrado: ({ modelo, claves }) => claves.includes('fin.todos') && modelo.personas().length === 4 && modelo.aristas.length === 10
				}
			],
			casosLimite: [...casosLimite, [colocar('Z'), colocar('E'), colocar('E'), EMPAREJAR, colocar('A')], [...quitar('1'), VORAZ, colocar('A')], { parametros: { ejemplo: 'todos' }, acciones: [VORAZ] }]
		},
		fases: {
			titulo: 'Por fases',
			resumen: 'Hopcroft y Karp: todas las personas libres buscan a la vez y se aprovechan varios caminos en cada pasada.',
			modelo: PorFases,
			dibujar: dibujarConCapas,
			parametros: { ejemplo: { ...comun.parametros.ejemplo, inicial: 'grande' } },
			operaciones: { emparejar, unaFase: { titulo: 'Una fase', ayuda: 'Una sola búsqueda por capas, a partir de las parejas que ya haya.' }, ...operacionesComunes },
			contadores: { caminos: 'Caminos usados', busquedas: 'Fases' },
			escenarios: [
				{ titulo: 'Seis personas en tres fases', texto: 'De uno en uno harían falta seis búsquedas. Aquí la segunda fase resuelve dos caminos a la vez.', mostrar: [EMPAREJAR], muestra: ['fase.directa', 'capas.inicio', 'capas.siguen', 'capas.llega', 'fase.camino', 'fase.otroCamino', 'fase.fin', 'fin.todos'] },
				{ titulo: 'Un camino muy largo', texto: 'Queda una sola persona libre y hay que abrir muchas capas hasta dar con una tarea libre.', parametros: { ejemplo: 'cadena' }, mostrar: [EMPAREJAR], muestra: ['capas.siguen', 'capas.llega', 'voltear'] },
				{ titulo: 'No hay tareas para todos', texto: 'Desde la persona que sobra, las capas se acaban sin encontrar ninguna tarea libre.', parametros: { ejemplo: 'sobra' }, mostrar: [EMPAREJAR], muestra: ['capas.nada', 'fin', 'cobertura'] }
			],
			costes: [
				{ operacion: 'Una fase', medio: 'V + A', peor: 'V + A', porque: 'Una búsqueda por capas y otra para sacar los caminos, sin repetir a nadie.' },
				{ operacion: 'Cuántas fases', peor: '√n', porque: 'Siendo n el número de vértices. Cuando los caminos ya son largos, solo pueden quedar unos pocos que no se pisen. El trabajo total es el de una fase multiplicado por este número.' }
			],
			retos: [
				{
					titulo: 'Todo a la primera', texto: 'En el equipo de seis, F necesita que se muevan otros. Añade una sola arista para que haya seis parejas en dos fases.', limite: 2,
					pista: 'Busca una tarea que quede libre después de la primera fase, y que nadie gaste en la segunda.', solucion: [unir('F', '6'), EMPAREJAR],
					logrado: ({ modelo, claves }) => claves.includes('fin.todos') && modelo.personas().length === 6 && modelo.aristas.length === 14 && modelo.fase <= 2
				}
			],
			casosLimite: [...casosLimite, [FASE, FASE, FASE, FASE, FASE], { parametros: { ejemplo: 'todos' }, acciones: [EMPAREJAR] }]
		}
	}
});
