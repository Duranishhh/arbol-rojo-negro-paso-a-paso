import { definir, presente } from '../../../nucleo/definir.js';
import { insertar, operacionesArbol, reglaOrden, casosLimiteArbol } from '../../_comun/arbol.js';
import { ConPredecesor, ConSucesor } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const eliminar = valor => ['eliminar', { valor }];
const buscar = valor => ['buscar', { valor }];
const siguiente = valor => ['siguiente', { valor }];
const COMPARAR_ALTURA = ['compararAltura', {}];

// ---- Operaciones --------------------------------------------------------------

const operaciones = {
	insertar: operacionesArbol.insertar,
	buscar: operacionesArbol.buscar,
	eliminar: operacionesArbol.eliminar,
	minimo: { titulo: 'Mínimo', frecuencia: 2 },
	maximo: { titulo: 'Máximo', frecuencia: 2 },
	siguiente: { titulo: 'Siguiente de…', campos: [presente(m => m.valores())], ayuda: 'El primer valor mayor que el que escribas, esté o no en el árbol' },
	recorrer: { ...operacionesArbol.recorrer, frecuencia: 2 },
	compararAltura: { titulo: 'Comparar altura', ayuda: 'Pone al lado el árbol más bajo que se puede hacer con los mismos valores', frecuencia: 2 },
	vaciar: operacionesArbol.vaciar
};

// ---- Reglas -------------------------------------------------------------------

/** Los que están en el lado equivocado de alguno de los nodos de los que cuelgan. */
function malPuestos(m) {
	return m.nodos().flatMap(n => [...m.nodos(n.izq).filter(h => h.v >= n.v), ...m.nodos(n.der).filter(h => h.v <= n.v)]);
}

const reglas = [
	{
		texto: 'En cada nodo, todo lo que cuelga a la izquierda es menor y todo lo que cuelga a la derecha es mayor.',
		revisar: m => {
			const mal = malPuestos(m);
			return mal.length === 0 || mal;
		}
	},
	reglaOrden
];

// ---- Ejemplos -----------------------------------------------------------------

const ARBOL = insertar(50, 30, 70, 20, 40, 60, 80);

const entrar = {
	titulo: 'Insertar: bajar hasta un hueco', texto: 'El 65 se compara con un nodo por nivel. Donde ya no hay nadie, ese es su sitio.',
	preparar: ARBOL, mostrar: insertar(65), muestra: ['bajar.izq', 'bajar.der', 'insertar.hueco', 'insertar.hoja']
};
const facil = {
	titulo: 'Eliminar: los dos casos fáciles', texto: 'Sin hijos, se suelta. Con uno solo, ese hijo ocupa el sitio.',
	preparar: insertar(50, 30, 70, 20, 40, 80, 75, 90), mostrar: [eliminar(20), eliminar(70)], muestra: ['hoja.suelta', 'unHijo.salta', 'unHijo.sube']
};
const enFila = {
	titulo: 'Datos en orden: una lista disfrazada', texto: 'Cada valor nuevo es mayor que todos y cuelga del último. Al lado, el árbol que podría haber sido.',
	preparar: insertar(10, 20, 30, 40, 50, 60), mostrar: [...insertar(70), COMPARAR_ALTURA], muestra: ['bajar.der.sola', 'altura.ideal', 'altura.precio']
};
const enBuenOrden = {
	titulo: 'Los mismos datos, en otro orden', texto: 'Empezando por el de en medio, los siete valores caben en tres niveles.',
	preparar: insertar(40, 20, 60, 10, 30, 50), mostrar: [...insertar(70), COMPARAR_ALTURA], muestra: ['altura.camino', 'altura.optima']
};
const elSiguiente = {
	titulo: 'El siguiente de un valor', texto: 'El 40 no tiene a nadie a la derecha: su siguiente está más arriba, y se apunta al pasar por él.',
	preparar: ARBOL, mostrar: [siguiente(40)], muestra: ['siguiente.candidato', 'siguiente.pasa', 'siguiente.si']
};
const noEsta = {
	titulo: 'Buscar algo que no está', texto: 'Con tres comparaciones basta para saber que el 35 no está entre siete valores.',
	preparar: ARBOL, mostrar: [buscar(35)], muestra: ['bajar.izq', 'buscar.no']
};

// ---- Retos --------------------------------------------------------------------

const retos = [
	{
		titulo: 'Siete valores, tres niveles', texto: 'Inserta siete valores distintos de forma que el árbol tenga solo tres niveles.', limite: 7,
		pista: 'Empieza por el que quede en medio de todos.', solucion: insertar(40, 20, 60, 10, 30, 50, 70),
		logrado: ({ modelo }) => modelo.tamano === 7 && modelo.altura() === 3
	},
	{
		titulo: 'Una lista en zigzag', texto: 'Haz un árbol de cinco valores y cinco niveles que tuerza a los dos lados: no vale insertarlos en orden.', limite: 5,
		pista: 'Cada valor nuevo tiene que caer entre los dos últimos.', solucion: insertar(10, 50, 20, 40, 30),
		logrado: ({ modelo }) => modelo.tamano === 5 && modelo.altura() === 5 && modelo.nodos().some(n => n.izq) && modelo.nodos().some(n => n.der)
	}
];

const casosLimite = [
	...casosLimiteArbol,
	[...insertar(5), COMPARAR_ALTURA, ['minimo', {}], ['maximo', {}], siguiente(5), siguiente(1), ...insertar(5)],
	[['eliminar', { valor: 1 }], ['minimo', {}], ['maximo', {}], siguiente(1), ['recorrer', {}], COMPARAR_ALTURA, ['vaciar', {}]],
	// La raíz con un solo hijo, a cada lado.
	[...insertar(5, 8, 6), eliminar(5), eliminar(8), eliminar(6)],
	[...insertar(5, 2, 3), eliminar(5), COMPARAR_ALTURA],
	// El relevo está pegado, a un paso o a varios, y con o sin rama propia.
	[...insertar(50, 30, 70), eliminar(50), eliminar(30), eliminar(70)],
	[...insertar(50, 20, 80, 30, 70, 40, 60, 35, 65), eliminar(50), eliminar(40), eliminar(60)],
	[...insertar(-999, 999, 0), siguiente(-999), siguiente(999)]
];

// ---- Variantes ----------------------------------------------------------------

const comun = { dibujar, operaciones, reglas, retos, casosLimite };

export default definir({
	id: 'abb',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'descartado', 'frontera', 'visitado', 'solucion'],
	leyenda: { descartado: 'Ya no puede estar ahí', frontera: 'Mejor candidato por ahora', solucion: 'Camino desde la raíz' },
	comun,
	variantes: {
		predecesor: {
			titulo: 'Con el predecesor',
			resumen: 'Al eliminar un nodo con dos hijos, ocupa su sitio el mayor de los menores.',
			modelo: ConPredecesor,
			escenarios: [
				entrar,
				{
					titulo: 'Eliminar un nodo con dos hijos', texto: 'El sitio del 50 lo ocupa el mayor de los menores: un paso a la izquierda y luego todo a la derecha.',
					preparar: [...ARBOL, ...insertar(35)], mostrar: [eliminar(50)], muestra: ['dosHijos.ver', 'pre.busca', 'pre.llega', 'pre.copia', 'abajo.salta']
				},
				facil, enFila, enBuenOrden, elSiguiente
			]
		},
		sucesor: {
			titulo: 'Con el sucesor',
			resumen: 'Al eliminar un nodo con dos hijos, ocupa su sitio el menor de los mayores.',
			modelo: ConSucesor,
			escenarios: [
				{
					titulo: 'Eliminar un nodo con dos hijos', texto: 'El sitio del 50 lo ocupa el menor de los mayores: un paso a la derecha y luego todo a la izquierda.',
					preparar: [...ARBOL, ...insertar(65)], mostrar: [eliminar(50)], muestra: ['dosHijos.ver', 'suc.busca', 'suc.llega', 'suc.copia', 'abajo.salta']
				},
				{
					titulo: 'El sucesor es su propio hijo', texto: 'Si el hijo derecho no tiene nada a la izquierda, no hay que buscar más.',
					preparar: insertar(50, 30, 70, 20, 40, 80), mostrar: [eliminar(50)], muestra: ['suc.directo', 'abajo.salta.pegado']
				},
				noEsta, facil, enFila, elSiguiente
			]
		}
	}
});
