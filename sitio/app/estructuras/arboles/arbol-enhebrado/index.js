import { definir, numero, presente, elemento } from '../../../nucleo/definir.js';
import { EnhebradoDerecha, MAXIMO } from './modelo.js';
import { Morris } from './morris.js';
import { dibujarEnhebrado, dibujarMorris } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const eliminar = valor => ['eliminar', { valor }];
const RECORRER = [['recorrer', {}]];
const ENHEBRAR = [['enhebrar', {}]];
const nodosDe = m => m.nodos().map(n => [n.id, String(n.v)]);

// ---- Reglas -------------------------------------------------------------------

const ninguno = mal => mal.length === 0 || mal;

const enOrden = {
	texto: 'Leídos de izquierda a derecha, los valores salen en orden.',
	revisar: m => {
		const nodos = m.nodos();
		return ninguno(nodos.filter((n, i) => i > 0 && nodos[i - 1].v > n.v));
	}
};

const hilosAlSiguiente = {
	texto: 'Cada hilo lleva al siguiente en orden.',
	revisar: m => {
		const nodos = m.nodos();
		return ninguno(nodos.filter((n, i) => n.hilo && n.der !== (nodos[i + 1] || null)));
	}
};

const sinVacios = {
	texto: 'Todo enlace derecho es un hijo o un hilo. Solo el hilo del último es nulo.',
	revisar: m => ninguno(m.nodos().filter((n, i, todos) => !n.der && !(n.hilo && i === todos.length - 1)))
};

const sinHilosAlAcabar = {
	texto: 'Al terminar no queda ningún hilo: el árbol está como al principio.',
	revisar: m => ninguno(m.nodos().filter(n => n.hilo))
};

// ---- Variantes ----------------------------------------------------------------

/** Cuántos niveles sube el hilo que llega a la raíz: sale del último de su izquierda. */
function subidaHastaLaRaiz(m) {
	let niveles = 0;
	for (let n = m.raiz?.izq; n; n = m.hijo(n, 'der')) {
		niveles++;
	}
	return niveles;
}

const lleno = Array.from({ length: MAXIMO + 1 }, (_, i) => ['insertar', { valor: i }]);

export default definir({
	id: 'arbol-enhebrado',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado', 'borrar'],
	variantes: {
		derecha: {
			titulo: 'Hilos a la derecha',
			resumen: 'Cada enlace derecho vacío lleva al siguiente en orden.',
			modelo: EnhebradoDerecha,
			dibujar: dibujarEnhebrado,
			ajustes: { pila: { titulo: 'Mostrar la pila que se ahorra', inicial: false } },
			leyenda: { borrar: 'El que se va', comparando: 'Con quien se compara' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero()] },
				recorrer: { titulo: 'Recorrer en orden', ayuda: 'Todos los valores, siguiendo los hilos y sin pila' },
				siguiente: { titulo: 'Siguiente de…', campos: [elemento('nodo', 'Nodo', nodosDe)], ayuda: 'Quién va justo detrás de un nodo. También puedes tocarlo en el dibujo.' },
				eliminar: { titulo: 'Eliminar', campos: [presente(m => m.valores())], frecuencia: 8 },
				enhebrar: { titulo: 'Poner los hilos', ayuda: 'Los quita todos y los vuelve a poner desde cero' },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [hilosAlSiguiente, sinVacios, enOrden],
			costes: [
				{ operacion: 'Insertar o eliminar', medio: 'log n', peor: 'n', porque: 'Hay que bajar hasta el sitio. Los hilos solo añaden uno o dos cambios de enlace.' },
				{ operacion: 'Siguiente de un nodo', mejor: '1', medio: '1 amortizado', peor: 'n', porque: 'Con un hilo es un salto. Con un hijo hay que bajar, pero cada enlace se baja una sola vez en todo el recorrido.' },
				{ operacion: 'Recorrerlo entero', medio: 'n', peor: 'n' },
				{ operacion: 'Memoria para recorrerlo', medio: '1', peor: '1', porque: 'Basta con saber en qué nodo estamos. Con una pila haría falta un sitio por nivel.' }
			],
			memoria: 'una marca más en cada nodo, para distinguir hijo e hilo.',
			escenarios: [
				{
					titulo: 'Recorrer sin pila', texto: 'Las líneas a trazos son hilos: llevan al siguiente en orden. Con ellos nunca hay que recordar por dónde volver.',
					preparar: insertar(40, 20, 60, 10, 30, 25, 50, 70), mostrar: RECORRER, muestra: ['recorrer.primero', 'recorrer.hilo', 'recorrer.hijo', 'recorrer.hijoSolo', 'recorrer.fin']
				},
				{
					titulo: 'Insertar donde había un hilo', texto: 'El nodo nuevo hereda el hilo de su padre. Después, por el otro lado, uno que lo recibe nuevo.',
					preparar: insertar(40, 20, 60, 10, 30), mostrar: insertar(35, 50), muestra: ['insertar.hereda', 'insertar.cuelgaDer', 'insertar.hiloAlPadre', 'insertar.cuelgaIzq']
				},
				{
					titulo: 'Poner los hilos a un árbol', texto: 'Se parte de un árbol corriente, con sus enlaces vacíos, y se aprovechan uno a uno.',
					preparar: insertar(50, 30, 70, 20, 40, 35, 80), mostrar: ENHEBRAR, muestra: ['enhebrar.sin', 'enhebrar.hilo', 'enhebrar.hijo', 'enhebrar.fin']
				},
				{
					titulo: 'Eliminar uno con dos hijos', texto: 'Además de cubrir el hueco, hay que cuidar el hilo que llegaba hasta él.',
					preparar: insertar(40, 20, 70, 10, 30, 50, 80, 60), mostrar: [eliminar(40)], muestra: ['eliminar.dos', 'eliminar.redirigeDos', 'eliminar.dejaHijo', 'eliminar.ocupa']
				},
				{
					titulo: 'La pila que nos ahorramos', texto: 'Si todo cuelga a la izquierda, un recorrido normal tendría a casi todos esperando en una pila.',
					ajustes: { pila: true }, preparar: insertar(60, 50, 40, 30, 20, 10), mostrar: RECORRER, muestra: ['recorrer.primero', 'recorrer.hilo']
				}
			],
			retos: [
				{
					titulo: 'Un hilo hasta la raíz', texto: 'Inserta un valor cuyo hilo suba tres niveles, directo a la raíz.', preparar: insertar(50, 20, 80, 30), limite: 1,
					pista: 'Tiene que ser el último en salir antes que 50.', solucion: insertar(35), logrado: ({ modelo }) => subidaHastaLaRaiz(modelo) === 3
				},
				{
					titulo: 'Sin tocar los demás hilos', texto: 'Elimina un nodo de forma que no cambie el hilo de ningún otro.', preparar: insertar(40, 20, 60, 10, 30, 70), limite: 1,
					pista: 'Solo hay que retocar hilos cuando alguien llega hasta él, o cuando deja un hueco a la derecha.', solucion: [eliminar(10)],
					logrado: ({ claves }) => ['eliminar.hojaIzq', 'eliminar.subeDer'].includes(claves.at(-1))
				}
			],
			casosLimite: [
				[...RECORRER, ...ENHEBRAR, eliminar(3), ['siguiente', { nodo: 'n1' }], ...insertar(5), ...RECORRER, ...ENHEBRAR, ['siguiente', { nodo: 'n1' }], eliminar(8), eliminar(5), ...RECORRER],
				[...insertar(10, 20, 30, 40), eliminar(40), eliminar(20), ...RECORRER, eliminar(10), ...RECORRER],
				[...insertar(50, 40, 30, 45), eliminar(50), eliminar(40), ...RECORRER],
				[...insertar(50, 20, 80, 60, 90), eliminar(50), eliminar(60), ['siguiente', { nodo: 'n2' }], ...RECORRER],
				[...insertar(50, 20, 80, 10, 5, 60, 55), eliminar(20), eliminar(50), ['siguiente', { nodo: 'n6' }], ...RECORRER],
				[...insertar(7, 7, 7, 3, 7), eliminar(7), ...RECORRER],
				lleno
			]
		},
		morris: {
			titulo: 'Recorrido de Morris',
			resumen: 'Un árbol normal: los hilos se ponen al bajar y se quitan al volver.',
			modelo: Morris,
			dibujar: dibujarMorris,
			estados: ['activo', 'comparando', 'nuevo', 'visitado'],
			leyenda: { comparando: 'El último de su izquierda' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero()] },
				recorrer: { titulo: 'Recorrer en orden', ayuda: 'Con hilos de usar y quitar' },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [sinHilosAlAcabar, hilosAlSiguiente, enOrden],
			costes: [
				{ operacion: 'Recorrerlo entero', medio: 'n', peor: 'n', porque: 'Buscar al último de cada izquierda parece caro, pero por cada enlace se pasa tres veces como mucho.' },
				{ operacion: 'Memoria para recorrerlo', medio: '1', peor: '1', porque: 'Ni pila ni marcas: los hilos ocupan enlaces que ya estaban y no se usaban.' },
				{ operacion: 'Insertar', medio: 'log n', peor: 'n' }
			],
			memoria: 'ninguna de más: los nodos son los de un árbol corriente.',
			escenarios: [
				{
					titulo: 'Un hilo para poder volver', texto: 'Antes de bajar por la izquierda se deja un hilo de vuelta. Al regresar por él, se quita.',
					preparar: insertar(40, 20, 60, 10, 30), mostrar: RECORRER, muestra: ['morris.busca', 'morris.pone', 'morris.vuelve', 'morris.quita', 'morris.saleTrasVolver', 'morris.fin']
				},
				{
					titulo: 'Un camino de vuelta largo', texto: 'El último de la izquierda puede quedar muy abajo. El hilo vuelve de un salto.',
					preparar: insertar(50, 20, 30, 40, 60), mostrar: RECORRER, muestra: ['morris.busca', 'morris.vuelve']
				},
				{
					titulo: 'Hilos que se acumulan', texto: 'Si se baja dos veces seguidas por la izquierda, cada nodo deja preparada su propia vuelta.',
					preparar: insertar(30, 20, 10), mostrar: RECORRER, muestra: ['morris.buscaCerca', 'morris.vuelve', 'morris.fin']
				},
				{
					titulo: 'Sin izquierdas no hay hilos', texto: 'Cuando nada cuelga a la izquierda, nunca hay que volver a nadie.',
					preparar: insertar(10, 20, 30, 40), mostrar: RECORRER, muestra: ['morris.sale', 'morris.fin']
				}
			],
			retos: [
				{
					titulo: 'Ni un solo hilo', texto: 'Con el árbol vacío, inserta al menos cuatro valores y recórrelos sin que haga falta ningún hilo.', limite: 8,
					pista: 'Solo se pone un hilo antes de bajar por la izquierda.', solucion: [...insertar(1, 2, 3, 4), ...RECORRER],
					logrado: ({ modelo, claves }) => modelo.nodos().length >= 4 && claves.at(-1) === 'morris.fin' && !claves.includes('morris.pone')
				},
				{
					titulo: 'Tres hilos a la vez', texto: 'Con dos inserciones y un recorrido, consigue que coincidan tres hilos puestos.', preparar: insertar(50, 30, 70), limite: 3,
					pista: 'Se acumulan mientras se baja por la izquierda sin haber vuelto todavía.', solucion: [...insertar(20, 10), ...RECORRER],
					logrado: ({ modelo, claves }) => modelo.maximo >= 3 && claves.at(-1) === 'morris.fin'
				}
			],
			casosLimite: [
				[...RECORRER, ...insertar(5), ...RECORRER, ['vaciar', {}]],
				[...insertar(50, 20, 40, 30, 35, 80, 60, 70), ...RECORRER, ...RECORRER],
				lleno
			]
		}
	}
});
