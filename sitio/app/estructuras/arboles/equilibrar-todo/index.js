import { definir } from '../../../nucleo/definir.js';
import { insertar, operacionesArbol, reglaOrden } from '../../_comun/arbol.js';
import { EquilibrarTodo, MAXIMO, nivelesJustos } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const EQUILIBRAR = ['equilibrar', {}];
const COLUMNA = ['hacerColumna', {}];
const COMPRIMIR = ['comprimir', {}];
const buscar = valor => ['buscar', { valor }];

const operaciones = {
	insertar: operacionesArbol.insertar,
	equilibrar: { titulo: 'Equilibrar', principal: true, ayuda: 'Las dos fases seguidas: hacer la columna y comprimirla', frecuencia: 4 },
	hacerColumna: { titulo: 'Solo la columna', ayuda: 'La primera fase: ningún nodo se queda con hijo izquierdo', frecuencia: 2 },
	comprimir: { titulo: 'Solo comprimir', ayuda: 'La segunda fase. Necesita que el árbol sea ya una columna', frecuencia: 2 },
	buscar: operacionesArbol.buscar,
	vaciar: operacionesArbol.vaciar
};

const reglas = [
	reglaOrden,
	{ texto: 'Ningún giro pierde nodos: a todos se llega desde la raíz.', revisar: m => m.nodos().length === m.tamano }
];

// ---- Ejemplos -----------------------------------------------------------------

const EN_ORDEN = [10, 20, 30, 40, 50, 60, 70];

const escenarios = [
	{
		titulo: 'Enderezar un árbol torcido', texto: 'Siete valores en cinco niveles. Se estiran en una columna y se comprimen hasta dejarlos en tres.',
		preparar: insertar(70, 20, 10, 50, 30, 40, 60), mostrar: [EQUILIBRAR],
		muestra: ['columna.gira', 'columna.gira.rama', 'columna.baja', 'columna.fin', 'cuenta.justa', 'mitad.gira', 'mitad.gira.rama', 'fin.masBajo']
	},
	{
		titulo: 'Buscar antes y después', texto: 'Los datos llegaron en orden y el 70 está al fondo. Encontrarlo pasa de siete comparaciones a tres.',
		preparar: insertar(...EN_ORDEN), mostrar: [buscar(70), EQUILIBRAR, buscar(70)], muestra: ['buscar.si', 'columna.yaEs', 'cuenta.justa', 'fin.masBajo']
	},
	{
		titulo: 'Diez nodos: el último nivel, a medias', texto: 'Con siete se llenan tres niveles y sobran tres. Una pasada previa los coloca.',
		preparar: insertar(...EN_ORDEN, 80, 90, 100), mostrar: [EQUILIBRAR], muestra: ['cuenta.sobran', 'hojas.empieza', 'hojas.gira', 'mitad.empieza', 'mitad.sigue.una', 'fin.masBajo']
	},
	{
		titulo: 'Un árbol que ya estaba bien', texto: 'El método no se da cuenta: lo deshace entero y lo vuelve a montar igual.',
		preparar: insertar(40, 20, 60, 10, 30, 50, 70), mostrar: [EQUILIBRAR], muestra: ['columna.gira.rama', 'columna.fin', 'fin.igual']
	}
];

// ---- Retos --------------------------------------------------------------------

const retos = [
	{
		titulo: 'Equilibrar con solo cuatro giros', texto: 'Inserta siete valores que ocupen más de tres niveles y equilibra el árbol gastando solo cuatro giros.', limite: 8,
		pista: 'La segunda fase siempre gasta lo mismo. ¿Qué forma hace que la primera no gaste nada?', solucion: [...insertar(...EN_ORDEN), EQUILIBRAR],
		logrado: ({ modelo, pasos }) => modelo.tamano === 7 && pasos.at(-1).clave === 'fin.masBajo' && pasos.at(-1).cuenta.rotaciones === 4
	},
	{
		titulo: 'Fase a fase', texto: 'Deja estos seis valores en tres niveles sin usar «Equilibrar».', preparar: insertar(60, 10, 50, 20, 40, 30), limite: 2,
		pista: 'Antes de comprimir, el árbol tiene que ser una columna.', solucion: [COLUMNA, COMPRIMIR],
		logrado: ({ modelo, operaciones: hechas }) => modelo.tamano === 6 && modelo.altura() === nivelesJustos(6) && !hechas.includes('equilibrar')
	}
];

const numeros = n => Array.from({ length: n }, (_, i) => i + 1);

const casosLimite = [
	[EQUILIBRAR, COLUMNA, COMPRIMIR, buscar(1), ['vaciar', {}], ...insertar(5, 5), EQUILIBRAR, COLUMNA, COMPRIMIR, buscar(5), buscar(9)],
	// Todos los tamaños, en orden y al revés: con y sin pasada previa, de un giro o de varios.
	...numeros(MAXIMO).flatMap(n => [[...insertar(...numeros(n)), EQUILIBRAR], [...insertar(...numeros(n).reverse()), EQUILIBRAR, EQUILIBRAR]]),
	insertar(...numeros(MAXIMO + 1)),
	[...insertar(3, 1, 2), COMPRIMIR, COLUMNA, COLUMNA, COMPRIMIR],
	[...insertar(-999, 999, 0, -998), EQUILIBRAR]
];

export default definir({
	id: 'equilibrar-todo',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'frontera', 'visitado', 'error'],
	leyenda: { frontera: 'En espera en esta pasada', visitado: 'Ya recorrido', error: 'No debería estar ahí' },
	variantes: {
		dsw: {
			titulo: 'Columna y pasadas',
			resumen: 'El método de Day, Stout y Warren: solo giros, sin memoria extra.',
			modelo: EquilibrarTodo,
			dibujar,
			contadores: { rotaciones: 'Giros' },
			operaciones,
			reglas,
			escenarios,
			retos,
			casosLimite
		}
	}
});
