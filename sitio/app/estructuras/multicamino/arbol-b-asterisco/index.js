import { definir, numero, presente } from '../../../nucleo/definir.js';
import { ArbolBAsterisco, MAXIMO_CLAVES } from './modelo.js';
import { dibujarArbol, dibujarComparado } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const eliminar = (...valores) => valores.map(valor => ['eliminar', { valor }]);
const hasta = n => Array.from({ length: n }, (_, i) => i + 1);
const decenas = n => hasta(n).map(i => 10 * i);

/** true, o la lista de los que incumplen. */
const ninguno = mal => mal.length === 0 || mal;

const fueraDeLimites = m => m.nodos().filter(n => n.claves.length > m.maximoDe(n) || n.claves.length < (n === m.raiz ? 1 : m.minimo));

/** Hojas que no están al nivel de la primera. */
function hojasDesniveladas(m) {
	const niveles = (nodo, k) => (nodo.hijos.length ? nodo.hijos.flatMap(h => niveles(h, k + 1)) : [[nodo, k]]);
	const todas = m.raiz ? niveles(m.raiz, 1) : [];
	return todas.filter(([, k]) => k !== todas[0][1]).map(([hoja]) => hoja);
}

export default definir({
	id: 'arbol-b-asterisco',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'visitado', 'error'],
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'Reparte con un hermano y, si están llenos, hace tres de dos.',
			modelo: ArbolBAsterisco,
			dibujar: dibujarArbol,
			vistas: { arbol: { titulo: 'Árbol', dibujar: dibujarArbol }, comparado: { titulo: 'Junto a un árbol B', dibujar: dibujarComparado } },
			parametros: { orden: { titulo: 'Orden', opciones: [4, 5, 6, 7].map(m => [m, `${m}: hasta ${m} hijos`]), inicial: 4 } },
			ajustes: { huecos: { titulo: 'Mostrar sitio libre', inicial: true } },
			contadores: { repartos: 'Repartos' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero('valor', 'Clave')] },
				buscar: { titulo: 'Buscar', campos: [presente(m => m.valores(), { titulo: 'Clave' })] },
				eliminar: { titulo: 'Eliminar', campos: [presente(m => m.valores(), { titulo: 'Clave' })], frecuencia: 8 },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{ texto: 'Todo nodo está lleno al menos en dos tercios, redondeando hacia abajo, y ninguno se pasa de su máximo. A la raíz le basta con una clave.', revisar: m => ninguno(fueraDeLimites(m)) },
				{ texto: 'Un nodo con hijos tiene un hijo más que claves.', revisar: m => ninguno(m.nodos().filter(n => n.hijos.length > 0 && n.hijos.length !== n.claves.length + 1)) },
				{ texto: 'Todas las hojas están al mismo nivel.', revisar: m => ninguno(hojasDesniveladas(m)) },
				{ texto: 'Leídas de izquierda a derecha, las claves salen en orden.', revisar: m => ninguno(m.enOrden().filter((c, i, todas) => i > 0 && todas[i - 1].v >= c.v)) }
			],
			escenarios: [
				{
					titulo: 'Repartir antes que partir', texto: 'El 70 ya no cabe en su hoja, pero la de al lado le hace sitio. Después llega el 80 y las dos están llenas: de dos nodos salen tres.',
					preparar: insertar(...decenas(6)), mostrar: insertar(70, 80), muestra: ['sobra.izquierda', 'fila.dos', 'reparto.hecho', 'sobra.llenos', 'fila.tres', 'tres.cabe']
				},
				{
					titulo: 'Las mismas claves en un árbol B', texto: 'Entra el 55. Arriba basta con repartir; el árbol B de debajo necesita otro nodo. Compara cuántos usa cada uno y lo llenos que están.', ajustes: { vista: 'comparado' },
					preparar: insertar(5, 45, 65, 30, 25, 10, 15, 40, 35, 50, 20, 60, 70), mostrar: insertar(55), muestra: ['sobra.izquierda', 'reparto.hecho']
				},
				{
					titulo: 'La raíz es un caso aparte', texto: 'No tiene hermanos con quien repartir. Al insertar el 50 se parte en dos; al eliminarlo, las dos mitades vuelven a ser una.',
					preparar: insertar(...decenas(4)), mostrar: [...insertar(50), ...eliminar(50)], muestra: ['raiz.elige', 'raiz.parte', 'falta.dosSolos', 'uno.raiz']
				},
				{
					titulo: 'El desborde llega a la raíz', texto: 'Una hoja de más es una clave de más en el padre. Aquí el padre es la raíz, y ya estaba llena.',
					preparar: insertar(...decenas(16)), mostrar: insertar(170), muestra: ['sobra.llenos', 'tres.desborda', 'raiz.elige', 'raiz.parte']
				},
				{
					titulo: 'Eliminar: de tres nodos, dos', texto: 'Todos están en el mínimo y nadie puede ceder claves. Es la división de dos en tres, al revés.',
					preparar: insertar(...decenas(8)), mostrar: eliminar(70), muestra: ['quitar.falta', 'falta.nadie', 'fila.dos', 'dos.basta']
				},
				{
					titulo: 'Eliminar: ayuda desde más lejos', texto: 'El hermano de al lado no puede ceder, pero el siguiente sí. Las claves tienen que pasar por el de en medio.',
					preparar: insertar(...decenas(9)), mostrar: eliminar(10), muestra: ['falta.lejos', 'fila.tres', 'reparto.entreTres']
				}
			],
			retos: [
				{
					titulo: 'Dos en tres', texto: 'Con una sola inserción, haz que dos nodos se conviertan en tres.', preparar: insertar(40, 50, 140, 80, 100, 120, 130, 20, 70, 90, 110, 30, 60, 10), limite: 1,
					pista: 'No basta con que la hoja esté llena: tampoco tiene que haber sitio al lado.', solucion: insertar(15), logrado: ({ claves }) => claves.includes('tres.cabe')
				},
				{
					titulo: 'Cambiar de padre', texto: 'Con una sola inserción, haz que un nodo entero pase a colgar de otro padre.', preparar: insertar(...decenas(22)), limite: 1,
					pista: 'El reparto tiene que ocurrir un nivel por encima de las hojas. ¿Qué padre está ya lleno?', solucion: insertar(205), logrado: ({ claves }) => claves.includes('reparto.conHijos')
				}
			],
			casosLimite: [
				[['buscar', { valor: 1 }], ['eliminar', { valor: 1 }], ...insertar(5, 5), ...eliminar(4, 5), ['vaciar', {}]],
				[...insertar(...hasta(17)), ...eliminar(9)],
				[...insertar(...hasta(MAXIMO_CLAVES + 1)), ...eliminar(...hasta(MAXIMO_CLAVES))],
				[...insertar(...hasta(MAXIMO_CLAVES).reverse()), ...eliminar(...hasta(MAXIMO_CLAVES).reverse())]
			]
		}
	}
});
