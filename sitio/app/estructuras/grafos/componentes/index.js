import { definir } from '../../../nucleo/definir.js';
import { vertice, parametrosGrafo, operacionesEditar, arrastrar, casosLimiteGrafo } from '../../_comun/grafo.js';
import { GRAFOS } from './grafos.js';
import { PorRecorrido } from './modelo.js';
import { PorUniones } from './modelo-uniones.js';
import { dibujarNumeros, dibujarUniones } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const BUSCAR = ['buscar', {}];
const unir = (de, a) => ['conectar', { de, a }];
const cortar = (de, a) => ['desconectar', { de, a }];
const quitar = vertice => ['quitarVertice', { vertice }];
const juntos = (de, a) => ['juntos', { de, a }];
const cumplen = mal => mal.length === 0 || mal;

// ---- Reglas ---------------------------------------------------------------------

const vecinosIguales = {
	texto: 'Una arista nunca une a dos vértices con números distintos.',
	revisar: m => cumplen(m.aristas.filter(e => e.de in m.numero && e.a in m.numero && m.numero[e.de] !== m.numero[e.a]))
};
const nadieOlvidado = {
	texto: 'A un vértice que ya ha mirado a sus vecinos no le queda ninguno sin número.',
	revisar: m => cumplen(m.vertices.filter(v => m.tieneNumero(v) && !m.espera.includes(v.id) && m.vecinos(v.id).some(n => !m.tieneNumero(n.vertice))))
};
const extremosJuntos = {
	texto: 'Los dos extremos de una arista ya mirada están en el mismo árbol.',
	revisar: m => cumplen(m.aristas.filter(e => (m.unen.includes(e.id) || m.sobran.includes(e.id)) && m.raizDe(e.de) !== m.raizDe(e.a)))
};
const laResta = {
	texto: 'Hay tantas componentes como vértices menos uniones.',
	revisar: m => m.cuantas() === Object.keys(m.padre).length - m.unen.length || m.unen
};

// ---- Variantes ------------------------------------------------------------------

const RECORRER = { operacion: 'Buscar todas las componentes', medio: 'V + A', peor: 'V + A', porque: 'V es el número de vértices y A, el de aristas. Se pasa una vez por cada vértice y se mira cada arista.' };

const comun = {
	arrastrar,
	parametros: parametrosGrafo({ ejemplos: GRAFOS }),
	operaciones: {
		buscar: { titulo: 'Buscar componentes', principal: true, ayuda: 'Cuenta en cuántas piezas está partido el grafo.' },
		juntos: { titulo: '¿Hay camino?', campos: [vertice('de', 'Desde'), vertice('a', 'Hasta')], ayuda: 'Con las componentes ya buscadas, contesta sin recorrer el grafo.' },
		...operacionesEditar()
	},
	casosLimite: [
		...casosLimiteGrafo,
		[juntos('A', 'B'), juntos('A', 'A'), juntos('A', 'Z'), BUSCAR, juntos('A', 'J'), juntos('A', 'G'), quitar('J'), ['agregarVertice', {}], quitar('B'), BUSCAR],
		[BUSCAR, quitar('F'), juntos('C', 'A'), ['agregarVertice', {}], quitar('E'), BUSCAR],
		[...[...'ABCDEFGHI'].map(quitar), BUSCAR, quitar('J'), BUSCAR, ['agregarVertice', {}], ['agregarVertice', {}], unir('A', 'B')],
		{ parametros: { ejemplo: 'sueltos' }, acciones: [BUSCAR, ...Array.from({ length: 6 }, () => ['agregarVertice', {}]), BUSCAR, unir('A', 'B'), unir('C', 'D'), unir('E', 'F'), unir('G', 'H'), unir('I', 'J'), unir('K', 'L'), BUSCAR] }
	]
};

export default definir({
	id: 'componentes',
	textos,
	guia,
	variantes: {
		recorrido: {
			...comun,
			titulo: 'Con un recorrido',
			resumen: 'Se repasan los vértices y, cada vez que aparece uno sin número, se recorre todo lo que alcanza.',
			modelo: PorRecorrido,
			dibujar: dibujarNumeros,
			estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'frontera', 'borrar'],
			leyenda: { activo: 'Mira a sus vecinos', nuevo: 'Recibe número', encontrado: 'Componente completa', frontera: 'Le falta mirar a los suyos' },
			costes: [
				RECORRER,
				{ operacion: 'Preguntar si hay camino', medio: '1', peor: '1', porque: 'Basta con comparar dos números.' },
				{ operacion: 'Añadir una arista', mejor: '1', medio: 'V + A', peor: 'V + A', porque: 'Si sus extremos ya tenían el mismo número, la cuenta sigue valiendo. Si no, hay que repetirla.' },
				{ operacion: 'Quitar una arista', medio: 'V + A', peor: 'V + A', porque: 'El cambio es inmediato, pero después hay que volver a contar.' }
			],
			memoria: 'un número por vértice y los que esperan turno.',
			reglas: [vecinosIguales, nadieOlvidado],
			escenarios: [
				{ titulo: 'Tres grupos y un vértice suelto', texto: 'Cada vez que el repaso encuentra a alguien sin número, empieza una componente. Salen cuatro.', mostrar: [BUSCAR], muestra: ['estrena.primera', 'pinta', 'sinNada', 'completa', 'estrena', 'sola', 'fin.varias'] },
				{ titulo: 'Quitar un puente', texto: 'Sin la arista de C a D, lo que era una pieza se queda en dos.', parametros: { ejemplo: 'puente' }, preparar: [BUSCAR], mostrar: [cortar('C', 'D'), BUSCAR], muestra: ['cuenta.caducaCortar', 'estrena', 'fin.varias'] },
				{ titulo: 'Unir dos componentes', texto: 'Una sola arista basta para juntar dos grupos enteros, pero deja la tabla anticuada.', preparar: [BUSCAR], mostrar: [unir('B', 'C'), BUSCAR], muestra: ['cuenta.caducaUnir', 'fin.varias'] },
				{ titulo: 'De una sola pieza', texto: 'Desde A se llega a todos: con un recorrido se acaba.', parametros: { ejemplo: 'barrio' }, mostrar: [BUSCAR], muestra: ['pinta', 'completa', 'fin.una'] },
				{ titulo: '¿Hay camino?', texto: 'Con la tabla hecha, comparar dos números contesta la pregunta.', preparar: [BUSCAR], mostrar: [juntos('A', 'G'), juntos('A', 'C')], muestra: ['juntos.si', 'juntos.no'] }
			],
			retos: [
				{
					titulo: 'De una pieza', texto: 'Añade las aristas justas para que el grafo quede en una sola componente, y búscalas.', limite: 4,
					pista: 'Cada arista puede juntar dos componentes. Hay cuatro.', solucion: [unir('B', 'C'), unir('F', 'E'), unir('I', 'J'), BUSCAR],
					logrado: ({ modelo, claves }) => claves.includes('fin.una') && modelo.vertices.length === 10
				}
			]
		},
		uniones: {
			...comun,
			titulo: 'Con uniones',
			resumen: 'Todos empiezan separados y cada arista junta dos grupos. Si llega una arista nueva, no hay que volver a contar.',
			modelo: PorUniones,
			dibujar: dibujarUniones,
			estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'descartado', 'solucion', 'borrar'],
			leyenda: { activo: 'Lo que toca ahora', comparando: 'Los extremos de la arista', nuevo: 'Acaba de unir', encontrado: 'Raíz de un grupo', descartado: 'No juntó nada', solucion: 'Juntó dos grupos' },
			contadores: { uniones: 'Uniones' },
			costes: [
				{ ...RECORRER, medio: '(V + A) log V', peor: '(V + A) log V', porque: 'V es el número de vértices y A, el de aristas. Cada arista cuesta dos búsquedas de raíz. Si además cada búsqueda acorta el camino que sube, queda casi en V + A: se ve en «Conjuntos disjuntos».' },
				{ operacion: 'Preguntar si hay camino', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Hay que subir hasta la raíz desde los dos vértices. Con mil vértices son nueve saltos como mucho.' },
				{ operacion: 'Añadir una arista', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Es lo mejor de esta versión: se busca la raíz de los dos extremos y, como mucho, se cambia un enlace.' },
				{ operacion: 'Quitar una arista', mejor: '1', medio: '(V + A) log V', peor: '(V + A) log V', porque: 'Si no había juntado nada, la cuenta sigue valiendo. Si era de las que juntaron grupos, hay que empezar de nuevo.' }
			],
			memoria: 'por cada vértice, a quién señala; y por cada raíz, cuántos hay en su grupo.',
			reglas: [extremosJuntos, laResta],
			escenarios: [
				{ titulo: 'Tres grupos y un vértice suelto', texto: 'Diez vértices separados, ocho aristas. Seis juntan grupos y dos no cambian nada.', mostrar: [BUSCAR], muestra: ['une.inicio', 'une.mira', 'une.junta', 'une.sobra', 'une.fin'] },
				{ titulo: 'Las aristas llegan de una en una', texto: 'Cada arista nueva se resuelve al momento, sin volver a mirar las anteriores.', parametros: { ejemplo: 'sueltos' }, preparar: [BUSCAR, unir('A', 'B'), unir('D', 'E')], mostrar: [unir('A', 'D'), unir('B', 'E'), unir('C', 'F')], muestra: ['une.junta', 'une.sobra'] },
				{ titulo: 'Quitar no es tan fácil', texto: 'La arista de C a D unía los dos grupos. Al cortarla hay que empezar de cero.', parametros: { ejemplo: 'puente' }, preparar: [BUSCAR], mostrar: [cortar('C', 'D'), BUSCAR], muestra: ['une.caducaCortar', 'une.fin'] },
				{ titulo: 'Quitar una que sobraba', texto: 'Entre B y C hay otro camino, por A: esta arista no juntó nada.', parametros: { ejemplo: 'puente' }, preparar: [BUSCAR], mostrar: [cortar('B', 'C')], muestra: ['une.cortarSobrante'] },
				{ titulo: '¿Hay camino?', texto: 'Dos vértices están juntos si subiendo por las flechas llegan a la misma raíz.', preparar: [BUSCAR], mostrar: [juntos('B', 'G'), juntos('D', 'F')], muestra: ['juntos.raizSi', 'juntos.raizNo'] }
			],
			retos: [
				{
					titulo: 'Que no sobre ninguna', texto: 'Tres aristas del grafo de siete vértices no juntan nada. Quita las que quieras, busca las componentes y consigue que siga siendo de una pieza sin que sobre ninguna.', parametros: { ejemplo: 'barrio' }, limite: 4,
					pista: 'Para unir siete vértices bastan seis aristas, si no forman ningún ciclo.', solucion: [cortar('B', 'C'), cortar('D', 'E'), cortar('E', 'F'), BUSCAR],
					logrado: ({ modelo, claves }) => claves.includes('une.finUna') && modelo.vertices.length === 7 && modelo.sobran.length === 0
				}
			]
		}
	}
});
