import { definir, elemento } from '../../../nucleo/definir.js';
import { BusquedaRapida, UnionRapida, PorTamano, Comprimida } from './modelo.js';
import { dibujarCajasYArreglo, dibujarArbolesYArreglo, dibujarSoloArboles } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const unir = (...parejas) => parejas.map(([a, b]) => ['unir', { a: String(a), b: String(b) }]);
const buscar = (...xs) => xs.map(x => ['buscar', { x: String(x) }]);
const juntos = (a, b) => ['juntos', { a: String(a), b: String(b) }];

const cual = (nombre, titulo) => elemento(nombre, titulo, m => m.elementos.map(e => [e.id, e.id]));

const comun = {
	parametros: { elementos: { titulo: 'Elementos', min: 4, max: 12, inicial: 8 } },
	operaciones: {
		unir: { titulo: 'Unir', principal: true, campos: [cual('a', 'El grupo de'), cual('b', 'Con el de')], ayuda: 'Junta los grupos enteros de los dos elementos. También puedes tocarlos.' },
		juntos: { titulo: '¿Están juntos?', campos: [cual('a', 'Elemento'), cual('b', 'Otro elemento')], ayuda: 'Pregunta si los dos están en el mismo grupo.' },
		buscar: { titulo: 'Buscar su grupo', campos: [cual('x', 'Elemento')], ayuda: 'No busca un valor: dice quién representa al grupo de un elemento.' },
		agregar: { titulo: 'Añadir elemento', ayuda: 'Entra uno nuevo, solo en su grupo.', frecuencia: 1 },
		reiniciar: { titulo: 'Separar todos', ayuda: 'Vuelve al principio, con cada elemento por su lado.', frecuencia: 1 }
	},
	casosLimite: [
		[...unir([0, 0], [0, 1], [0, 1]), ...buscar(0, 40), juntos(0, 1), juntos(2, 2), juntos(0, 3), ['reiniciar', {}], juntos(0, 1)],
		[...Array.from({ length: 5 }, () => ['agregar', {}]), ...unir([11, 0], [0, 11])],
		unir([0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [0, 7])
	]
};

// ---- Reglas ---------------------------------------------------------------------

const deTodos = cumple => m => {
	const mal = m.elementos.filter(e => !cumple(m, e));
	return mal.length === 0 || mal;
};

const numeroDeUnMiembro = {
	texto: 'El número de un grupo es el de uno de sus miembros, que lo tiene escrito en su propia casilla.',
	revisar: deTodos((m, e) => m.escrito(m.escrito(e)) === m.escrito(e))
};
const tantosNumeros = {
	texto: 'Hay tantos grupos como números distintos escritos en las casillas.',
	revisar: m => {
		const distintos = new Set(m.casillas.map(c => c.v));
		// Los grupos no se vuelven a contar hasta acabar el repaso, aunque el viejo ya no salga.
		const porRestar = m.cambio && !distintos.has(m.cambio.viejo) ? 1 : 0;
		return distintos.size === m.grupos - porRestar;
	}
};
const sinVueltas = {
	texto: 'Subiendo de padre en padre se llega siempre a una raíz: nadie da vueltas.',
	revisar: deTodos((m, e) => {
		let actual = e;
		for (let i = 0; i < m.elementos.length && !m.esRaiz(actual); i++) {
			actual = m.escrito(actual);
		}
		return m.esRaiz(actual);
	})
};
const tantasRaices = { texto: 'Hay tantos grupos como raíces.', revisar: m => m.elementos.filter(e => m.esRaiz(e)).length === m.grupos };
const tamanoExacto = {
	texto: 'El tamaño que guarda cada raíz es el número de elementos de su árbol.',
	revisar: m => {
		const mal = m.conjuntos().filter(({ jefe, miembros }) => m.tamanos[jefe.v].v !== miembros.length);
		return mal.length === 0 || mal.map(c => c.jefe);
	}
};
const pocosSaltos = {
	texto: 'Nadie queda lejos: a 2 saltos de la raíz solo se puede estar en grupos de 4 o más; a 3, en grupos de 8 o más.',
	revisar: m => {
		const mal = m.conjuntos().filter(({ miembros }) => miembros.some(e => 2 ** m.saltos(e) > miembros.length));
		return mal.length === 0 || mal.map(c => c.jefe);
	}
};

// ---- Costes ---------------------------------------------------------------------

const costes = (buscarUno, unirDos) => [
	{ operacion: 'Buscar el grupo o preguntar por dos', ...buscarUno },
	{ operacion: 'Unir dos grupos', ...unirDos },
	{ operacion: 'Añadir un elemento', medio: '1', peor: '1' }
];

const deArboles = {
	...comun,
	dibujar: dibujarArbolesYArreglo,
	vistas: { ambos: { titulo: 'Árboles y arreglo', dibujar: dibujarArbolesYArreglo }, arboles: { titulo: 'Solo los árboles', dibujar: dibujarSoloArboles } }
};

// Ocho elementos unidos por parejas iguales: el árbol más alto que se puede lograr por tamaño.
const TORNEO = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [4, 6], [0, 4]];
const EN_CADENA = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5]];

const todosEnUno = m => m.grupos === 1;
const masLejos = m => Math.max(...m.elementos.map(e => m.saltos(e)));

export default definir({
	id: 'conjuntos-disjuntos',
	textos,
	guia,
	leyenda: { encontrado: 'La raíz del grupo', visitado: 'Camino ya subido' },
	variantes: {
		busquedaRapida: {
			...comun,
			titulo: 'Búsqueda rápida',
			resumen: 'En cada casilla está escrito el número del grupo. Preguntar es inmediato; unir obliga a repasar el arreglo entero.',
			estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado', 'descartado'],
			leyenda: { encontrado: 'La respuesta', visitado: 'Casilla ya repasada', descartado: 'Se deja como está' },
			modelo: BusquedaRapida,
			dibujar: dibujarCajasYArreglo,
			contadores: { accesos: 'Casillas miradas o escritas' },
			costes: costes({ medio: '1', peor: '1', porque: 'Basta con mirar una casilla por elemento.' }, { medio: 'n', peor: 'n', porque: 'Siempre se repasan todas las casillas, aunque cambie una sola.' }),
			reglas: [numeroDeUnMiembro, tantosNumeros],
			escenarios: [
				{ titulo: 'Unir dos grupos', texto: 'Para que todo un grupo cambie de número hay que repasar las ocho casillas.', preparar: unir([2, 5], [7, 5], [3, 1]), mostrar: unir([7, 3]), muestra: ['grupo.apunta', 'grupo.dejan', 'grupo.cambia', 'grupo.fin'] },
				{ titulo: 'Preguntar es inmediato', texto: 'Dos miradas y ya se sabe si dos elementos están juntos.', preparar: unir([0, 4], [6, 4], [1, 2]), mostrar: [juntos(0, 6), juntos(1, 6)], muestra: ['grupo.juntos', 'grupo.separados'] },
				{ titulo: 'Ya estaban juntos', texto: 'Si los dos números coinciden, no hay nada que unir.', preparar: unir([1, 3], [3, 6]), mostrar: unir([1, 6]), muestra: ['grupo.yaJuntos'] },
				{ titulo: 'El orden importa', texto: 'Los que cambian de número son los del primero. Aquí es el grupo grande, y sale más caro.', preparar: unir([1, 0], [2, 0], [4, 0]), mostrar: unir([0, 6]), muestra: ['grupo.cambia', 'grupo.deja', 'grupo.fin'] }
			],
			retos: [
				{
					titulo: 'Una sola casilla', texto: 'Junta el grupo grande con el 7 cambiando el número de una sola casilla.', preparar: unir([0, 3], [1, 3], [5, 3], [6, 3]), limite: 1,
					pista: 'Los que cambian de número son los del primer elemento que elijas.', solucion: unir([7, 3]),
					logrado: ({ modelo, claves }) => claves.filter(c => c === 'grupo.cambia').length === 1 && modelo.escrito(modelo.elementos[7]) === modelo.escrito(modelo.elementos[3])
				}
			]
		},
		unionRapida: {
			...deArboles,
			titulo: 'Unión rápida',
			resumen: 'En cada casilla está el padre. Unir cambia una sola casilla, pero los árboles pueden salir muy altos.',
			estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado'],
			modelo: UnionRapida,
			contadores: { accesos: 'Casillas miradas o escritas' },
			costes: costes({ mejor: '1', peor: 'n', porque: 'Depende de lo lejos que esté la raíz. Si el árbol es una cadena, hay que recorrerla entera.' }, { mejor: '1', peor: 'n', porque: 'El enlace es un solo cambio. Lo que cuesta es encontrar antes las dos raíces.' }),
			reglas: [sinVueltas, tantasRaices],
			escenarios: [
				{ titulo: 'Unir dos árboles', texto: 'Se busca la raíz de cada uno y una pasa a señalar a la otra.', preparar: unir([3, 5], [6, 5], [1, 4], [4, 2]), mostrar: unir([6, 1]), muestra: ['subir.primero', 'subir.sigue', 'subir.raiz', 'raiz.cuelga'] },
				{ titulo: 'Una cadena larga', texto: 'Uniendo siempre el 0 con uno nuevo, el árbol crece hacia arriba y cada subida es más larga.', parametros: { elementos: 6 }, preparar: unir(...EN_CADENA.slice(0, 4)), mostrar: unir(EN_CADENA[4]), muestra: ['subir.sigue', 'subir.esRaiz', 'raiz.cuelga'] },
				{ titulo: '¿Están juntos?', texto: 'Dos elementos están en el mismo grupo si subiendo llegan a la misma raíz.', preparar: unir([0, 2], [7, 3], [2, 3], [5, 6]), mostrar: [juntos(0, 7), juntos(0, 5)], muestra: ['raiz.juntos', 'raiz.separados'] },
				{ titulo: 'Unir a dos que ya estaban juntos', texto: 'Las dos raíces son la misma: no se toca nada.', preparar: unir([4, 1], [1, 6], [2, 6]), mostrar: unir([4, 2]), muestra: ['raiz.yaJuntos'] }
			],
			retos: [
				{
					titulo: 'Lo peor posible', texto: 'Con cinco elementos, consigue que alguno quede a cuatro saltos de su raíz.', parametros: { elementos: 5 }, limite: 4,
					pista: 'La raíz del primero es la que se cuelga. Haz que siempre baje el árbol más alto.', solucion: unir([0, 1], [0, 2], [0, 3], [0, 4]), logrado: ({ modelo }) => masLejos(modelo) === 4
				},
				{
					titulo: 'Todos a un salto', texto: 'Junta los cinco elementos de forma que nadie esté a más de un salto de la raíz.', parametros: { elementos: 5 }, limite: 4,
					pista: 'Elige una raíz y no dejes que se cuelgue de nadie.', solucion: unir([1, 0], [2, 0], [3, 0], [4, 0]), logrado: ({ modelo }) => todosEnUno(modelo) && masLejos(modelo) === 1
				}
			]
		},
		porTamano: {
			...deArboles,
			titulo: 'Por tamaño',
			resumen: 'Cada raíz sabe cuántos elementos tiene su grupo, y siempre se cuelga la del más pequeño. Así ningún árbol sale alto.',
			estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado'],
			modelo: PorTamano,
			contadores: { accesos: 'Casillas miradas o escritas' },
			costes: costes({ mejor: '1', medio: 'log n', peor: 'log n', porque: 'Con ocho elementos, tres saltos como mucho; con un millón, diecinueve.' }, { mejor: '1', medio: 'log n', peor: 'log n', porque: 'Buscar las dos raíces, comparar dos números y cambiar un enlace.' }),
			reglas: [sinVueltas, tamanoExacto, pocosSaltos],
			escenarios: [
				{ titulo: 'El pequeño se cuelga del grande', texto: 'Se comparan los tamaños de las dos raíces antes de enlazar nada.', preparar: unir([0, 1], [0, 2], [3, 0], [5, 6]), mostrar: unir([1, 6]), muestra: ['tamano.compara', 'tamano.cuelga', 'tamano.suma'] },
				{ titulo: 'Adiós a la cadena', texto: 'Las mismas uniones que antes daban una cadena de seis dejan ahora a todos a un salto.', parametros: { elementos: 6 }, preparar: unir(...EN_CADENA.slice(0, 4)), mostrar: unir(EN_CADENA[4]), muestra: ['tamano.compara', 'tamano.cuelga'] },
				{ titulo: 'Lo más alto que puede salir', texto: 'El árbol más alto sale uniendo siempre grupos iguales. Aun así, para llegar a tres saltos hacen falta ocho elementos.', preparar: unir(...TORNEO.slice(0, 6)), mostrar: [...unir(TORNEO[6]), ...buscar(7)], muestra: ['tamano.empate', 'subir.sigue'] },
				{ titulo: 'Unir a dos que ya estaban juntos', texto: 'Ni siquiera se miran los tamaños: las dos raíces son la misma.', preparar: unir([2, 4], [6, 2]), mostrar: unir([4, 6]), muestra: ['raiz.yaJuntos'] }
			],
			retos: [
				{
					titulo: 'Tres saltos', texto: 'Los ocho elementos están por parejas. Con tres uniones, consigue que alguno quede a tres saltos de la raíz.', preparar: unir(...TORNEO.slice(0, 4)), limite: 3,
					pista: 'Para que alguien baje un nivel, su grupo no puede ser el más grande. Une siempre dos iguales.', solucion: unir(...TORNEO.slice(4)), logrado: ({ modelo }) => masLejos(modelo) === 3
				}
			]
		},
		comprimida: {
			...deArboles,
			titulo: 'Con compresión',
			resumen: 'Por tamaño y, además, cada búsqueda deja todo el camino señalando a la raíz. Cuanto más se usa, más plano queda.',
			estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'visitado'],
			modelo: Comprimida,
			contadores: { accesos: 'Casillas miradas o escritas' },
			costes: costes(
				{ mejor: '1', medio: 'α(n)', peor: 'log n', porque: 'Una búsqueda suelta puede tener que subir bastante, pero deja el camino arreglado para las siguientes. De media sale casi constante: α(n) no pasa de 4 con ninguna cantidad de datos real.' },
				{ mejor: '1', medio: 'α(n)', peor: 'log n', porque: 'Son dos búsquedas y un enlace.' }),
			reglas: [sinVueltas, tamanoExacto, pocosSaltos],
			escenarios: [
				{ titulo: 'Aplanar el camino', texto: 'El 7 está a tres saltos. Después de buscarlo, él y el 6 quedan a uno.', preparar: unir(...TORNEO), mostrar: buscar(7), muestra: ['subir.raiz', 'comprimir.inicio', 'comprimir.engancha'] },
				{ titulo: 'La segunda vez cuesta menos', texto: 'Se busca 7 dos veces: la primera sube tres saltos y la segunda, uno.', preparar: unir(...TORNEO), mostrar: buscar(7, 7), muestra: ['comprimir.engancha', 'subir.primero'] },
				{ titulo: 'Unir también aplana', texto: 'Para unir hay que buscar dos raíces, y cada búsqueda comprime su camino.', preparar: unir(...TORNEO.slice(0, 6)), mostrar: unir([3, 7]), muestra: ['comprimir.engancha', 'tamano.empate', 'tamano.suma'] },
				{ titulo: 'Preguntar también aplana', texto: 'Hasta una simple pregunta mejora el árbol para la próxima vez.', preparar: unir(...TORNEO), mostrar: [juntos(5, 3)], muestra: ['comprimir.engancha', 'raiz.juntos'] }
			],
			retos: [
				{
					titulo: 'Plano del todo', texto: 'Solo buscando, consigue que todos señalen directamente a la raíz. Tienes tres búsquedas.', preparar: unir(...TORNEO), limite: 3,
					pista: 'Busca a los que no tienen a nadie debajo y están más lejos.', solucion: buscar(7, 5, 3), logrado: ({ modelo, operaciones }) => operaciones.every(o => o === 'buscar') && masLejos(modelo) === 1
				}
			]
		}
	}
});
