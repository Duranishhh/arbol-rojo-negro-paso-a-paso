import { definir, numero, presente } from '../../../nucleo/definir.js';
import { ArbolB, MAXIMO_CLAVES } from './modelo.js';
import { dibujarArbol, dibujarConDisco } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const eliminar = (...valores) => valores.map(valor => ['eliminar', { valor }]);
const hasta = n => Array.from({ length: n }, (_, i) => i + 1);

/** true, o la lista de los que incumplen. */
const ninguno = mal => mal.length === 0 || mal;

const fueraDeLimites = m => m.nodos().filter(n => n.claves.length > m.maximo || n.claves.length < (n === m.raiz ? 1 : m.minimo));

/** Hojas que no están al nivel de la primera. */
function hojasDesniveladas(m) {
	const fondo = m.altura();
	const mirar = (nodo, nivel) => (nodo.hijos.length ? nodo.hijos.flatMap(h => mirar(h, nivel + 1)) : nivel === fondo ? [] : [nodo]);
	return m.raiz ? mirar(m.raiz, 1) : [];
}

export default definir({
	id: 'arbol-b',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'visitado', 'error'],
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'Se divide o se une de abajo arriba, solo cuando hace falta.',
			modelo: ArbolB,
			dibujar: dibujarArbol,
			vistas: { arbol: { titulo: 'Árbol', dibujar: dibujarArbol }, disco: { titulo: 'Árbol y disco', dibujar: dibujarConDisco } },
			parametros: { orden: { titulo: 'Orden', opciones: [3, 4, 5, 6].map(m => [m, `${m}: hasta ${m} hijos`]), inicial: 5 } },
			ajustes: { huecos: { titulo: 'Mostrar sitio libre', inicial: true } },
			contadores: { prestamos: 'Préstamos' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero('valor', 'Clave')] },
				buscar: { titulo: 'Buscar', campos: [presente(m => m.valores(), { titulo: 'Clave' })] },
				eliminar: { titulo: 'Eliminar', campos: [presente(m => m.valores(), { titulo: 'Clave' })], frecuencia: 8 },
				recorrer: { titulo: 'Recorrer en orden', ayuda: 'Saca todas las claves de menor a mayor' },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{
					texto: 'Todo nodo tiene entre el mínimo y el máximo de claves. A la raíz le basta con una.',
					revisar: m => ninguno(fueraDeLimites(m))
				},
				{ texto: 'Un nodo con hijos tiene un hijo más que claves.', revisar: m => ninguno(m.nodos().filter(n => n.hijos.length > 0 && n.hijos.length !== n.claves.length + 1)) },
				{ texto: 'Todas las hojas están al mismo nivel.', revisar: m => ninguno(hojasDesniveladas(m)) },
				{ texto: 'Leídas de izquierda a derecha, las claves salen en orden.', revisar: m => ninguno(m.enOrden().filter((c, i, todas) => i > 0 && todas[i - 1].v >= c.v)) }
			],
			escenarios: [
				{
					titulo: 'Una hoja llena se divide', texto: 'Entra el 45 donde ya no cabe nadie más. La clave del medio sube y aparece un nodo nuevo.',
					preparar: insertar(10, 20, 30, 40, 50, 60, 70), mostrar: insertar(45), muestra: ['insertar.desborda', 'dividir.mediana', 'dividir.sube']
				},
				{
					titulo: 'La división llega a la raíz', texto: 'La hoja está llena y su padre también: el árbol acaba ganando un nivel.', parametros: { orden: 4 },
					preparar: insertar(10, 20, 30, 40, 50, 60, 70, 80, 90), mostrar: insertar(85), muestra: ['dividir.dosCentros', 'dividir.sigue', 'dividir.raiz']
				},
				{
					titulo: 'Eliminar con un préstamo', texto: 'Una hoja se queda corta y su hermano tiene de sobra. La clave da la vuelta por el padre.',
					preparar: insertar(10, 20, 30, 40, 50, 60, 70, 80, 15), mostrar: eliminar(50), muestra: ['quitar.falta', 'prestar.izquierda', 'prestar.gira']
				},
				{
					titulo: 'Eliminar uniendo nodos', texto: 'Nadie puede prestar. Dos nodos se unen, el problema sube y el árbol pierde un nivel.', parametros: { orden: 3 },
					preparar: insertar(10, 20, 30, 40, 50, 60, 70), mostrar: eliminar(70), muestra: ['fusion.une', 'padre.falta', 'padre.raizVacia']
				},
				{
					titulo: 'Eliminar una clave que separa ramas', texto: 'La raíz no puede perder su clave sin más: otra tiene que ocupar su sitio.', parametros: { orden: 3 },
					preparar: insertar(10, 20, 30, 40, 50, 60, 70, 35), mostrar: eliminar(40), muestra: ['eliminar.interna', 'relevo.baja', 'relevo.sube', 'relevo.basta']
				},
				{
					titulo: 'Veinte claves, dos lecturas', texto: 'Con seis hijos por nodo, el árbol queda tan bajo que casi no hay que ir al disco.', parametros: { orden: 6 }, ajustes: { vista: 'disco' },
					preparar: insertar(85, 80, 29, 76, 20, 50, 95, 66, 15, 71, 62, 44, 5, 57, 36, 23, 40, 8, 90, 12),
					mostrar: [['buscar', { valor: 62 }], ['buscar', { valor: 30 }]], muestra: ['bajar.medio', 'buscar.si', 'buscar.no']
				}
			],
			retos: [
				{
					titulo: 'Un nivel más', texto: 'Con una sola inserción, haz que el árbol gane un nivel.', parametros: { orden: 3 }, preparar: insertar(10, 30, 60, 70, 80, 50), limite: 1,
					pista: 'La raíz ya está llena. Busca la única hoja que no admite otra clave.', solucion: insertar(55), logrado: ({ claves }) => claves.includes('dividir.raiz')
				},
				{
					titulo: 'Cambiar de padre', texto: 'Con un solo borrado, haz que un nodo entero pase a colgar de otro.', parametros: { orden: 3 }, preparar: insertar(10, 20, 30, 40, 50, 60, 70, 80, 90), limite: 1,
					pista: 'El préstamo tiene que ocurrir en el nivel del medio. ¿Qué rama se quedará corta?', solucion: eliminar(10), logrado: ({ claves }) => claves.includes('prestar.giraConHijo')
				}
			],
			casosLimite: [
				[['buscar', { valor: 1 }], ['eliminar', { valor: 1 }], ['recorrer', {}], ...insertar(5, 5), ['recorrer', {}], ...eliminar(4, 5), ['vaciar', {}]],
				[...insertar(...hasta(MAXIMO_CLAVES + 1)), ['recorrer', {}], ...eliminar(...hasta(MAXIMO_CLAVES))],
				[...insertar(...hasta(MAXIMO_CLAVES).reverse()), ...eliminar(...hasta(MAXIMO_CLAVES).reverse())]
			]
		}
	}
});
