import { definir, elemento, numero, opcion } from '../../../nucleo/definir.js';
import { insertar, reglaOrden } from '../../_comun/arbol.js';
import { Giros, MAXIMO } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

// ---- Operaciones --------------------------------------------------------------

const nodo = elemento('nodo', 'Nodo', m => m.orden.map(n => [n.id, n.v]));
const sentido = opcion('sentido', 'Sentido', [['derecha', 'hacia la derecha'], ['izquierda', 'hacia la izquierda']]);

const operaciones = {
	insertar: { titulo: 'Insertar', principal: true, campos: [numero()], frecuencia: 6 },
	girar: { titulo: 'Girar', campos: [nodo, sentido], ayuda: 'El nodo elegido baja hacia ese lado y su hijo del otro lado ocupa su sitio. También puedes tocarlo en el dibujo.', frecuencia: 8 },
	girarDoble: { titulo: 'Giro doble', campos: [nodo, sentido], ayuda: 'Para cuando la rama hace un codo: el nieto de dentro sube dos niveles y el nodo elegido baja hacia ese lado.', frecuencia: 6 },
	subir: { titulo: 'Subir a la raíz', campos: [nodo], ayuda: 'Gira una y otra vez hasta que el nodo elegido queda arriba del todo.' },
	vaciar: { titulo: 'Vaciar' }
};

/** Los ejemplos nombran los nodos por su valor; sus ids van en orden de llegada. */
const idDe = (valores, v) => `n${valores.indexOf(v) + 1}`;
const girar = (valores, v, haciaDonde) => ['girar', { nodo: idDe(valores, v), sentido: haciaDonde }];
const girarDoble = (valores, v, haciaDonde) => ['girarDoble', { nodo: idDe(valores, v), sentido: haciaDonde }];
const subir = (valores, v) => ['subir', { nodo: idDe(valores, v) }];

// ---- Reglas -------------------------------------------------------------------

const culpables = lista => lista.length === 0 || lista;

/** Cuántos enlaces señalan a n, contando el de la raíz. */
const loSenalan = (m, n) => m.orden.filter(p => p.izq === n || p.der === n).length + (m.raiz === n ? 1 : 0);

const reglas = [
	reglaOrden,
	{ texto: 'A todos los nodos se llega desde la raíz.', revisar: m => { const llega = new Set(m.nodos()); return culpables(m.orden.filter(n => !llega.has(n))); } },
	{ texto: 'A cada nodo lo señala un solo enlace.', revisar: m => culpables(m.orden.filter(n => loSenalan(m, n) > 1)) }
];

// ---- Ejemplos -----------------------------------------------------------------

const GRANDE = [20, 10, 70, 50, 80, 40, 60, 30];
const CADENA = [30, 20, 10];
const CODO = [30, 10, 20];
const CON_RAMAS = [50, 20, 60, 10, 40, 30, 45];
const EN_FILA = [50, 40, 30, 20, 10];
const PARA_ENDEREZAR = [10, 20, 30, 40, 50];

const escenarios = [
	{
		titulo: 'Un giro, enlace a enlace', texto: 'El 70 baja, el 50 sube y tres ramas se mueven enteras. Cada valor sigue en su columna.',
		preparar: insertar(...GRANDE), mostrar: [girar(GRANDE, 70, 'derecha')], muestra: ['girar.ver', 'girar.medio', 'girar.baja', 'girar.arriba', 'girar.masBajo']
	},
	{
		titulo: 'Girar la raíz', texto: 'Tres nodos en fila se enderezan con un solo giro, y el árbol estrena raíz.',
		preparar: insertar(...CADENA), mostrar: [girar(CADENA, 30, 'derecha')], muestra: ['girar.medioVacio', 'girar.raiz', 'girar.masBajo']
	},
	{
		titulo: 'Un codo: girar una vez no basta', texto: 'El 20 está por dentro, y esa rama no sube. Tras el giro, el codo sigue ahí, del otro lado.',
		preparar: insertar(...CODO), mostrar: [girar(CODO, 30, 'derecha')], muestra: ['girar.medio', 'girar.igual']
	},
	{
		titulo: 'Un codo: el giro doble', texto: 'Primero se endereza abajo y después se gira arriba. Las ramas de dentro se reparten.',
		preparar: insertar(...CON_RAMAS), mostrar: [girarDoble(CON_RAMAS, 50, 'derecha')], muestra: ['doble.ver', 'doble.primero.rama', 'doble.segundo.rama', 'doble.masBajo']
	},
	{
		titulo: 'Un giro se deshace con otro', texto: 'Girar el que ha subido hacia el lado contrario devuelve el árbol exactamente a como estaba.',
		preparar: insertar(40, 20, 50, 10, 30), mostrar: [girar([40, 20], 40, 'derecha'), girar([40, 20], 20, 'izquierda')], muestra: ['girar.raiz', 'girar.igual']
	},
	{
		titulo: 'Subir un nodo hasta la raíz', texto: 'El 10 sube nivel a nivel. Llega arriba, pero el árbol sigue siendo una fila de cinco.',
		preparar: insertar(...EN_FILA), mostrar: [subir(EN_FILA, 10)], muestra: ['subir.derecha', 'subir.igual']
	}
];

// ---- Retos --------------------------------------------------------------------

const retos = [
	{
		titulo: 'Endereza la fila', texto: 'Con dos giros como mucho, deja estos cinco valores en tres niveles.', preparar: insertar(...PARA_ENDEREZAR), limite: 2,
		pista: 'Empieza por la raíz y luego repite más abajo, en lo que siga torcido.',
		solucion: [girar(PARA_ENDEREZAR, 10, 'izquierda'), girar(PARA_ENDEREZAR, 30, 'izquierda')], logrado: ({ modelo }) => modelo.tamano === 5 && modelo.altura() === 3
	},
	{
		titulo: 'El 40, arriba de un golpe', texto: 'Consigue que el 40 sea la raíz con una sola operación, sin usar «Subir a la raíz».', preparar: insertar(...CON_RAMAS), limite: 1,
		pista: 'Mira el camino desde la raíz hasta el 40: ¿va recto o hace un codo?',
		solucion: [girarDoble(CON_RAMAS, 50, 'derecha')], logrado: ({ modelo, operaciones: hechas }) => modelo.raiz?.v === 40 && !hechas.includes('subir')
	}
];

const casosLimite = [
	[girar([], 1, 'derecha'), ['vaciar', {}], ...insertar(5, 5), girar([5], 5, 'derecha'), girar([5], 5, 'izquierda'), girarDoble([5], 5, 'derecha'), subir([5], 5), girar([5], 9, 'derecha')],
	insertar(...Array.from({ length: MAXIMO + 1 }, (_, i) => i)),
	// El giro que alarga el árbol y los dos codos, con y sin ramas que repartir.
	[...insertar(40, 20, 60, 10, 30, 5), girar([40, 20], 40, 'izquierda')],
	[...insertar(10, 30, 20), girarDoble([10], 10, 'izquierda'), subir([10], 10)],
	[...insertar(50, 20, 90, 10, 40, 80, 99, 95, 98), girarDoble([50], 50, 'derecha')],
	insertar(-999, 999, 0, -998)
];

export default definir({
	id: 'rotaciones',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'encontrado', 'visitado', 'error'],
	leyenda: { encontrado: 'El que ha subido', visitado: 'Por donde se ha pasado', error: 'No se puede' },
	variantes: {
		clasico: {
			titulo: 'Sobre un árbol de búsqueda',
			resumen: 'Elige un nodo y gíralo: cambia la forma, nunca el orden.',
			modelo: Giros,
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
