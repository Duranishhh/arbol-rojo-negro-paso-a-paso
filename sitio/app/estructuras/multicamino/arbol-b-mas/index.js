import { definir, numero, presente } from '../../../nucleo/definir.js';
import { ArbolBMas, esHoja } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const eliminar = (...valores) => valores.map(valor => ['eliminar', { valor }]);
const buscar = valor => ['buscar', { valor }];
const tramo = (desde, hasta) => ['tramo', { desde, hasta }];
const OCHO = [10, 20, 30, 40, 50, 60, 70, 80];
const hasta = n => Array.from({ length: n }, (_, i) => i + 1);

/** true, o la lista de los que incumplen. */
const ninguno = mal => mal.length === 0 || mal;

const fueraDeLimites = m => m.nodos().filter(n => n.claves.length > m.maximo || n.claves.length < (n === m.raiz ? 1 : m.minimoDe(n)));

/** Señales con algo igual o mayor a su izquierda, o algo menor a su derecha. */
function senalesMalPuestas(m) {
	const datos = nodo => (esHoja(nodo) ? nodo.claves.map(c => c.v) : nodo.hijos.flatMap(datos));
	return m.nodos().filter(n => !esHoja(n)).flatMap(n => n.claves.filter((s, i) => datos(n.hijos[i]).some(v => v >= s.v) || datos(n.hijos[i + 1]).some(v => v < s.v)));
}

/** ¿Se lee todo, y en orden, siguiendo los enlaces desde la primera hoja? */
function filaCompleta(m) {
	const leidas = m.porEnlaces().flatMap(h => h.claves.map(c => c.v));
	return leidas.length === m.valores().length && leidas.every((v, i) => i === 0 || leidas[i - 1] < v);
}

/** Hojas que no están al nivel de la primera. */
function hojasDesniveladas(m) {
	const niveles = (nodo, k) => (esHoja(nodo) ? [[nodo, k]] : nodo.hijos.flatMap(h => niveles(h, k + 1)));
	const todas = m.raiz ? niveles(m.raiz, 1) : [];
	return todas.filter(([, k]) => k !== todas[0][1]).map(([hoja]) => hoja);
}

export default definir({
	id: 'arbol-b-mas',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'visitado', 'error'],
	variantes: {
		clasico: {
			titulo: 'Clásico',
			resumen: 'Datos en las hojas, hojas enlazadas y señales arriba.',
			modelo: ArbolBMas,
			dibujar,
			parametros: { orden: { titulo: 'Orden', opciones: [3, 4, 5, 6].map(m => [m, `${m}: hasta ${m} hijos`]), inicial: 4 } },
			ajustes: { huecos: { titulo: 'Mostrar sitio libre', inicial: true } },
			contadores: { prestamos: 'Préstamos' },
			operaciones: {
				insertar: { titulo: 'Insertar', principal: true, campos: [numero('valor', 'Clave')] },
				buscar: { titulo: 'Buscar', campos: [presente(m => m.valores(), { titulo: 'Clave' })] },
				eliminar: { titulo: 'Eliminar', campos: [presente(m => m.valores(), { titulo: 'Clave' })], frecuencia: 8 },
				tramo: {
					titulo: 'Leer un tramo', ayuda: 'Saca todas las claves entre dos números, los dos incluidos',
					campos: [numero('desde', 'Desde'), numero('hasta', 'Hasta')],
					proponer: (m, azar) => {
						const desde = azar.entre(1, 60);
						return { desde, hasta: desde + azar.entre(0, 40) };
					}
				},
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{ texto: 'A la izquierda de cada señal todo es menor; a su derecha, igual o mayor.', revisar: m => ninguno(senalesMalPuestas(m)) },
				{ texto: 'Siguiendo los enlaces, de hoja en hoja, se leen todas las claves en orden.', revisar: filaCompleta },
				{ texto: 'Todo nodo tiene entre su mínimo y el máximo de claves. A la raíz le basta con una.', revisar: m => ninguno(fueraDeLimites(m)) },
				{ texto: 'Todas las hojas están al mismo nivel.', revisar: m => ninguno(hojasDesniveladas(m)) }
			],
			escenarios: [
				{
					titulo: 'Abajo se copia, arriba se sube', texto: 'Una hoja llena se divide y su padre también. Fíjate en qué pasa cada vez con la clave que sube.',
					preparar: insertar(...OCHO, 45), mostrar: insertar(35), muestra: ['hoja.parte', 'hoja.enlaza', 'copia.desborda', 'senales.medio', 'sube.raiz']
				},
				{
					titulo: 'Un tramo, de hoja en hoja', texto: 'Primero se busca el 50, que también aparece arriba. Después se lee todo lo que hay entre 33 y 65 bajando una sola vez.',
					preparar: insertar(...OCHO, 45, 35), mostrar: [buscar(50), tramo(33, 65)], muestra: ['bajar.igual', 'buscar.si', 'tramo.empieza', 'tramo.sigue', 'tramo.fin']
				},
				{
					titulo: 'Una señal que se queda sin dato', texto: 'Se elimina el 30, pero arriba sigue habiendo un 30. ¿Qué pasa si después alguien lo busca?',
					preparar: insertar(...OCHO, 45), mostrar: [...eliminar(30), buscar(30)], muestra: ['eliminar.quedaSenal', 'bajar.igual', 'buscar.soloSenal']
				},
				{
					titulo: 'Una hoja presta a su hermana', texto: 'La clave prestada pasa directamente de hoja a hoja. Lo que hay que corregir es la señal.',
					preparar: insertar(...OCHO, 45), mostrar: eliminar(60), muestra: ['quitar.falta', 'prestar.izquierda', 'prestar.pasa', 'prestar.senal']
				},
				{
					titulo: 'Abajo se tira, arriba se baja', texto: 'Dos hojas se unen y después dos nodos de señales. El árbol pierde un nivel.',
					preparar: [...insertar(...OCHO, 45, 35), ...eliminar(45, 40)], mostrar: eliminar(80), muestra: ['unir.pasan', 'unir.tira', 'padre.falta', 'juntar.baja', 'padre.raizVacia']
				},
				{
					titulo: 'El ejemplo de los libros', texto: 'Un clásico de los cursos de bases de datos: entra el 8 y salen el 19, el 20 y el 24. Aparecen casi todos los casos.', parametros: { orden: 5 },
					preparar: [...insertar(24, 16, 17, 38, 14, 13, 33, 20, 22, 19, 7, 3, 30, 27, 5, 29, 2, 34), ...eliminar(13, 17, 30), ...insertar(39)],
					mostrar: [...insertar(8), ...eliminar(19, 20, 24)], muestra: ['copia.desborda', 'sube.raiz', 'quitar.basta', 'prestar.derecha', 'unir.tira', 'juntar.baja']
				}
			],
			retos: [
				{
					titulo: 'Tres hojas, dos claves', texto: 'Lee un tramo que obligue a pasar por tres hojas y que, aun así, saque solo dos claves.', preparar: insertar(...OCHO), limite: 1,
					pista: 'La hoja de en medio saldrá entera. Las otras dos habrá que leerlas para nada.', solucion: [tramo(25, 45)],
					logrado: ({ pasos, claves }) => claves.filter(c => c === 'tramo.sigue' || c === 'tramo.sePasa').length === 2 && pasos.at(-1).datos.n?.texto === '2'
				},
				{
					titulo: 'Tres divisiones de un golpe', texto: 'Con una sola inserción, haz que se divida un nodo en cada nivel.', parametros: { orden: 3 }, preparar: insertar(...OCHO), limite: 1,
					pista: 'Busca el camino en el que todo está lleno, desde la raíz hasta la hoja.', solucion: insertar(90), logrado: ({ claves }) => claves.includes('sube.desborda')
				}
			],
			casosLimite: [
				[buscar(1), tramo(1, 9), ...eliminar(1), ...insertar(5, 5), tramo(1, 9), tramo(6, 9), tramo(1, 4), tramo(9, 1), ...eliminar(4, 5), ['vaciar', {}]],
				[...insertar(...hasta(17)), tramo(1, 16), ...eliminar(...hasta(16))],
				[...insertar(...hasta(16).reverse()), ...eliminar(...hasta(16).reverse())]
			]
		}
	}
});
