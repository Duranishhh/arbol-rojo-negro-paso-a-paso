import { definir } from '../../../nucleo/definir.js';
import { vertice, operacionesEditar, arrastrar } from '../../_comun/grafo.js';
import { EJEMPLOS, MAX_VERTICES } from './modelo.js';
import { GrafoMatriz } from './modelo-matriz.js';
import { GrafoListas } from './modelo-listas.js';
import { GrafoAristas } from './modelo-aristas.js';
import { GrafoIncidencia } from './modelo-incidencia.js';
import { GrafoCompacto } from './modelo-compacta.js';
import { dibujarMatriz, dibujarListas, dibujarAristas, dibujarIncidencia, dibujarCompacta, vistasDe } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const parametros = {
	ejemplo: { titulo: 'Grafo', opciones: Object.entries(EJEMPLOS).map(([id, e]) => [id, e.titulo]), inicial: 'seis' },
	dirigido: { titulo: 'Tipo', opciones: [[false, 'No dirigido'], [true, 'Dirigido']], inicial: false }
};

const operaciones = {
	listar: { titulo: 'Vecinos', principal: true, campos: [vertice('vertice', 'De')], ayuda: 'A quién se llega desde un vértice. También puedes tocarlo en el dibujo.' },
	preguntar: { titulo: '¿Hay arista?', principal: true, campos: [vertice('de', 'Desde'), vertice('a', 'Hasta')], ayuda: 'Mira si dos vértices están unidos.' },
	grado: { titulo: 'Grado', campos: [vertice('vertice', 'De')], ayuda: 'Cuántas aristas tocan a un vértice.' },
	...operacionesEditar()
};

const dirigido = { dirigido: true };
const unir = (...pares) => pares.map(([de, a]) => ['conectar', { de, a }]);
const separar = (de, a) => [['desconectar', { de, a }]];
const quitar = (...ids) => ids.map(v => ['quitarVertice', { vertice: v }]);
const vecinos = v => [['listar', { vertice: v }]];
const preguntar = (de, a) => [['preguntar', { de, a }]];
const grado = v => [['grado', { vertice: v }]];

const casosLimite = [
	// Lo que no se puede: vértices que no están, uno consigo mismo, repetir y cortar lo que no hay.
	[...unir('AA', 'AZ', 'ZA', 'BA'), ...preguntar('A', 'A'), ...preguntar('Z', 'A'), ...separar('A', 'F'), ...separar('Z', 'A'), ...vecinos('Z'), ...grado('Z'), ...quitar('Z')],
	// Lleno de vértices y de aristas.
	[...Array.from({ length: MAX_VERTICES }, () => ['agregarVertice', {}]), ...unir('AD', 'AE', 'AF', 'AG', 'AH', 'BE', 'BF')],
	// Hasta quedarse sin nada, y volver a empezar.
	[...quitar('C', 'F', 'A', 'B', 'D'), ...vecinos('E'), ...grado('E'), ...quitar('E'), ['agregarVertice', {}], ['agregarVertice', {}], ...preguntar('A', 'B'), ...vecinos('A'), ...grado('A'), ...unir('AB'), ...separar('A', 'B')],
	// Un vértice unido a todos los demás, y el corte de la penúltima arista.
	[...separar('E', 'F'), ...unir('AD', 'AE', 'AF'), ...separar('A', 'E'), ...unir('AE'), ...quitar('A')],
	{ parametros: dirigido, acciones: [...unir('BA', 'EC'), ...separar('A', 'B'), ...separar('E', 'F'), ...unir('FA'), ...separar('F', 'A'), ...quitar('D')] }
];

/** Las aristas del dibujo que no están apuntadas como deberían. */
const sinApuntar = (m, sitios) => m.aristas.filter(e => !sitios(e).every(Boolean));

const cumple = culpables => culpables.length === 0 || culpables;

export default definir({
	id: 'grafo',
	textos,
	guia,
	estados: ['activo', 'comparando', 'encontrado', 'nuevo', 'borrar', 'descartado', 'visitado'],
	leyenda: { comparando: 'Se está leyendo', descartado: 'Leído, y no sirve', visitado: 'Arista ya repartida' },
	comun: { parametros, operaciones, arrastrar, casosLimite, estados: ['activo', 'comparando', 'encontrado', 'nuevo', 'borrar', 'descartado'] },
	variantes: {
		matriz: {
			titulo: 'Matriz',
			resumen: 'Una tabla con una fila y una columna por vértice. Hay un 1 donde hay arista.',
			modelo: GrafoMatriz,
			estados: ['activo', 'comparando', 'encontrado', 'nuevo', 'borrar'],
			dibujar: dibujarMatriz,
			vistas: vistasDe(dibujarMatriz),
			contadores: { accesos: 'Casillas leídas', escrituras: 'Casillas escritas', copias: 'Casillas copiadas', movimientos: 'Casillas movidas' },
			memoria: 'una casilla por cada pareja de vértices, haya las aristas que haya. Con 1000 vértices, un millón de casillas.',
			costes: [
				{ operacion: '¿Hay arista?', medio: '1', peor: '1', porque: 'Se va directo a una casilla.' },
				{ operacion: 'Vecinos y grado', medio: 'V', peor: 'V', porque: 'Hay que leer la fila entera: tantas casillas como vértices.' },
				{ operacion: 'Unir y separar', medio: '1', peor: '1', porque: 'Una casilla, o dos si el grafo no es dirigido.' },
				{ operacion: 'Añadir o quitar un vértice', medio: 'V²', peor: 'V²', porque: 'La tabla entera cambia de tamaño y hay que copiarla o correrla.' }
			],
			reglas: [
				{
					texto: 'Cada arista del dibujo tiene su 1 en la matriz, y no sobra ninguno.',
					revisar: m => {
						const unos = m.celdas.flat().filter(Boolean).length;
						const faltan = sinApuntar(m, e => m.casillasDe(e).map(([f, c]) => m.celdas[f]?.[c]));
						return faltan.length ? faltan : unos === m.aristas.length * (m.dirigido ? 1 : 2);
					}
				},
				{
					texto: 'Si el grafo no es dirigido, cada 1 tiene otro enfrente, al otro lado de la diagonal.',
					revisar: m => m.dirigido || cumple(m.celdas.flatMap((fila, f) => fila.filter((uno, c) => uno && !m.celdas[c][f])))
				}
			],
			escenarios: [
				{ titulo: 'Una arista, dos casillas', texto: 'Al unir C con D cambian dos casillas: una por cada sentido.', mostrar: unir('CD'), muestra: ['matriz.apunta', 'matriz.apuntaEnfrente'] },
				{ titulo: 'Todos los vecinos de F', texto: 'Solo tiene uno, pero hay que leer su fila entera.', mostrar: vecinos('F'), muestra: ['matriz.fila', 'matriz.ceros', 'matriz.uno'] },
				{ titulo: '¿Hay arista de B a E?', texto: 'La pregunta que mejor contesta una matriz: una sola casilla.', mostrar: preguntar('B', 'E'), muestra: ['matriz.no'] },
				{ titulo: 'Quitar un vértice de en medio', texto: 'Sobran una fila y una columna, y las que iban detrás se corren.', mostrar: quitar('C'), muestra: ['matriz.sobra', 'matriz.corre'] },
				{ titulo: 'Añadir un vértice', texto: 'La tabla no puede crecer donde está: hay que copiarla a otra mayor.', mostrar: [['agregarVertice', {}]], muestra: ['matriz.crece'] },
				{ titulo: 'Con flechas, y casi vacía', texto: 'Ocho vértices y siete aristas dirigidas: 57 de las 64 casillas guardan un 0. ¿Cuántas salen de D y cuántas llegan?', parametros: { ejemplo: 'disperso', ...dirigido }, mostrar: grado('D'), muestra: ['matriz.salen', 'matriz.llegan'] }
			],
			retos: [
				{
					titulo: 'La mitad que falta', texto: 'Este grafo es dirigido. Haz que cada 1 tenga otro enfrente sin quitar ninguna arista.', parametros: { ejemplo: 'triangulo', ...dirigido }, limite: 3,
					pista: 'Por cada flecha hace falta la de vuelta.', solucion: unir('BA', 'CB', 'AC'),
					logrado: ({ modelo: m }) => m.aristas.length === 6 && m.celdas.every((fila, f) => fila.every((uno, c) => !uno === !m.celdas[c][f]))
				}
			]
		},

		listas: {
			titulo: 'Listas',
			resumen: 'Cada vértice tiene una lista enlazada con sus vecinos, y nada más.',
			modelo: GrafoListas,
			dibujar: dibujarListas,
			vistas: vistasDe(dibujarListas),
			contadores: { accesos: 'Nodos leídos' },
			memoria: 'una cabecera por vértice y un nodo por arista, o dos si el grafo no es dirigido.',
			costes: [
				{ operacion: '¿Hay arista?', mejor: '1', medio: 'grado', peor: 'grado', porque: 'Hay que recorrer la lista del vértice.' },
				{ operacion: 'Vecinos y grado', medio: 'grado', peor: 'grado', porque: 'Solo se leen sus vecinos, nada de más. En un grafo dirigido, contar las aristas que llegan obliga a leer todas las listas.' },
				{ operacion: 'Unir', medio: '1', peor: '1', porque: 'El nodo entra por delante. Comprobar antes que la arista no esté ya cuesta lo mismo que preguntar.' },
				{ operacion: 'Separar', mejor: '1', medio: 'grado', peor: 'grado', porque: 'Antes hay que encontrar el nodo en la lista.' },
				{ operacion: 'Añadir un vértice', medio: '1', peor: '1' },
				{ operacion: 'Quitar un vértice', medio: 'V + A', peor: 'V + A', porque: 'Si el grafo es dirigido hay que leer todas las listas.' }
			],
			reglas: [
				{
					texto: 'Cada arista del dibujo está en las listas, y no sobra ningún nodo.',
					revisar: m => {
						const nodos = m.cabeceras.flatMap(c => m.nodosDe(c.v)).length;
						const faltan = sinApuntar(m, e => m.lugares(e));
						return faltan.length ? faltan : nodos === m.aristas.length * (m.dirigido ? 1 : 2);
					}
				},
				{ texto: 'Ninguna lista nombra a un vértice que ya no está.', revisar: m => cumple(m.cabeceras.filter(c => m.vertice(c.v)).flatMap(c => m.nodosDe(c.v)).filter(n => !m.vertice(n.v))) }
			],
			escenarios: [
				{ titulo: 'Una arista, dos nodos', texto: 'Al unir C con D, cada uno entra en la lista del otro.', mostrar: unir('CD'), muestra: ['listas.nodo', 'listas.engancha'] },
				{ titulo: 'Todos los vecinos de F', texto: 'Se lee lo justo: un vecino, un nodo.', mostrar: vecinos('F'), muestra: ['listas.primero', 'listas.fin'] },
				{ titulo: '¿Hay arista de A a D?', texto: 'Para decir que no hay que llegar al final de la lista.', mostrar: preguntar('A', 'D'), muestra: ['listas.otro', 'listas.seAcaba'] },
				{ titulo: 'Quitar un vértice', texto: 'Su propia lista dice en cuáles más aparece.', mostrar: quitar('C'), muestra: ['listas.guia', 'listas.limpia', 'listas.sinCabecera'] },
				{ titulo: 'Quitar un vértice con flechas', texto: 'Nadie sabe quién iba hacia él: hay que leer todas las listas.', parametros: dirigido, mostrar: quitar('B'), muestra: ['listas.barrido', 'listas.noAparece', 'listas.limpia'] },
				{ titulo: 'Una estrella', texto: 'Una lista larga y seis cortas. Desde el centro se llega a todos.', parametros: { ejemplo: 'estrella' }, mostrar: vecinos('A'), muestra: ['listas.siguiente', 'listas.demas', 'listas.fin'] }
			],
			retos: [
				{
					titulo: 'La respuesta más cara', texto: 'Haz una sola pregunta, «¿Hay arista?», que obligue a leer tres nodos para contestar que no.', limite: 1,
					pista: 'Busca uno de los vértices con más vecinos.', solucion: preguntar('C', 'F'), logrado: ({ pasos }) => pasos.at(-1).clave === 'listas.seAcaba' && pasos.at(-1).cuenta.accesos === 3
				}
			]
		},

		aristas: {
			titulo: 'Tabla de aristas',
			resumen: 'Una fila por arista, sin ningún orden, y los vértices apuntados aparte.',
			modelo: GrafoAristas,
			dibujar: dibujarAristas,
			vistas: vistasDe(dibujarAristas),
			contadores: { accesos: 'Filas leídas', escrituras: 'Filas escritas', movimientos: 'Filas movidas' },
			memoria: 'una fila por arista, sea dirigido o no, y la lista de vértices. Ocupa muy poco.',
			costes: [
				{ operacion: '¿Hay arista?', mejor: '1', medio: 'n', peor: 'n', porque: 'Aquí n son todas las aristas del grafo: la tabla no tiene orden.' },
				{ operacion: 'Vecinos y grado', medio: 'n', peor: 'n', porque: 'Siempre la tabla entera.' },
				{ operacion: 'Unir', medio: '1', peor: '1', porque: 'Una fila más al final. Comprobar antes que no esté ya cuesta lo mismo que preguntar.' },
				{ operacion: 'Separar', mejor: '1', medio: 'n', peor: 'n', porque: 'Lo que cuesta es encontrar la fila; taparla es mover una.' },
				{ operacion: 'Añadir un vértice', medio: '1', peor: '1' },
				{ operacion: 'Quitar un vértice', medio: 'n', peor: 'n', porque: 'Hay que leer todas las filas para encontrar las suyas.' }
			],
			reglas: [
				{
					texto: 'Hay una fila por cada arista del dibujo, y solo una.',
					revisar: m => {
						const faltan = m.aristas.filter(e => m.posicionDe(e) < 0);
						return faltan.length ? faltan : m.filas.length === m.aristas.length;
					}
				},
				{ texto: 'Cada fila nombra dos vértices que están en la lista de vértices.', revisar: m => cumple(m.filas.flatMap(f => [f.de, f.a]).filter(d => !m.nombres.some(n => n.v === d.v))) }
			],
			escenarios: [
				{ titulo: 'Los vecinos de C', texto: 'Sus aristas pueden estar en cualquier fila: se lee la tabla entera.', mostrar: vecinos('C'), muestra: ['tabla.unaSinEl', 'tabla.vecino', 'tabla.fin'] },
				{ titulo: 'Una arista, una fila', texto: 'Aunque se pueda ir en los dos sentidos, se apunta una sola vez.', mostrar: unir('AD'), muestra: ['tabla.anade'] },
				{ titulo: 'Cortar sin dejar hueco', texto: 'La última fila ocupa el sitio de la que se va.', mostrar: separar('A', 'C'), muestra: ['tabla.busca', 'tabla.tapa'] },
				{ titulo: 'Con flechas', texto: 'Unas filas dicen adónde se va desde B y otras, quién viene.', parametros: dirigido, mostrar: vecinos('B'), muestra: ['tabla.llega', 'tabla.vecino'] },
				{ titulo: 'Un vértice que no sale en la tabla', texto: 'E no tiene aristas. Si solo se guardara la tabla, se habría perdido.', parametros: { ejemplo: 'suelto' }, mostrar: vecinos('E'), muestra: ['tabla.sinEl', 'tabla.fin'] },
				{ titulo: 'Quitar un vértice', texto: 'Hay que revisar todas las filas y quitar las que lo nombran.', mostrar: quitar('E'), muestra: ['tabla.sobran', 'tabla.junta', 'tabla.sinVertice'] }
			],
			retos: [
				{
					titulo: 'Está, pero la última', texto: 'Haz una sola pregunta, «¿Hay arista?», que lea la tabla entera y aun así se conteste que sí.', limite: 1,
					pista: 'La tabla se lee de arriba abajo.', solucion: preguntar('B', 'D'), logrado: ({ modelo, pasos }) => pasos.at(-1).clave === 'tabla.esta' && pasos.at(-1).cuenta.accesos === modelo.filas.length
				}
			]
		},

		incidencia: {
			titulo: 'Incidencia',
			resumen: 'Una fila por vértice y una columna por arista: en cada columna, sus dos extremos.',
			modelo: GrafoIncidencia,
			dibujar: dibujarIncidencia,
			vistas: vistasDe(dibujarIncidencia),
			contadores: { accesos: 'Casillas leídas', escrituras: 'Casillas escritas', copias: 'Casillas copiadas', movimientos: 'Casillas movidas' },
			memoria: 'vértices por aristas. Suele ser la que más ocupa; se usa más para razonar que para programar.',
			costes: [
				{ operacion: '¿Hay arista?', mejor: '1', medio: 'n', peor: 'n', porque: 'Aquí n son las aristas: hay que buscar una columna con marca en los dos.' },
				{ operacion: 'Grado', medio: 'n', peor: 'n', porque: 'La fila entera, una casilla por arista.' },
				{ operacion: 'Vecinos', medio: 'n', peor: 'V·A', porque: 'Además de la fila, hay que bajar por la columna de cada arista suya.' },
				{ operacion: 'Unir', medio: 'V', peor: 'V', porque: 'Una columna nueva, con una casilla por vértice.' },
				{ operacion: 'Separar y quitar un vértice', medio: 'V·A', peor: 'V·A', porque: 'Las columnas de detrás se corren enteras.' },
				{ operacion: 'Añadir un vértice', medio: 'V·A', peor: 'V·A', porque: 'Todas las columnas se alargan y hay que copiarlas.' }
			],
			reglas: [
				{ texto: 'Cada columna tiene exactamente dos marcas: los dos extremos de su arista.', revisar: m => cumple(m.columnas.filter(c => c.marcas.filter(Boolean).length !== 2).map(c => `col:${c.v}`)) },
				{
					texto: 'Hay una columna por arista y una fila por vértice.',
					revisar: m => {
						const sobran = [...m.columnas.filter(c => !m.aristaLlamada(c.v)).map(c => `col:${c.v}`), ...m.nombres.filter(n => !m.vertice(n)).map(n => `fila:${n}`)];
						return sobran.length ? sobran : m.columnas.length === m.aristas.length && m.nombres.length === m.vertices.length;
					}
				}
			],
			escenarios: [
				{ titulo: 'Una arista, una columna', texto: 'Al unir C con D la tabla crece a lo ancho, con dos marcas.', mostrar: unir('CD'), muestra: ['incidencia.columna', 'incidencia.extremos'] },
				{ titulo: 'Los vecinos de D', texto: 'La fila dice qué aristas; la columna, con quién.', mostrar: vecinos('D'), muestra: ['incidencia.ceros', 'incidencia.vecino', 'incidencia.fin'] },
				{ titulo: '¿Hay arista de C a F?', texto: 'Se busca una columna con marca en las dos filas.', mostrar: preguntar('C', 'F'), muestra: ['incidencia.noUne', 'incidencia.ninguna'] },
				{ titulo: 'Con flechas: salidas y llegadas', texto: 'El signo guarda el sentido: −1 donde sale y +1 donde llega.', parametros: dirigido, mostrar: unir('FD'), muestra: ['incidencia.sentido'] },
				{ titulo: 'Quitar un vértice', texto: 'Con su fila se van las columnas de todas sus aristas.', mostrar: quitar('E'), muestra: ['incidencia.sobran', 'incidencia.junta', 'incidencia.sinFila'] },
				{ titulo: 'Contar en una fila', texto: 'El grado de un vértice es lo que suma su fila.', mostrar: grado('C'), muestra: ['incidencia.grado'] }
			],
			retos: [
				{
					titulo: 'Una fila a cero', texto: 'Con una sola operación, deja la fila de F sin ninguna marca. F tiene que seguir en el grafo.', limite: 1,
					pista: 'Cada marca de su fila es una arista.', solucion: separar('E', 'F'), logrado: ({ modelo: m }) => m.nombres.includes('F') && m.columnas.length > 0 && m.columnas.every(c => !c.marcas[m.nombres.indexOf('F')])
				}
			]
		},

		compacta: {
			titulo: 'Compacta',
			resumen: 'Todas las listas seguidas en un solo arreglo, y otro que dice dónde empieza cada una. También se la llama CSR.',
			modelo: GrafoCompacto,
			estados: ['activo', 'comparando', 'encontrado', 'nuevo', 'borrar', 'descartado', 'visitado'],
			dibujar: dibujarCompacta,
			vistas: vistasDe(dibujarCompacta),
			operaciones: { ...operaciones, construir: { titulo: 'Construir', ayuda: 'Vuelve a hacer los dos arreglos a partir de las aristas.' } },
			contadores: { accesos: 'Casillas leídas', escrituras: 'Casillas escritas', movimientos: 'Destinos corridos' },
			memoria: 'un comienzo por vértice, uno más para el final, y un destino por arista (dos si no es dirigido). Sin enlaces.',
			casosLimite: [...casosLimite, [...quitar('A', 'B', 'C', 'D', 'E'), ['construir', {}], ...quitar('F'), ['construir', {}]]],
			costes: [
				{ operacion: 'Grado', medio: '1', peor: '1', porque: 'Una resta entre dos comienzos. En un grafo dirigido, solo para las que salen.' },
				{ operacion: 'Vecinos', medio: 'grado', peor: 'grado', porque: 'Sus vecinos están seguidos y no se lee nada de más.' },
				{ operacion: '¿Hay arista?', mejor: '1', medio: 'grado', peor: 'grado', porque: 'Se lee el tramo de un vértice.' },
				{ operacion: 'Unir y separar', medio: 'V + A', peor: 'V + A', porque: 'Se corren todos los destinos de detrás y cambian los comienzos.' },
				{ operacion: 'Añadir un vértice', medio: '1', peor: '1' },
				{ operacion: 'Quitar un vértice', medio: 'V + A', peor: 'V + A', porque: 'Se leen todos los destinos y se rehacen los comienzos.' },
				{ operacion: 'Construir', medio: 'V + A', peor: 'V + A', porque: 'Dos pasadas por las aristas y una por los vértices.' }
			],
			reglas: [
				{
					texto: 'Cada tramo tiene los vecinos que se ven en el dibujo.',
					revisar: m => {
						if (m.apoyo || m.comienzos.includes(null) || m.destinos.includes(null)) {
							return false;
						}
						const igual = v => m.nombres.includes(v.id) && m.destinosDe(v.id).map(d => d.v).sort().join() === m.vecinos(v.id).map(n => n.vertice.id).join();
						return m.nombres.length === m.vertices.length && cumple(m.vertices.filter(v => !igual(v)));
					}
				},
				{ texto: 'El último comienzo es el número de destinos.', revisar: m => m.comienzos.at(-1)?.v === m.destinos.length },
				{ texto: 'Los comienzos nunca bajan.', revisar: m => cumple(m.comienzos.filter((d, i) => i > 0 && d && d.v < m.comienzos[i - 1]?.v)) }
			],
			escenarios: [
				{ titulo: 'Construirla desde las aristas', texto: 'Contar, sumar y repartir: dos pasadas y cada destino cae en su sitio.', parametros: dirigido, mostrar: [['construir', {}]], muestra: ['construir.cuentaSalen', 'construir.segundo', 'construir.reparte', 'construir.fin'] },
				{ titulo: 'Los vecinos de E', texto: 'Dos comienzos dicen dónde está su tramo, y dentro está todo seguido.', mostrar: vecinos('E'), muestra: ['compacta.tramo', 'compacta.vecinos'] },
				{ titulo: 'Unir empuja a todos', texto: 'Para meter un destino en medio hay que correr los de detrás, y aquí se hace dos veces.', mostrar: unir('AD'), muestra: ['compacta.entra', 'compacta.suma'] },
				{ titulo: 'Un tramo vacío', texto: 'De D no sale ninguna flecha: su comienzo y el siguiente son el mismo.', parametros: dirigido, mostrar: vecinos('D'), muestra: ['compacta.tramoVacio'] },
				{ titulo: 'El grado, con una resta', texto: 'No hay que leer ni un destino para saber cuántos hay.', mostrar: grado('C'), muestra: ['compacta.grado'] },
				{ titulo: 'Quitar un vértice', texto: 'Se va su tramo y también cada vez que otros lo nombran.', mostrar: quitar('C'), muestra: ['compacta.sobran', 'compacta.junta', 'compacta.recalcula'] }
			],
			retos: [
				{
					titulo: 'Sin empujar a nadie', texto: 'Une dos vértices de forma que no haya que correr ningún destino.', parametros: dirigido, limite: 1,
					pista: 'Solo hay un tramo que no tiene a nadie detrás.', solucion: unir('FA'), logrado: ({ claves }) => claves.includes('compacta.entraAlFinal')
				}
			]
		}
	}
});
