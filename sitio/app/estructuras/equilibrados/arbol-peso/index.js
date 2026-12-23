import { definir, numero } from '../../../nucleo/definir.js';
import { insertar, operacionesArbol, reglaOrden, casosLimiteArbol, MAXIMO } from '../../_comun/arbol.js';
import { ArbolPeso } from './modelo.js';
import { dibujarAlLado, dibujarDebajo } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const eliminar = (...valores) => valores.map(valor => ['eliminar', { valor }]);
const porPuesto = puesto => ['porPuesto', { puesto }];

/** Regla que tienen que cumplir todos los nodos. Los tamaños se cuentan de verdad, sin fiarse de lo anotado. */
const cadaNodo = cumple => m => {
	const contar = n => m.nodos(n).length;
	const mal = m.nodos().filter(n => !cumple(n, contar(n.izq), contar(n.der)));
	return mal.length === 0 || mal;
};

const giros = claves => claves.filter(c => c.startsWith('giro.')).length;

export default definir({
	id: 'arbol-peso',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'borrar', 'encontrado', 'frontera', 'visitado', 'error'],
	leyenda: { frontera: 'Falta revisarlo', error: 'Una rama pesa demasiado', encontrado: 'Encontrado, o aquí se termina' },
	variantes: {
		clasico: {
			titulo: 'Con triple y doble',
			resumen: 'Cada nodo guarda cuántos hay en su rama. Si un lado pesa más del triple que el otro, se gira.',
			modelo: ArbolPeso,
			dibujar: dibujarAlLado,
			vistas: { alLado: { titulo: 'La balanza, al lado', dibujar: dibujarAlLado }, debajo: { titulo: 'La balanza, debajo', dibujar: dibujarDebajo } },
			vistaMovil: 'debajo',
			ajustes: { pesos: { titulo: 'Peso debajo de cada nodo', inicial: false } },
			contadores: { recuentos: 'Tamaños recalculados' },
			operaciones: {
				...operacionesArbol,
				porPuesto: {
					titulo: 'El del puesto…', ayuda: 'Qué valor ocupa ese puesto, contando desde el menor',
					campos: [numero('puesto', 'Puesto', { min: 1, max: MAXIMO, proponer: (m, azar) => azar.entre(1, Math.min(MAXIMO, m.tamano + 1)) })]
				}
			},
			reglas: [
				{ texto: 'Ninguna rama pesa más del triple que su hermana. El peso es el número de nodos más uno.', revisar: cadaNodo((n, izq, der) => izq + 1 <= 3 * (der + 1) && der + 1 <= 3 * (izq + 1)) },
				{ texto: 'El número junto a cada nodo es su tamaño: cuántos nodos hay en su rama, contándolo a él.', revisar: cadaNodo((n, izq, der) => n.tam === izq + der + 1) },
				reglaOrden
			],
			escenarios: [
				{ titulo: 'Pesa demasiado por fuera: un giro', texto: 'Al entrar el 50, una rama de 40 pesa cuatro veces lo que la otra. El límite es el triple.', preparar: insertar(30, 20, 40, 60, 80), mostrar: insertar(50), muestra: ['revisar.rompe.der', 'caso.uno', 'giro.unico.medio', 'arreglado.sigue'] },
				{ titulo: 'Pesa demasiado por dentro: dos giros', texto: 'Casi el mismo árbol, pero lo que más pesa cae por el medio. Con un giro, el problema solo cambiaría de lado.', preparar: insertar(30, 20, 40, 80, 60), mostrar: insertar(70), muestra: ['caso.dos', 'giro.primero.medio', 'giro.segundo'] },
				{ titulo: 'Valores en orden', texto: 'Con tres en fila un AVL ya habría girado. Aquí no hace falta hasta que llega el cuarto.', preparar: insertar(1, 2), mostrar: insertar(3, 4), muestra: ['revisar.raiz', 'revisar.rompe.der', 'arreglado.raiz'] },
				{ titulo: 'Eliminar un nodo con dos hijos', texto: 'El relevo sale del lado que más tiene. El hueco que deja obliga a dar dos giros.', preparar: insertar(80, 95, 65, 70, 10, 55, 50), mostrar: eliminar(80), muestra: ['eliminar.dosHijos.izq', 'eliminar.copia.izq', 'revisar.rompe.izq', 'caso.dos'] },
				{ titulo: 'Un arreglo no basta', texto: 'Entra el 50 y hay que girar en dos sitios. Por eso siempre se revisa hasta la raíz.', preparar: insertar(20, 65, 5, 10, 75, 30, 95, 90, 45, 35, 70), mostrar: insertar(50), muestra: ['arreglado.sigue', 'arreglado.raiz'] },
				{ titulo: 'Quién ocupa el puesto 7', texto: 'Los tamaños, además de vigilar el equilibrio, dicen por dónde bajar sin comparar valores.', preparar: insertar(40, 20, 60, 10, 30, 50, 80, 70), mostrar: [porPuesto(7)], muestra: ['puesto.izq', 'puesto.der', 'puesto.es'] }
			],
			retos: [
				{
					titulo: 'Dos giros a la primera', texto: 'Con cuatro inserciones, haz que hagan falta dos giros.', limite: 4,
					pista: 'Con tres valores nunca se gira. Cuelga los dos últimos por dentro.', solucion: insertar(10, 40, 20, 30), logrado: ({ claves }) => claves.includes('caso.dos')
				},
				{
					titulo: 'Donde un AVL no haría nada', texto: 'Inserta un solo valor que haga girar a la raíz. Sus dos ramas se llevarán un solo nivel, y un AVL lo dejaría estar.',
					preparar: insertar(25, 15, 65, 10, 20, 45, 85, 5, 35, 55, 75, 95, 30, 40, 50, 60, 70, 80, 90), limite: 1,
					pista: 'Mira los tamaños de sus dos hijos: a uno le falta un nodo para pasarse.', solucion: insertar(99), logrado: ({ claves }) => claves.includes('revisar.rompe.der') && giros(claves) === 1
				}
			],
			casosLimite: [
				...casosLimiteArbol,
				[...insertar(5, 8), ...eliminar(5, 8)],
				[...insertar(2, 1), ...eliminar(2)],
				[...insertar(40, 20, 60, 50), ...eliminar(20)],
				[...insertar(40, 20, 60, 30), ...eliminar(60)],
				[...insertar(7, 7, 7, 7, 7, 7, 7), ...eliminar(7, 7, 7)],
				[porPuesto(1), ...insertar(4), porPuesto(1), porPuesto(2)]
			]
		}
	}
});
