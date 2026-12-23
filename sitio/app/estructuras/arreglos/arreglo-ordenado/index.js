import { definir, numero, presente, lista } from '../../../nucleo/definir.js';
import { BusquedaLineal, BusquedaBinaria, BusquedaInterpolacion, BusquedaExponencial, BusquedaSaltos } from './busquedas.js';
import { dibujarFila, dibujarPartida } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const cargar = (...valores) => ['cargar', { valores }];
const buscar = valor => ['buscar', { valor }];
const insertar = valor => ['insertar', { valor }];
const eliminar = valor => ['eliminar', { valor }];
const primero = valor => ['buscarPrimero', { valor }];
const cuantos = valor => ['cuantosHay', { valor }];
const vaciar = ['vaciar', {}];

const DOCE = [3, 8, 14, 19, 23, 27, 31, 38, 42, 55, 61, 70];
const DIECISEIS = [2, 5, 9, 12, 18, 21, 26, 33, 37, 44, 48, 57, 63, 71, 86, 94];
const REPARTIDOS = [4, 11, 17, 22, 30, 35, 41, 49, 54, 60, 68, 75, 81, 87, 92, 99];
const LLENO = { capacidad: 16 };

const guardado = presente(m => m.valores());
const operaciones = {
	buscar: { titulo: 'Buscar', principal: true, campos: [guardado], ayuda: 'Dice dónde está o dónde tendría que ir' },
	insertar: { titulo: 'Insertar', frecuencia: 8, campos: [numero()], ayuda: 'Busca su sitio y mueve a los de detrás' },
	eliminar: { titulo: 'Eliminar', campos: [guardado], ayuda: 'Lo busca, lo quita y tapa el hueco' },
	cargar: { titulo: 'Cargar otros', frecuencia: 2, campos: [lista('valores', 'Valores')], ayuda: 'Cambia todos los valores. Si vienen desordenados, primero se ordenan.' },
	vaciar: { titulo: 'Vaciar' }
};

const comun = {
	dibujar: dibujarFila,
	vistas: { fila: { titulo: 'En una fila', dibujar: dibujarFila }, partida: { titulo: 'Partido en dos filas', dibujar: dibujarPartida } },
	vistaMovil: 'partida',
	estados: ['comparando', 'descartado', 'encontrado', 'activo', 'nuevo', 'borrar', 'error'],
	leyenda: { comparando: 'Se comparan', descartado: 'Descartado', activo: 'Se mueve o cambia de sitio', nuevo: 'Entra', borrar: 'Sale', error: 'No está, no cabe o está desordenado', frontera: 'Apuntado, por ahora' },
	parametros: { capacidad: { titulo: 'Capacidad', min: 8, max: 16, inicial: 12 } },
	operaciones,
	reglas: [
		{
			texto: 'Los valores van de menor a mayor.',
			revisar: m => {
				const datos = m.casillas.filter(Boolean);
				const mal = datos.filter((d, i) => i > 0 && datos[i - 1].v > d.v);
				return mal.length === 0 || mal;
			}
		},
		{
			texto: 'Si el valor que se busca está, nunca queda entre lo descartado.',
			revisar: m => m.izq === null || (m.apuntado ?? null) !== null || !m.valores().includes(m.buscado?.v) || m.valores().slice(m.izq, m.der + 1).includes(m.buscado.v)
		},
		{
			texto: 'Los valores van seguidos desde la posición 0, sin huecos.',
			revisar: m => {
				const mal = m.casillas.flatMap((d, i) => (Boolean(d) === (i < m.tamano) ? [] : [`a[${i}]`]));
				return mal.length === 0 || mal;
			}
		}
	]
};

/** Los tropiezos de siempre: vacío, uno, dos, lleno, extremos y repetidos. */
const casosLimite = [
	[vaciar, vaciar, buscar(5), eliminar(5), insertar(5), buscar(5), buscar(4), buscar(6), eliminar(4), insertar(5), eliminar(5), eliminar(5)],
	[cargar(10, 20), buscar(10), buscar(20), buscar(5), buscar(15), buscar(25), insertar(15), insertar(5), insertar(25)],
	[cargar(10, 20, 30), buscar(10), buscar(20), buscar(30), buscar(25), buscar(35), eliminar(20), eliminar(30)],
	[cargar(...DOCE), buscar(3), buscar(70), buscar(1), buscar(99), buscar(20), buscar(25), insertar(50), cargar(...DIECISEIS)],
	[cargar(7, 7, 7, 7, 7), buscar(7), buscar(6), buscar(8), insertar(7), eliminar(7)],
	[cargar(1, 5, 5, 5, 9, 9, 9), buscar(5), buscar(9), buscar(7), insertar(5), insertar(9), insertar(8), eliminar(8)],
	[cargar(-999, -50, 0, 50, 999), buscar(-50), buscar(1), insertar(-51), insertar(998)],
	[cargar(9, 8, 7, 6, 5, 4, 3, 2), ...[2, 3, 4, 5, 6, 7, 8, 9].map(buscar)]
];

const mover = 'Aunque el sitio se encuentre pronto, hay que mover a todos los que van detrás.';

export default definir({
	id: 'arreglo-ordenado',
	textos,
	guia,
	comun: { ...comun, casosLimite },
	variantes: {
		binaria: {
			titulo: 'Binaria',
			resumen: 'Por mitades: se mira la casilla de en medio y se descarta un lado entero.',
			modelo: BusquedaBinaria,
			estados: [...comun.estados, 'frontera'],
			operaciones: {
				buscar: operaciones.buscar,
				buscarPrimero: { titulo: 'Buscar el primero', campos: [guardado], ayuda: 'Si está repetido, el que va más a la izquierda' },
				cuantosHay: { titulo: 'Cuántos hay', frecuencia: 3, campos: [guardado], ayuda: 'Cuántas veces aparece, sin contarlos uno a uno' },
				insertar: operaciones.insertar, eliminar: operaciones.eliminar, cargar: operaciones.cargar, vaciar: operaciones.vaciar
			},
			costes: [
				{ operacion: 'Buscar', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Cada comparación deja la mitad. Con el doble de valores, solo hace falta una más.' },
				{ operacion: 'El primero de los repetidos, o cuántos hay', mejor: 'log n', medio: 'log n', peor: 'log n', porque: 'Encontrar uno no basta: hay que seguir hasta que no quede nada por mirar.' },
				{ operacion: 'Insertar o eliminar', mejor: 'log n', medio: 'n', peor: 'n', porque: mover }
			],
			escenarios: [
				{ titulo: 'Doce valores, cuatro miradas', texto: 'Cada comparación descarta la mitad de lo que queda.', preparar: [cargar(...DOCE)], mostrar: [buscar(38)], muestra: ['binaria.medio', 'binaria.derecha', 'binaria.izquierda', 'binaria.igual'] },
				{ titulo: 'Buscar uno que no está', texto: 'Izquierda y derecha se cruzan justo donde tendría que ir.', preparar: [cargar(...DOCE)], mostrar: [buscar(25)], muestra: ['binaria.unica', 'binaria.cruza', 'no.entre'] },
				{ titulo: 'Uno cualquiera o el primero', texto: 'Con repetidos, encontrar uno no es encontrar el primero.', preparar: [cargar(4, 9, 15, 20, 20, 20, 20, 20, 33, 41)], mostrar: [buscar(20), primero(20)], muestra: ['binaria.igual', 'primero.apunta', 'primero.seguro', 'primero.fin'] },
				{ titulo: 'Cuántas veces aparece', texto: 'Se busca el primero, se busca el último y se resta.', preparar: [cargar(5, 5, 8, 8, 8, 8, 8, 12, 17, 21)], mostrar: [cuantos(8)], muestra: ['primero.apunta', 'ultimo.apunta', 'contar.fin'] },
				{ titulo: 'Insertar: encontrar no es hacer sitio', texto: 'Pocas comparaciones y muchos movimientos.', preparar: [cargar(5, 12, 18, 26, 33, 47, 52, 68, 74, 90)], mostrar: [insertar(8)], muestra: ['insertar.sitio', 'insertar.hueco', 'insertar.fin'] },
				{ titulo: 'Antes hay que ordenar', texto: 'Sin orden, descartar una mitad sería tirar valores a ciegas.', mostrar: [cargar(34, 7, 51, 19, 88, 26, 60), buscar(26)], muestra: ['cargar.desorden', 'cargar.ordena', 'binaria.igual'] }
			],
			retos: [
				{
					titulo: 'A la primera', texto: 'Busca el valor que se encuentra con una sola comparación.', preparar: [cargar(...DOCE)], limite: 1,
					pista: 'La primera que se mira es siempre la de en medio.', solucion: [buscar(27)],
					logrado: ({ pasos }) => pasos.at(-1).clave === 'binaria.igual' && pasos.at(-1).cuenta.comparaciones === 1
				},
				{
					titulo: 'El caso peor', texto: 'Encuentra un valor de los que cuestan cuatro comparaciones.', preparar: [cargar(...DOCE)], limite: 1,
					pista: 'Imagina las mitades. Los que caen en medio de alguna salen antes.', solucion: [buscar(70)],
					logrado: ({ pasos }) => pasos.at(-1).clave === 'binaria.igual' && pasos.at(-1).cuenta.comparaciones === 4
				}
			]
		},
		lineal: {
			titulo: 'Lineal',
			resumen: 'Casilla a casilla, desde el principio. El orden solo sirve para parar antes si el valor no está.',
			modelo: BusquedaLineal,
			costes: [
				{ operacion: 'Buscar', mejor: '1', medio: 'n', peor: 'n', porque: 'Hay que pasar por todas las casillas que van delante.' },
				{ operacion: 'Insertar o eliminar', medio: 'n', peor: 'n', porque: 'Cada valor se compara, si va delante, o se mueve, si va detrás.' }
			],
			escenarios: [
				{ titulo: 'Buscar uno que no está', texto: 'En cuanto aparece uno mayor, ya se sabe que no está.', preparar: [cargar(...DOCE)], mostrar: [buscar(40)], muestra: ['lineal.tanda', 'lineal.mayor', 'no.entre'] },
				{ titulo: 'El último de dieciséis', texto: 'El peor caso: hay que pasar por todos.', parametros: LLENO, preparar: [cargar(...DIECISEIS)], mostrar: [buscar(94)], muestra: ['lineal.tanda', 'lineal.igual'] },
				{ titulo: 'Insertar en su sitio', texto: 'Los de delante se comparan y los de detrás se mueven.', preparar: [cargar(6, 11, 17, 24, 30, 39)], mostrar: [insertar(20)], muestra: ['insertar.sitio', 'insertar.hueco', 'insertar.fin'] }
			],
			retos: [
				{
					titulo: 'Una comparación basta', texto: 'Busca un valor que no esté, y que se sepa con una sola comparación.', preparar: [cargar(...DOCE)], limite: 1,
					pista: 'La búsqueda para en cuanto encuentra uno mayor.', solucion: [buscar(1)],
					logrado: ({ pasos }) => pasos.at(-1).clave === 'no.primero' && pasos.at(-1).cuenta.comparaciones === 1
				}
			]
		},
		interpolacion: {
			titulo: 'Interpolación',
			resumen: 'En vez de ir al medio, calcula por dónde caerá el valor, como al abrir un diccionario.',
			modelo: BusquedaInterpolacion,
			costes: [
				{ operacion: 'Buscar', mejor: '1', medio: 'log log n', peor: 'n', porque: 'Con los valores bien repartidos acierta casi a la primera. Mal repartidos, puede acabar yendo de uno en uno.' },
				{ operacion: 'Insertar o eliminar', mejor: '1', medio: 'n', peor: 'n', porque: mover }
			],
			escenarios: [
				{ titulo: 'Valores bien repartidos', texto: 'El 87 sale a la primera. Con el 54, el cálculo se queda a una casilla.', parametros: LLENO, preparar: [cargar(...REPARTIDOS)], mostrar: [buscar(87), buscar(54)], muestra: ['interpolacion.calcula', 'interpolacion.igual', 'interpolacion.corto'] },
				{ titulo: 'Un valor lo estropea todo', texto: 'Por culpa del 900, el cálculo sale siempre pegado al principio y se acaba yendo de uno en uno.', preparar: [cargar(2, 3, 4, 5, 6, 900)], mostrar: [buscar(5)], muestra: ['interpolacion.corto', 'interpolacion.extremo'] },
				{ titulo: 'Fuera de los extremos', texto: 'Si no cabe entre el menor y el mayor, no hay nada que calcular.', preparar: [cargar(...DOCE)], mostrar: [buscar(85)], muestra: ['interpolacion.fuera', 'no.ultimo'] },
				{ titulo: 'Uno que falta en medio', texto: 'La zona se encoge hasta que el valor ya no cabe.', preparar: [cargar(...DOCE)], mostrar: [buscar(50)], muestra: ['interpolacion.calcula', 'no.entre'] }
			],
			retos: [
				{
					titulo: 'El peor reparto', texto: 'Carga los valores que quieras y busca uno que necesite calcular al menos cuatro veces.', limite: 2,
					pista: 'Muchos valores pequeños muy juntos y uno enorme al final.', solucion: [cargar(1, 2, 3, 4, 5, 6, 999), buscar(5)],
					logrado: ({ claves }) => claves.filter(c => c === 'interpolacion.calcula').length >= 4
				}
			]
		},
		exponencial: {
			titulo: 'Exponencial',
			resumen: 'Salta a las posiciones 1, 2, 4, 8… hasta pasarse, y después busca por mitades en el último tramo.',
			modelo: BusquedaExponencial,
			costes: [
				{ operacion: 'Buscar', mejor: '1', medio: 'log n', peor: 'log n', porque: 'Depende de lo lejos que esté: si está al principio, da igual que detrás haya un millón.' },
				{ operacion: 'Insertar o eliminar', mejor: 'log n', medio: 'n', peor: 'n', porque: mover }
			],
			escenarios: [
				{ titulo: 'Pasarse y volver', texto: 'Los saltos encierran el valor entre dos posiciones y ahí se busca por mitades.', parametros: LLENO, preparar: [cargar(...DIECISEIS)], mostrar: [buscar(26)], muestra: ['exponencial.salta', 'exponencial.pasa', 'exponencial.mitades'] },
				{ titulo: 'Cerca del principio', texto: 'Con dos comparaciones basta, por largo que sea el arreglo.', parametros: LLENO, preparar: [cargar(...DIECISEIS)], mostrar: [buscar(5)], muestra: ['exponencial.primera', 'exponencial.igual'] },
				{ titulo: 'Un salto que se sale', texto: 'El siguiente salto caería fuera, así que se busca en todo lo que queda.', preparar: [cargar(...DOCE)], mostrar: [buscar(61)], muestra: ['exponencial.seSale', 'exponencial.mitades'] },
				{ titulo: 'Eliminar uno del principio', texto: 'Se encuentra enseguida, pero hay que mover a casi todos los demás.', preparar: [cargar(...DOCE)], mostrar: [eliminar(14)], muestra: ['exponencial.igual', 'eliminar.saca', 'eliminar.cierra'] }
			],
			retos: [
				{
					titulo: 'Sin buscar por mitades', texto: 'Busca un valor que se encuentre en uno de los saltos, con cuatro comparaciones exactas.', preparar: [cargar(...DOCE)], limite: 1,
					pista: 'Los saltos caen en las posiciones 0, 1, 2, 4 y 8.', solucion: [buscar(23)],
					logrado: ({ pasos }) => pasos.at(-1).clave === 'exponencial.igual' && pasos.at(-1).cuenta.comparaciones === 4
				}
			]
		},
		saltos: {
			titulo: 'Por saltos',
			resumen: 'Salta de bloque en bloque mirando solo el último de cada uno, y entra en el que toca.',
			modelo: BusquedaSaltos,
			costes: [
				{ operacion: 'Buscar', mejor: '1', medio: '√n', peor: '√n', porque: 'Como mucho, un salto por bloque y una pasada por dentro de uno. Con 100 valores, unas 20 comparaciones.' },
				{ operacion: 'Insertar o eliminar', mejor: '√n', medio: 'n', peor: 'n', porque: mover }
			],
			escenarios: [
				{ titulo: 'Cuatro bloques de cuatro', texto: 'Dos saltos para dar con el bloque y una pasada por dentro.', parametros: LLENO, preparar: [cargar(...DIECISEIS)], mostrar: [buscar(48)], muestra: ['saltos.salta', 'saltos.entra', 'saltos.dentroIgual'] },
				{ titulo: 'El bloque es, pero el valor no está', texto: 'Dentro del bloque se para en cuanto aparece uno mayor.', parametros: LLENO, preparar: [cargar(...DIECISEIS)], mostrar: [buscar(20)], muestra: ['saltos.entra', 'saltos.para', 'no.entre'] },
				{ titulo: 'Mayor que todos', texto: 'Se salta de bloque en bloque hasta que no quedan.', preparar: [cargar(...DOCE)], mostrar: [buscar(80)], muestra: ['saltos.agotado', 'no.ultimo'] },
				{ titulo: 'Insertar entre bloques', texto: 'Los bloques solo sirven para encontrar el sitio. No se guardan: se calculan en cada búsqueda.', preparar: [cargar(6, 11, 17, 24, 30, 39, 45, 58, 66)], mostrar: [insertar(27)], muestra: ['saltos.entra', 'insertar.hueco', 'insertar.fin'] }
			],
			retos: [
				{
					titulo: 'Sin entrar en ningún bloque', texto: 'Busca un valor que esté y se encuentre solo con saltos, sin mirar dentro de un bloque. El primer bloque no vale.', preparar: [cargar(...DOCE)], limite: 1,
					pista: 'De cada bloque se mira solo el último.', solucion: [buscar(27)],
					logrado: ({ pasos }) => pasos.at(-1).clave === 'saltos.igual' && pasos.at(-1).cuenta.comparaciones > 1
				}
			]
		}
	}
});
