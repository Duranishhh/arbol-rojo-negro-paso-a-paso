import { definir, texto, opcion, elemento } from '../../../nucleo/definir.js';
import { EJEMPLOS } from './arboles.js';
import { Preorden, Inorden, Postorden, PorNiveles, Contorno } from './modelo.js';
import { dibujarConPila, dibujarConCola, dibujarContorno } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

// ---- Operaciones --------------------------------------------------------------

/** El primer nombre sin usar: otra letra o, si el árbol es de números, otro número. */
function nombreLibre(m, azar) {
	const usados = new Set(m.nodos().map(n => n.v));
	const deNumeros = usados.size > 0 && [...usados].every(v => /^\d+$/.test(v));
	const libres = (deNumeros ? Array.from({ length: 99 }, (_, i) => String(i + 1)) : [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']).filter(v => !usados.has(v));
	return deNumeros ? azar.elegir(libres) : libres[0];
}

const SIN_ARBOL = [['raíz', 'Nadie: será la raíz']];
const nodosDe = m => m.nodos().map(n => [n.id, n.v]);

const recorrer = { titulo: 'Recorrer', principal: true, ayuda: 'Pasa por todos los nodos del árbol' };
const conPila = { titulo: 'Sin recursión', ayuda: 'El mismo recorrido llevando la pila a mano' };
const retocar = {
	colgar: {
		titulo: 'Colgar un nodo',
		campos: [
			texto('nombre', 'Nombre', { largo: 3, patron: /^[\p{L}\d+×÷−]+$/u, ayuda: 'usa letras o números, sin espacios.', proponer: nombreLibre }),
			elemento('padre', 'Cuelga de', m => (m.raiz ? nodosDe(m) : SIN_ARBOL)),
			opcion('lado', 'Por la', [['izq', 'izquierda'], ['der', 'derecha']])
		],
		ayuda: 'Añade un nodo donde quieras. También puedes tocar el que será su padre.'
	},
	quitar: { titulo: 'Quitar', campos: [elemento('nodo', 'Nodo', nodosDe)], ayuda: 'Se va con todo lo que cuelga de él.', frecuencia: 1 }
};

const colgar = (nombre, padre, lado) => ['colgar', { nombre, padre, lado }];
const quitar = nodo => ['quitar', { nodo }];
const RECORRER = [['recorrer', {}]];
const CON_PILA = [['conPila', {}]];
const RODEAR = [['rodear', {}]];

// ---- Reglas -------------------------------------------------------------------

/**
 * Culpables de no respetar el orden: los que salen antes que alguno de los que
 * tienen delante. delante(m, n) devuelve los que deben salir antes que n.
 */
const enOrden = (texto, delante, salida = m => m.salida) => ({
	texto,
	revisar: m => {
		const puesto = new Map(salida(m).map((s, i) => [s.v, i]));
		const mal = m.nodos().filter(n => puesto.has(n.v) && delante(m, n).some(d => !(puesto.get(d.v) < puesto.get(n.v))));
		return mal.length === 0 || mal;
	}
});

const padreDe = (m, n) => m.nodos().filter(p => p.izq === n || p.der === n);
const cadaPadreAntes = 'Nadie sale antes que su padre.';
const cadaHijoAntes = 'Nadie sale antes que sus hijos.';
const hijosDe = (m, n) => [n.izq, n.der].filter(Boolean);

const unaVez = { texto: 'Cada nodo sale una sola vez.', revisar: m => new Set(m.salida.map(s => s.v)).size === m.salida.length };
const pilaCorta = { texto: 'En la pila nunca hay más nodos que niveles tiene el árbol.', revisar: m => m.pila.length <= m.altura() };

/** Lo que tiene que haber salido antes que n en inorden: su izquierda y, si n está en una derecha, el padre. */
const antesEnInorden = (m, n) => [...m.nodos(n.izq), ...m.nodos().filter(p => m.nodos(p.der).includes(n))];

// ---- Variantes ----------------------------------------------------------------

const conArbol = inicial => ({ ejemplo: { titulo: 'Árbol', opciones: Object.entries(EJEMPLOS).map(([id, e]) => [id, e.titulo]), inicial } });

const casosLimite = [
	[quitar('C'), quitar('A'), ...RECORRER, ...CON_PILA, colgar('Z', 'raíz', 'izq'), ...RECORRER, ...CON_PILA, quitar('Z')],
	[colgar('B', 'A', 'izq'), colgar('X', 'A', 'izq'), colgar('X', 'Q', 'izq'), quitar('Q'), ...RECORRER],
	[colgar('H', 'G', 'der'), colgar('I', 'H', 'izq'), colgar('J', 'I', 'der'), ...RECORRER, ...CON_PILA],
	[...'HIJKLMNOP'].map((letra, i, todas) => colgar(letra, i < 2 ? 'D' : i < 4 ? 'F' : todas[i - 4], i % 2 ? 'der' : 'izq'))
];
const sinConPila = casos => casos.map(acciones => acciones.filter(([nombre]) => nombre !== 'conPila'));
const queRodean = casos => sinConPila(casos).map(acciones => acciones.map(a => (a[0] === 'recorrer' ? RODEAR[0] : a)));

const enProfundidad = { dibujar: dibujarConPila, parametros: conArbol('letras'), operaciones: { recorrer, conPila, ...retocar }, casosLimite };

const ultimoEs = nombre => ({ modelo, claves }) => modelo.salida.at(-1)?.v === nombre && claves.some(c => c.endsWith('fin'));
const primeroNuevo = ({ modelo, operaciones }) => operaciones.at(-1) !== 'colgar' && modelo.salida.length > 7 && ![...'ABCDEFG'].includes(modelo.salida[0].v);

export default definir({
	id: 'recorridos',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'frontera', 'visitado', 'borrar'],
	variantes: {
		preorden: {
			...enProfundidad,
			titulo: 'Preorden',
			resumen: 'Cada nodo se visita nada más llegar, antes que todo lo que cuelga de él.',
			modelo: Preorden,
			reglas: [enOrden(cadaPadreAntes, padreDe), unaVez, pilaCorta],
			escenarios: [
				{ titulo: 'Primero el nodo, luego sus ramas', texto: 'La raíz sale la primera y cada padre va delante de sus hijos.', mostrar: RECORRER, muestra: ['pre.visita', 'pre.izq', 'pre.soloDer', 'volver.hoja'] },
				{ titulo: 'Sin recursión, con una pila propia', texto: 'El hijo derecho se apila antes para que el izquierdo salga primero.', mostrar: CON_PILA, muestra: ['pre.pila.der', 'pre.pila.izq', 'pila.fin'] },
				{ titulo: 'Una cuenta con el signo delante', texto: 'Al recorrer así una cuenta, cada signo sale antes que sus números. Se llama notación prefija.', parametros: { ejemplo: 'expresion' }, mostrar: RECORRER, muestra: ['pre.fin'] },
				{ titulo: 'La pila más larga posible', texto: 'Si el árbol parece una lista, todos los nodos acaban esperando a la vez.', parametros: { ejemplo: 'cadena' }, mostrar: RECORRER, muestra: ['volver.sinDer'] }
			],
			retos: [
				{
					titulo: 'Que cierre la lista', texto: 'Cuelga un nodo X de forma que salga el último en preorden y compruébalo.', limite: 2,
					pista: 'El último es lo más bajo de la rama derecha.', solucion: [colgar('X', 'F', 'der'), ...RECORRER], logrado: ultimoEs('X')
				}
			]
		},
		inorden: {
			...enProfundidad,
			titulo: 'Inorden',
			resumen: 'Cada nodo se visita entre su izquierda y su derecha.',
			modelo: Inorden,
			reglas: [enOrden('Cada nodo sale después de su izquierda y antes de su derecha.', antesEnInorden), unaVez, pilaCorta],
			escenarios: [
				{ titulo: 'Primero la izquierda, luego el nodo', texto: 'Se llega antes a la raíz, pero sale en medio de la lista.', mostrar: RECORRER, muestra: ['in.izq', 'in.visita.sinIzq', 'in.visita', 'in.soloDer'] },
				{ titulo: 'Un árbol de búsqueda sale ordenado', texto: 'Los menores están a la izquierda y los mayores a la derecha: el inorden los devuelve de menor a mayor.', parametros: { ejemplo: 'busqueda' }, mostrar: RECORRER, muestra: ['in.fin'] },
				{ titulo: 'Una cuenta como se escribe', texto: 'Sale cada signo entre sus dos números. Solo se pierden los paréntesis.', parametros: { ejemplo: 'expresion' }, mostrar: RECORRER, muestra: ['in.der'] },
				{ titulo: 'Sin recursión, con una pila propia', texto: 'Se baja apilando por la izquierda; al tocar fondo, se saca uno y se mira a su derecha.', mostrar: CON_PILA, muestra: ['in.pila.baja', 'in.pila.sale', 'in.pila.sinDer', 'in.pila.der'] }
			],
			retos: [
				{
					titulo: 'El primero de todos', texto: 'Cuelga un nodo nuevo que salga el primero en inorden y compruébalo.', limite: 2,
					pista: 'Sigue siempre hacia la izquierda, hasta donde ya no se pueda.', solucion: [colgar('X', 'D', 'izq'), ...RECORRER], logrado: primeroNuevo
				}
			]
		},
		postorden: {
			...enProfundidad,
			titulo: 'Postorden',
			resumen: 'Cada nodo se visita el último, cuando ya ha salido todo lo que cuelga de él.',
			modelo: Postorden,
			reglas: [enOrden(cadaHijoAntes, hijosDe), unaVez, pilaCorta],
			escenarios: [
				{ titulo: 'Los hijos antes que el padre', texto: 'Las hojas salen pronto y la raíz cierra la lista.', mostrar: RECORRER, muestra: ['post.izq', 'post.der', 'post.visita.hoja', 'post.visita'] },
				{ titulo: 'Una cuenta lista para calcular', texto: 'Cada signo sale justo después de sus dos números: así la resuelve una calculadora con una pila.', parametros: { ejemplo: 'expresion' }, mostrar: RECORRER, muestra: ['post.fin'] },
				{ titulo: 'Sin recursión, con una pila propia', texto: 'El más delicado: antes de sacar un nodo hay que saber si ya se ha pasado por su derecha.', mostrar: CON_PILA, muestra: ['post.pila.der', 'post.pila.sale', 'post.pila.sinDer'] },
				{ titulo: 'Del fondo hacia arriba', texto: 'En un árbol que parece una lista, el postorden la lee al revés.', parametros: { ejemplo: 'cadena' }, mostrar: RECORRER, muestra: ['post.visita'] }
			],
			retos: [
				{
					titulo: 'Adelantar a D', texto: 'D sale el primero en postorden. Cuelga un nodo nuevo que salga antes que él y compruébalo.', limite: 2,
					pista: 'En postorden, los hijos van siempre delante.', solucion: [colgar('X', 'D', 'der'), ...RECORRER], logrado: primeroNuevo
				}
			]
		},
		niveles: {
			titulo: 'Por niveles',
			resumen: 'De arriba abajo y de izquierda a derecha, con una cola en lugar de una pila.',
			modelo: PorNiveles,
			dibujar: dibujarConCola,
			parametros: conArbol('letras'),
			operaciones: { recorrer, ...retocar },
			reglas: [
				{
					texto: 'Nadie sale antes que alguien de más arriba.',
					revisar: m => {
						const niveles = m.salida.map(s => m.nivelDe(m.buscar(s.v)));
						return niveles.every((k, i) => i === 0 || k >= niveles[i - 1]);
					}
				},
				{
					texto: 'En la cola solo hay nodos de un nivel o de dos seguidos.',
					revisar: m => {
						const niveles = m.cola.map(c => m.nivelDe(m.buscar(c.de)));
						return niveles.length === 0 || Math.max(...niveles) - Math.min(...niveles) <= 1;
					}
				},
				unaVez
			],
			costes: [
				{ operacion: 'Recorrerlo entero', medio: 'n', peor: 'n', porque: 'Cada nodo entra en la cola una vez y sale una vez.' },
				{ operacion: 'Memoria de la cola', mejor: '1', medio: 'n', peor: 'n', porque: 'Al acabar un nivel, guarda entero el siguiente. En un árbol lleno, el último nivel tiene la mitad de los nodos.' }
			],
			escenarios: [
				{ titulo: 'Como se lee un texto', texto: 'Una cola reparte los turnos: el primero que se descubre es el primero que sale.', mostrar: RECORRER, muestra: ['niv.sale', 'niv.izq', 'niv.der', 'niv.nivel'] },
				{ titulo: 'La cola más larga', texto: 'En un árbol lleno, el último nivel tiene la mitad de los nodos y todos esperan a la vez.', parametros: { ejemplo: 'perfecto' }, mostrar: RECORRER, muestra: ['niv.nivel', 'niv.fin'] },
				{ titulo: 'Una cola casi vacía', texto: 'Si cada nivel tiene un solo nodo, nunca hay más de uno esperando. A la pila de llamadas le pasa lo contrario: los guarda todos.', parametros: { ejemplo: 'cadena' }, mostrar: RECORRER, muestra: ['niv.fin'] }
			],
			retos: [
				{
					titulo: 'Cuatro en la cola', texto: 'Con un solo cambio, consigue que lleguen a coincidir cuatro nodos en la cola.', limite: 2,
					pista: 'Mira a qué nivel le falta un nodo para tener cuatro.', solucion: [colgar('X', 'C', 'izq'), ...RECORRER], logrado: ({ modelo, claves }) => modelo.maximo >= 4 && claves.includes('niv.fin')
				}
			],
			casosLimite: sinConPila(casosLimite)
		},
		contorno: {
			titulo: 'Los tres a la vez',
			resumen: 'Un trazo rodea el árbol y toca cada nodo tres veces: una para cada recorrido en profundidad.',
			modelo: Contorno,
			estados: ['activo', 'nuevo', 'visitado', 'borrar'],
			dibujar: dibujarContorno,
			parametros: conArbol('letras'),
			contadores: { toques: 'Toques' },
			leyenda: { activo: 'El trazo y el nodo que toca' },
			operaciones: { rodear: { titulo: 'Rodear el árbol', principal: true, ayuda: 'Da una vuelta y llena las tres listas' }, ...retocar },
			reglas: [
				enOrden('En preorden, nadie sale antes que su padre.', padreDe, m => m.listas.pre),
				enOrden('En inorden, cada nodo sale entre su izquierda y su derecha.', antesEnInorden, m => m.listas.in),
				enOrden('En postorden, nadie sale antes que sus hijos.', hijosDe, m => m.listas.post)
			],
			costes: [{ operacion: 'Dar la vuelta entera', medio: 'n', peor: 'n', porque: 'Cada nodo se toca exactamente tres veces.' }],
			escenarios: [
				{ titulo: 'Una vuelta, tres recorridos', texto: 'El camino es el mismo para los tres. Solo cambia en qué toque se visita cada nodo.', mostrar: RODEAR, muestra: ['vuelta.izq', 'vuelta.abajo', 'vuelta.der', 'vuelta.fin'] },
				{ titulo: 'La misma cuenta de tres maneras', texto: 'Con el signo delante, en medio o detrás de sus números.', parametros: { ejemplo: 'expresion' }, mostrar: RODEAR, muestra: ['vuelta.fin'] },
				{ titulo: 'Dos iguales y una al revés', texto: 'Si todo cuelga a la izquierda, el inorden y el postorden coinciden, y el preorden sale del revés.', parametros: { ejemplo: 'cadena' }, mostrar: RODEAR, muestra: ['vuelta.fin'] }
			],
			retos: [
				{
					titulo: 'Dos listas iguales', texto: 'Con un solo cambio, consigue que el preorden y el inorden salgan iguales con al menos tres nodos.', limite: 2,
					pista: 'Se separan en cuanto un nodo tiene algo a la izquierda.', solucion: [quitar('B'), ...RODEAR],
					logrado: ({ modelo }) => modelo.listas.post.length >= 3 && modelo.listas.pre.every((d, i) => d.v === modelo.listas.in[i].v)
				}
			],
			casosLimite: queRodean(casosLimite)
		}
	}
});
