import { definir } from '../../../nucleo/definir.js';
import { vertice, parametrosGrafo, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { Kahn } from './modelo-kahn.js';
import { EnProfundidad } from './modelo-profundidad.js';
import { dibujarKahn, dibujarProfundidad } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const ordenar = ['ordenar', {}];
const desde = origen => ['ordenar', { origen }];
const flecha = (de, a) => ['conectar', { de, a }];
const cortar = (de, a) => ['desconectar', { de, a }];
const quitar = vertices => [...vertices].map(v => ['quitarVertice', { vertice: v }]);
const cumplen = mal => mal.length === 0 || mal;

const CAMPOS_FLECHA = [vertice('de', 'Va antes'), vertice('a', 'Va después')];
const editar = {
	conectar: { titulo: 'Añadir flecha', campos: CAMPOS_FLECHA, frecuencia: 2 },
	desconectar: { titulo: 'Quitar flecha', campos: CAMPOS_FLECHA, frecuencia: 2 },
	agregarVertice: { titulo: 'Añadir tarea', frecuencia: 1 },
	quitarVertice: { titulo: 'Quitar tarea', campos: [vertice('vertice', 'Tarea')], frecuencia: 1 }
};

// ---- Reglas ---------------------------------------------------------------------

const numerosAlDia = {
	texto: 'El número de una tarea dice cuántas de las que van antes siguen sin puesto.',
	revisar: m => !m.enMarcha || cumplen(m.pendientes().filter(v => m.faltan[v.id] !== m.esperaA(v.id).filter(x => !m.tienePuesto(x.id)).length))
};
const nadieSeAdelanta = {
	texto: 'Ninguna tarea tiene puesto antes que otra a la que esperaba.',
	revisar: m => cumplen(m.aristas.filter(e => m.tienePuesto(e.a) && !(m.tienePuesto(e.de) && m.puestos.indexOf(e.de) < m.puestos.indexOf(e.a))))
};
const lasDeDetrasPrimero = {
	texto: 'Si una tarea tiene puesto, las que van detrás de ella también, y con un número mayor.',
	revisar: m => cumplen(m.aristas.filter(e => m.tienePuesto(e.de) && !(m.puestos.indexOf(e.a) > m.puestos.indexOf(e.de))))
};
const aMediasEnCadena = {
	texto: 'De cada tarea a medias sale una flecha a la que entró en la lista justo después.',
	revisar: m => cumplen(m.aMedias.filter((v, i) => i > 0 && !m.aristaEntre(m.aMedias[i - 1], v)))
};

const comun = {
	arrastrar: (m, id) => !m.enFila && arrastrar(m, id),
	contadores: { aristas: 'Flechas miradas' }
};
const deGrafo = casosLimiteGrafo.map(acciones => ({ parametros: { ejemplo: 'seis' }, acciones }));

export default definir({
	id: 'orden-topologico',
	textos,
	guia,
	comun,
	variantes: {
		kahn: {
			titulo: 'Contando esperas (Kahn)',
			resumen: 'Se hace una tarea que no espera a nadie, se descuenta a las que la esperaban, y vuelta a empezar.',
			modelo: Kahn,
			dibujar: dibujarKahn,
			estados: ['activo', 'comparando', 'nuevo', 'frontera', 'visitado', 'descartado', 'borrar', 'error'],
			leyenda: { activo: 'La actual', comparando: 'La que se mira', nuevo: 'Recién añadida', frontera: 'Disponible', visitado: 'Con puesto', descartado: 'Flecha ya descontada', error: 'Ciclo' },
			parametros: {
				...parametrosGrafo({ ejemplos: GRAFOS }),
				turno: { titulo: 'Si hay varias', opciones: [['cola', 'La primera en llegar'], ['pila', 'La última en llegar'], ['letra', 'Orden alfabético']], inicial: 'cola' }
			},
			operaciones: { ordenar: { titulo: 'Ordenar', principal: true, ayuda: 'Da un puesto a cada tarea, del primero al último.' }, ...editar },
			memoria: 'un número por tarea y la lista de disponibles.',
			reglas: [numerosAlDia, nadieSeAdelanta],
			escenarios: [
				{ titulo: 'Un plato de pasta', texto: 'Ocho tareas y ocho flechas. ¿En qué orden se puede cocinar sin que falte nada?', mostrar: [ordenar], muestra: ['cuenta', 'disponibles', 'coloca', 'baja.cero', 'baja.sigue', 'fila', 'fin.varios'] },
				{ titulo: 'Otro orden, igual de bueno', texto: 'La misma receta, tomando siempre la última que ha quedado disponible. Cambia la fila, pero sigue sin faltar nada.', parametros: { turno: 'pila' }, mostrar: [ordenar], muestra: ['coloca', 'fila', 'fin.varios'] },
				{ titulo: 'Un solo orden posible', texto: 'Nunca hay más de una disponible: no hay nada que elegir.', parametros: { ejemplo: 'cinco' }, mostrar: [ordenar], muestra: ['disponibles.una', 'coloca.sola', 'fin.unico'] },
				{ titulo: 'Tareas que se esperan en círculo', texto: 'Solo A consigue puesto. Las demás se quedan esperando para siempre.', parametros: { ejemplo: 'circulo' }, mostrar: [ordenar], muestra: ['atasco', 'ciclo'] }
			],
			retos: [
				{
					titulo: 'Deshacer el círculo', texto: 'Quita una sola flecha para que las cinco tareas se puedan ordenar, y ordénalas.', parametros: { ejemplo: 'circulo' }, limite: 2,
					pista: 'Ordena antes, si quieres, y mira qué flechas quedan marcadas en rojo.', solucion: [cortar('D', 'B'), ordenar],
					logrado: ({ modelo }) => modelo.vertices.length === 5 && modelo.aristas.length === 4 && modelo.enFila
				},
				{
					titulo: 'Sin dudas', texto: 'Este grafo admite dos órdenes. Añade una sola flecha para que solo quede uno, y ordénalo.', parametros: { ejemplo: 'seis' }, limite: 2,
					pista: 'Busca el momento en que hay dos disponibles a la vez.', solucion: [flecha('B', 'D'), ordenar],
					logrado: ({ modelo, claves }) => modelo.vertices.length === 6 && modelo.aristas.length === 7 && claves.includes('fin.unico')
				}
			],
			casosLimite: [
				...deGrafo,
				// Todas en el ciclo; después, un par que se espera entre sí; después, nadie.
				{ parametros: { ejemplo: 'circulo' }, acciones: [...quitar('AE'), ordenar, ...quitar('C'), flecha('B', 'D'), ordenar, ...quitar('D'), ordenar, ...quitar('B'), ordenar] },
				{ parametros: { ejemplo: 'pasta', turno: 'letra' }, acciones: [ordenar, ...Array.from({ length: 5 }, () => ['agregarVertice', {}]), ordenar] }
			]
		},
		profundidad: {
			titulo: 'En profundidad',
			resumen: 'Se va hasta el final de cada cadena y se dan los puestos a la vuelta, del último al primero.',
			modelo: EnProfundidad,
			dibujar: dibujarProfundidad,
			estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'frontera', 'visitado', 'borrar', 'error'],
			leyenda: { activo: 'La actual y el camino hasta ella', comparando: 'La que se mira', encontrado: 'Recibe su puesto', frontera: 'A medias', visitado: 'Con puesto', error: 'Ciclo' },
			parametros: parametrosGrafo({ ejemplos: GRAFOS }),
			operaciones: { ordenar: { titulo: 'Ordenar', principal: true, campos: [vertice('origen', 'Empezar por')], ayuda: 'Da un puesto a cada tarea, del último al primero. Se puede empezar por cualquiera.' }, ...editar },
			memoria: 'una marca por tarea y la lista de las que están a medias.',
			reglas: [lasDeDetrasPrimero, aMediasEnCadena],
			escenarios: [
				{ titulo: 'La misma receta, de atrás adelante', texto: 'La primera que recibe puesto es Servir, y se lleva el último. No sale el mismo orden que en el primer ejemplo de Kahn, y también vale.', mostrar: [desde('Comprar')], muestra: ['plan', 'empieza', 'baja', 'yaTiene', 'puesto.nadie', 'puesto.listo', 'otra', 'fila', 'fin.varios'] },
				{ titulo: 'Empezar por la mitad', texto: 'Se puede empezar por Colar aunque haya cosas que hacer antes: las que faltan van ocupando los puestos de delante.', mostrar: [desde('Colar')], muestra: ['empieza', 'otra', 'fila'] },
				{ titulo: 'Un solo orden posible', texto: 'Las cinco tareas quedan a medias antes de que se dé el primer puesto.', parametros: { ejemplo: 'cinco' }, mostrar: [desde('D')], muestra: ['baja', 'yaTiene', 'fin.unico'] },
				{ titulo: 'Toparse con una a medias', texto: 'Al seguir las flechas se vuelve a una tarea que todavía espera: hay un ciclo.', parametros: { ejemplo: 'circulo' }, mostrar: [desde('A')], muestra: ['topa', 'ciclo'] }
			],
			retos: [
				{
					titulo: 'Primero, la compra', texto: 'Elige por dónde empezar para que Comprar se lleve el puesto 1.', limite: 1,
					pista: 'El puesto 1 es el último que se da. ¿Qué tarea tiene que quedar para el final?', solucion: [desde('Hervir')],
					logrado: ({ modelo }) => modelo.enFila && modelo.puestos[0] === 'Comprar' && modelo.vertices.length === 8
				},
				{
					titulo: 'Una receta imposible', texto: 'Añade una sola flecha para que ya no haya ninguna forma de ordenar las ocho tareas, y compruébalo.', limite: 2,
					pista: 'Hace falta que las flechas den la vuelta y vuelvan al mismo sitio.', solucion: [flecha('Servir', 'Picar'), desde('Comprar')],
					logrado: ({ modelo, claves }) => modelo.vertices.length === 8 && modelo.aristas.length === 9 && claves.includes('ciclo')
				}
			],
			casosLimite: [
				...deGrafo,
				{ parametros: { ejemplo: 'circulo' }, acciones: [desde('Z'), ...quitar('ACE'), flecha('B', 'D'), desde('B'), ...quitar('D'), desde('B'), ...quitar('B'), desde('B')] },
				{ parametros: { ejemplo: 'pasta' }, acciones: [...Array.from({ length: 5 }, () => ['agregarVertice', {}]), desde('C')] }
			]
		}
	}
});
