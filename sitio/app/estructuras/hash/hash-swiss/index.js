import { definir, numero, presente, lista } from '../../../nucleo/definir.js';
import { TablaSwiss, LAPIDA, huellaDe } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...claves) => claves.map(clave => ['insertar', { clave }]);
const cargar = (...claves) => [['cargar', { claves }]];
const buscar = clave => [['buscar', { clave }]];
const eliminar = clave => [['eliminar', { clave }]];
const seguidas = (desde, n) => Array.from({ length: n }, (_, i) => desde + i);

const guardada = presente(m => m.claves.map(d => d.v), { nombre: 'clave', titulo: 'Clave', min: 0 });

/** Claves a las que no se llegaría: hay un grupo con vacías antes del suyo. */
function perdidas(m) {
	return m.claves.filter(d => m.recorrer(d.v).i === null);
}

/** ¿Hay en algún grupo dos claves con la misma huella? */
function huellaRepetida(m) {
	return Array.from({ length: m.grupos }, (_, g) => m.casillasDe(g).map(i => m.marcas[i]).filter(marca => marca !== null && marca !== LAPIDA))
		.some(huellas => new Set(huellas).size < huellas.length);
}

const marcaCorrecta = m => (marca, i) => (m.casillas[i] ? marca === huellaDe(m.casillas[i].v) : marca === null || marca === LAPIDA);

const swiss = {
	titulo: 'Marcas por grupos',
	resumen: 'Se comparan de golpe las marcas de un grupo y solo se miran las claves que coinciden.',
	modelo: TablaSwiss, dibujar,
	contadores: { sondeos: 'Grupos mirados', comparaciones: 'Claves miradas' },
	parametros: {
		porGrupo: { titulo: 'Casillas por grupo', opciones: [[4, '4'], [8, '8']], inicial: 4 },
		grupos: { titulo: 'Grupos', opciones: [[2, '2'], [4, '4']], inicial: 4 }
	},
	operaciones: {
		insertar: { titulo: 'Insertar', principal: true, campos: [numero('clave', 'Clave', { min: 0 })], ayuda: 'Busca la clave y, si no está, la guarda con su huella' },
		buscar: { titulo: 'Buscar', campos: [guardada], ayuda: 'Compara huellas y mira solo las claves que coinciden' },
		eliminar: { titulo: 'Eliminar', campos: [guardada], frecuencia: 6, ayuda: 'Saca la clave y decide si hace falta una lápida' },
		cargar: { titulo: 'Insertar varias', campos: [lista('claves', 'Claves', { min: 0, maximo: 10 })], frecuencia: 2, ayuda: 'Una detrás de otra, con un solo paso por clave' },
		vaciar: { titulo: 'Vaciar' }
	},
	reglas: [
		{ texto: 'La marca de cada clave es su huella, y sin clave solo hay «vacía» o «lápida».', revisar: m => m.marcas.every(marcaCorrecta(m)) },
		{
			texto: 'Desde el primer grupo de cada clave se llega a ella sin cruzar un grupo con casillas vacías.',
			revisar: m => perdidas(m).length === 0 || perdidas(m)
		},
		{ texto: 'Entre claves y lápidas nunca se usan más de siete de cada ocho casillas.', revisar: m => m.usadas <= m.tope }
	],
	escenarios: [
		{ titulo: 'Dos claves con la misma huella', texto: 'De todo el grupo solo hay que mirar dos claves, y una es la buena.', preparar: insertar(9, 5, 517, 2, 3), mostrar: buscar(517), muestra: ['comparar.hay', 'candidata.otra', 'buscar.si'] },
		{ titulo: 'Una que no está, en grupos de ocho', texto: 'Se descarta sin mirar ninguna clave.', parametros: { porGrupo: 8, grupos: 2 }, preparar: cargar(1, 3, 5, 7, 9, 2, 4), mostrar: buscar(11), muestra: ['comparar.ninguna', 'buscar.no'] },
		{ titulo: 'Un grupo lleno', texto: 'La clave no cabe en su grupo y pasa al siguiente.', preparar: insertar(1, 5, 9, 13, 2), mostrar: insertar(17), muestra: ['sigue', 'insertar.noEsta', 'insertar.entra'] },
		{ titulo: 'Eliminar: vacía o lápida', texto: 'Depende de si en el grupo quedaba alguna casilla vacía.', preparar: insertar(1, 5, 9, 13, 2, 17), mostrar: [...eliminar(2), ...eliminar(5)], muestra: ['eliminar.vacia', 'eliminar.lapida'] },
		{ titulo: 'Aprovechar una lápida', texto: 'Primero se comprueba que la clave no esté más adelante.', preparar: [...insertar(1, 5, 9, 13, 17), ...eliminar(5)], mostrar: insertar(22), muestra: ['insertar.apunta', 'insertar.reutiliza'] },
		{ titulo: 'La tabla crece', texto: 'Al llegar al límite se duplican los grupos y cada clave busca el suyo.', parametros: { grupos: 2 }, preparar: insertar(1, 2, 3, 4, 5, 6, 7), mostrar: insertar(8), muestra: ['crecer.saca', 'mudar', 'crecer.vuelve', 'insertar.entra'] }
	],
	retos: [
		{
			titulo: 'Una huella engañosa', texto: 'Inserta una clave que tenga la misma huella que otra de su grupo.', preparar: insertar(5), limite: 2,
			pista: 'La huella se repite cada 128 claves, pero el grupo va cambiando. Tras 512 claves se repiten los dos.', solucion: insertar(517), logrado: ({ modelo }) => huellaRepetida(modelo)
		},
		{
			titulo: 'Deja una lápida', texto: 'Consigue que quede una lápida en la tabla.', preparar: insertar(1, 5, 9), limite: 3,
			pista: 'Antes hay que llenar el grupo 0. La clave 13 también empieza por él.', solucion: [...insertar(13), ...eliminar(1)], logrado: ({ modelo }) => modelo.lapidas > 0
		}
	],
	casosLimite: [
		[...buscar(3), ...eliminar(3), ['vaciar', {}], ...insertar(0, 0), ...eliminar(0), ...buscar(0)],
		// Sobra una lápida: la tabla se rehace sin crecer.
		{ parametros: { grupos: 2 }, acciones: [...insertar(1, 3, 5, 7, 2, 4, 6), ...eliminar(1), ...insertar(8)] },
		// Las lápidas se aprovechan de una en una, y una repetida no pasa por ellas.
		[...insertar(1, 5, 9, 13, 17), ...eliminar(5), ...eliminar(9), ...insertar(17), ...cargar(22, 17, 26, 30)],
		// Hasta el máximo de casillas.
		[...cargar(...seguidas(0, 10)), ...cargar(...seguidas(10, 10)), ...cargar(...seguidas(20, 10)), ...insertar(50), ...buscar(27), ...eliminar(4), ...cargar(60, 61, 62)],
		{ parametros: { porGrupo: 8, grupos: 4 }, acciones: [...cargar(...seguidas(100, 10)), ...cargar(...seguidas(200, 10)), ...cargar(...seguidas(300, 10)), ...eliminar(100), ...insertar(77, 78)] }
	]
};

export default definir({
	id: 'hash-swiss', textos, guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'visitado', 'descartado'],
	leyenda: { comparando: 'Huella que coincide, o clave que pasó de largo', visitado: 'Grupo ya mirado', descartado: 'No es la clave, o no cabe' },
	variantes: { swiss }
});
