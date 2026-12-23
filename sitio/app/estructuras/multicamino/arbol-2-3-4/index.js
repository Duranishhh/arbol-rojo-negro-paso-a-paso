import { definir, numero, presente } from '../../../nucleo/definir.js';
import { reglaClaves, reglaHojas, reglaOrden } from '../../_comun/multicamino.js';
import { Ascendente, MAXIMO_CLAVES } from './modelo.js';
import { Descendente } from './descendente.js';
import { dibujar, dibujarConRojoNegro } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...valores) => valores.map(valor => ['insertar', { valor }]);
const eliminar = (...valores) => valores.map(valor => ['eliminar', { valor }]);
const hasta = (n, paso = 1) => Array.from({ length: n }, (_, i) => (i + 1) * paso);
const conRojoNegro = { vista: 'comparado' };

const comun = {
	dibujar,
	vistas: {
		arbol: { titulo: 'Solo el árbol 2-3-4', dibujar },
		comparado: { titulo: 'Junto al rojo-negro', dibujar: dibujarConRojoNegro }
	},
	vistaMovil: 'arbol',
	contadores: { prestamos: 'Préstamos', fusiones: 'Uniones' },
	operaciones: {
		insertar: { titulo: 'Insertar', principal: true, campos: [numero('valor', 'Clave')] },
		buscar: { titulo: 'Buscar', campos: [presente(m => m.valores(), { titulo: 'Clave' })] },
		eliminar: { titulo: 'Eliminar', campos: [presente(m => m.valores(), { titulo: 'Clave' })], frecuencia: 8 },
		recorrer: { titulo: 'Recorrer en orden', ayuda: 'Saca todas las claves de menor a mayor' },
		vaciar: { titulo: 'Vaciar' }
	},
	reglas: [
		reglaClaves('Cada nodo tiene de una a tres claves y, si no es una hoja, un hijo más que claves.'),
		reglaHojas,
		reglaOrden
	],
	casosLimite: [
		[['buscar', { valor: 1 }], ['eliminar', { valor: 1 }], ['recorrer', {}], ...insertar(5, 5), ['recorrer', {}], ...eliminar(4, 5), ['vaciar', {}]],
		[...insertar(...hasta(MAXIMO_CLAVES + 1)), ['recorrer', {}], ...eliminar(...hasta(MAXIMO_CLAVES))],
		[...insertar(...hasta(MAXIMO_CLAVES).reverse()), ...eliminar(...hasta(MAXIMO_CLAVES).reverse())]
	]
};

const costesCon = (insertarPorque, eliminarPorque) => [
	{ operacion: 'Buscar', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Se visita un nodo por nivel. Con un millón de claves hay entre 10 y 19 niveles.' },
	{ operacion: 'Insertar', medio: 'log n', peor: 'log n', porque: insertarPorque },
	{ operacion: 'Eliminar', medio: 'log n', peor: 'log n', porque: eliminarPorque },
	{ operacion: 'Recorrer en orden', medio: 'n', peor: 'n' }
];

const ascendente = {
	...comun,
	titulo: 'De abajo arriba',
	resumen: 'Baja sin tocar nada. Si la hoja se pasa de claves, se arregla volviendo a subir.',
	modelo: Ascendente,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'visitado', 'error'],
	leyenda: { error: 'Rompe una regla por un momento' },
	costes: costesCon('Se baja hasta la hoja y, en el peor caso, se parte un nodo por nivel al volver.', 'Igual, pero uniendo nodos al volver. En cuanto un hermano presta, se acaba.'),
	escenarios: [
		{
			titulo: 'Una división que llega a la raíz', texto: 'El 95 llega a una hoja llena y la raíz también está llena. Se parten las dos y el árbol gana un nivel.',
			preparar: insertar(40, 20, 60, 10, 80, 70, 90, 30, 15, 85), mostrar: insertar(95), muestra: ['insertar.desborda', 'dividir.hoja', 'dividir.sigue', 'dividir.conHijos', 'dividir.raiz']
		},
		{
			titulo: 'Junto al árbol rojo-negro', texto: 'Cada inserción del rojo-negro tiene su explicación aquí: partir un nodo es cambiar colores, y recolocar sus claves es girar.', ajustes: conRojoNegro,
			preparar: insertar(40, 20, 60), mostrar: insertar(10, 5, 80, 70), muestra: ['dividir.raiz', 'insertar.cabe']
		},
		{
			titulo: 'Solo parte si no cabe', texto: 'La raíz está llena, pero el 90 cabe en su hoja y no se parte nada. En la otra variante, este mismo ejemplo acaba en un árbol distinto.',
			preparar: insertar(...hasta(8, 10)), mostrar: insertar(90), muestra: ['insertar.cabe']
		},
		{
			titulo: 'Eliminar con un préstamo', texto: 'Se va el 60 y su hoja queda vacía. El hermano tiene dos claves y ayuda, pero pasando por el padre.',
			preparar: insertar(40, 20, 60, 10), mostrar: eliminar(60), muestra: ['quitar.hueco', 'prestar.izquierda', 'prestar.gira']
		},
		{
			titulo: 'Eliminar uniendo nodos', texto: 'Nadie puede prestar: los nodos se unen, el hueco sube hasta la raíz y el árbol pierde un nivel.',
			preparar: [...insertar(...hasta(10, 10)), ...eliminar(100, 90)], mostrar: eliminar(10), muestra: ['fusion.une', 'padre.hueco', 'fusion.uneConHijos', 'padre.raiz', 'raiz.fuera']
		},
		{
			titulo: 'Eliminar la clave de la raíz', texto: 'Otra clave ocupa el sitio del 40 y deja un hueco en su hoja.',
			preparar: insertar(...hasta(10, 10)), mostrar: eliminar(40), muestra: ['eliminar.interna', 'relevo.baja', 'relevo.sube', 'padre.basta']
		}
	],
	retos: [
		{
			titulo: 'Tres niveles con diez claves', texto: 'Empieza con el árbol vacío y llega a tres niveles con solo diez inserciones.', limite: 10,
			pista: 'Hay que llenar la raíz gastando lo mínimo. Haz que las claves nuevas vayan siempre a la misma hoja.',
			solucion: insertar(...hasta(10, 10)), logrado: ({ modelo }) => modelo.altura() === 3
		},
		{
			titulo: 'Un nivel menos', texto: 'Con un solo borrado, haz que el árbol pierda un nivel.', preparar: [...insertar(...hasta(10, 10)), ...eliminar(100, 90)], limite: 1,
			pista: 'El hueco tiene que subir hasta la raíz. Busca una hoja, y un padre, cuyos hermanos no puedan prestar.', solucion: eliminar(30), logrado: ({ claves }) => claves.includes('raiz.fuera')
		}
	]
};

const descendente = {
	...comun,
	titulo: 'De arriba abajo',
	resumen: 'Arregla cada nodo antes de entrar en él, y así nunca tiene que volver a subir.',
	modelo: Descendente,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'visitado', 'frontera'],
	leyenda: { frontera: 'Hay que arreglarlo antes de entrar' },
	costes: costesCon('Una sola bajada. En el peor caso se parte un nodo por nivel.', 'Una sola bajada. En el peor caso se refuerza un nodo por nivel.'),
	escenarios: [
		{
			titulo: 'Partir antes de entrar', texto: 'De camino a su sitio, el 25 encuentra lleno el nodo en el que toca entrar. Se parte primero y luego se entra.',
			preparar: insertar(5, 10, 15, 20, 22, 24, 29), mostrar: insertar(25), muestra: ['abajo.lleno', 'abajo.sube', 'abajo.mitadDer', 'abajo.entra']
		},
		{
			titulo: 'Partir por si acaso', texto: 'La raíz está llena y se parte, aunque el 90 cabía en su hoja. Compara el resultado con el de la otra variante.',
			preparar: insertar(...hasta(8, 10)), mostrar: insertar(90), muestra: ['abajo.raizLlena', 'dividir.raiz', 'abajo.entra']
		},
		{
			titulo: 'Partir es cambiar colores', texto: 'Al partir la raíz, en el rojo-negro nadie se mueve. Al entrar el 85 en medio de dos claves, hacen falta dos giros.', ajustes: conRojoNegro,
			preparar: insertar(40, 20, 60, 10, 80, 70, 90, 30, 15), mostrar: insertar(85), muestra: ['abajo.raizLlena', 'dividir.raiz', 'abajo.entra']
		},
		{
			titulo: 'Eliminar reforzando al bajar', texto: 'El 60 está solo en su hoja. Antes de entrar en ella se le consigue otra clave, y al quitarlo ya no queda ningún hueco.',
			preparar: insertar(40, 20, 60, 10), mostrar: eliminar(60), muestra: ['refuerzo.izquierda', 'refuerzo.gira', 'abajo.quita']
		},
		{
			titulo: 'Eliminar y perder un nivel', texto: 'La raíz y sus dos hijos tienen una clave cada uno: los tres nodos se unen en uno solo.',
			preparar: insertar(...hasta(9, 10)), mostrar: eliminar(10), muestra: ['refuerzo.uneRaiz', 'refuerzo.une', 'abajo.quita']
		},
		{
			titulo: 'Eliminar una clave con hijos', texto: 'Primero el 40: la clave que va justo antes ocupa su sitio. Después el 20, cuyos dos hijos tienen una sola clave y se unen.',
			preparar: insertar(40, 20, 60, 10), mostrar: eliminar(40, 20), muestra: ['anterior.ver', 'abajo.releva', 'juntar.ver', 'juntar.uneRaiz']
		}
	],
	retos: [
		{
			titulo: 'Tres niveles con nueve claves', texto: 'Empieza con el árbol vacío y llega a tres niveles con solo nueve inserciones.', limite: 9,
			pista: 'La raíz se parte en cuanto se pasa por ella estando llena. Llénala haciendo que las claves nuevas vayan siempre a la misma hoja.',
			solucion: insertar(...hasta(9, 10)), logrado: ({ modelo }) => modelo.altura() === 3
		},
		{
			titulo: 'Cambiar sin quitar nada', texto: 'Elimina una clave que no esté en el árbol y consigue que, aun así, el árbol cambie de forma.', preparar: insertar(20, 40, 60, 80), limite: 1,
			pista: 'El camino hacia esa clave tiene que pasar por un nodo con una sola clave.', solucion: eliminar(10), logrado: ({ claves }) => claves.includes('abajo.noEsta')
		}
	],
	casosLimite: [
		...comun.casosLimite,
		[...insertar(10, 20, 30, 20)],
		[...insertar(10, 50, 80, 100, 110, 20, 60, 70, 40, 30, 90), ...eliminar(50)],
		[...insertar(110, 50, 100, 90, 40, 80, 60, 70, 20, 30, 10), ...eliminar(80)],
		[...insertar(10, 70, 50, 60, 40, 80, 30, 90, 20), ...eliminar(50)]
	]
};

export default definir({ id: 'arbol-2-3-4', textos, guia, variantes: { ascendente, descendente } });
