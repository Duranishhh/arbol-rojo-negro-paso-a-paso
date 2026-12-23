import { definir, numero, presente, texto } from '../../../nucleo/definir.js';
import { ArbolLSM, TRAMOS_NIVEL_0, casillasDe } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const LETRAS = [...'ABCDEFGHJKLMNPQRSTUVWXYZ'];

/** poner('10A 30B') → dos operaciones. */
const poner = pares => pares.split(' ').map(par => ['poner', { clave: parseInt(par, 10), contenido: par.replace(/\d+/, '') }]);
const borrar = (...claves) => claves.map(clave => ['borrar', { clave }]);
const buscar = clave => ['buscar', { clave }];
const volcar = ['volcar', {}];
const compactar = ['compactar', {}];

/** Las claves que hay en algún sitio, borradas o no. */
const claves = m => [...new Set(m.lugares().flatMap(t => t.claves.map(e => e.v)))];

/** Propone a veces una clave que ya está, para que aparezcan versiones. */
const claveParaPoner = (m, azar) => (claves(m).length > 0 && azar.real() < 0.35 ? azar.elegir(claves(m)) : azar.entre(1, 99));

/** true, o la lista de los que incumplen. */
const ninguno = mal => mal.length === 0 || mal;

const desordenadas = m => m.lugares().flatMap(({ claves: lista }) => lista.filter((e, i) => i > 0 && lista[i - 1].v >= e.v));

/** Versiones que están por debajo de otra más vieja. */
function malTapadas(m) {
	const ultima = new Map();
	return m.lugares().flatMap(t => t.claves).filter(e => {
		const mal = ultima.has(e.v) && ultima.get(e.v) < e.turno;
		ultima.set(e.v, e.turno);
		return mal;
	});
}

function nivelesPasados(m) {
	const mal = m.niveles[0].length > TRAMOS_NIVEL_0 ? [...m.niveles[0]] : [];
	return [...mal, ...m.niveles[1].filter(t => t.claves.length > m.limiteNivel1)];
}

/** Claves que su propio filtro daría por ausentes. */
const negadas = m => m.tramos().filter(t => t.filtro).flatMap(t => t.claves.filter(e => casillasDe(e.v, t.filtro.length).some(i => !t.filtro[i])));

export default definir({
	id: 'arbol-lsm',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'descartado', 'error'],
	variantes: {
		niveles: {
			titulo: 'Por niveles',
			resumen: 'Una tabla en memoria y tramos ordenados en el disco, que se mezclan nivel a nivel.',
			modelo: ArbolLSM,
			dibujar,
			parametros: { capacidad: { titulo: 'Memoria', opciones: [2, 3, 4].map(n => [n, `${n} claves`]), inicial: 3 } },
			ajustes: { filtros: { titulo: 'Mostrar filtros', inicial: true } },
			contadores: { lecturas: 'Tramos leídos', escrituras: 'Claves escritas en disco' },
			leyenda: { descartado: 'Versión vieja', error: 'Ha llegado a su tope', comparando: 'Se mira o se compara' },
			operaciones: {
				poner: {
					titulo: 'Poner', principal: true, ayuda: 'Guarda un contenido con su clave, o cambia el que tenía',
					campos: [
						numero('clave', 'Clave', { min: 0, proponer: claveParaPoner }),
						texto('contenido', 'Contenido', { largo: 2, patron: /^[\p{L}\d]+$/u, ayuda: 'usa una o dos letras o números.', proponer: (_, azar) => azar.elegir(LETRAS) })
					]
				},
				buscar: { titulo: 'Buscar', campos: [presente(claves, { nombre: 'clave', titulo: 'Clave', min: 0 })] },
				borrar: { titulo: 'Borrar', campos: [presente(claves, { nombre: 'clave', titulo: 'Clave', min: 0 })] },
				volcar: { titulo: 'Volcar', ayuda: 'Pasa la memoria al disco aunque no esté llena', frecuencia: 1 },
				compactar: { titulo: 'Compactar', ayuda: 'Reúne todo el disco en un solo tramo', frecuencia: 1 },
				vaciar: { titulo: 'Vaciar' }
			},
			reglas: [
				{ texto: 'La memoria y cada tramo están en orden y sin claves repetidas.', revisar: m => ninguno(desordenadas(m)) },
				{ texto: 'De las versiones de una clave, la más nueva está siempre donde antes se busca.', revisar: m => ninguno(malTapadas(m)) },
				{ texto: 'Ningún nivel pasa de su tope: dos tramos en el 0; en el 1, el doble de claves que en la memoria.', revisar: m => ninguno(nivelesPasados(m)) },
				{ texto: 'Un filtro nunca niega una clave que sí está en su tramo.', revisar: m => ninguno(negadas(m)) }
			],
			escenarios: [
				{
					titulo: 'De la memoria al disco', texto: 'El 30 ya está en el disco y se pone otra vez. Después la memoria se llena, se vuelca y se busca el 30: ¿qué versión sale?',
					preparar: poner('30A 10B 50C 20D'), mostrar: [...poner('30E 40F'), buscar(30)],
					muestra: ['poner.tapa', 'memoria.llena', 'volcar.escribe', 'volcar.filtro', 'buscar.noEnMemoria', 'filtro.si', 'buscar.si']
				},
				{
					titulo: 'Mezclar para hacer sitio', texto: 'El nivel 0 está lleno y llega otro volcado. Fíjate en el 40, que está en los dos tramos.',
					preparar: poner('10A 40B 60C 20D 30E 40F 70G 80H'), mostrar: poner('90I'),
					muestra: ['nivel0.lleno', 'mezcla.empieza', 'mezcla.menor', 'mezcla.repetida', 'mezcla.fin', 'volcar.escribe']
				},
				{
					titulo: 'Borrar es escribir', texto: 'El 20 se borra, pero en el disco sigue estando. Hasta que se compacta, no se libera nada.',
					preparar: poner('10A 20B 40C 30D 50E'), mostrar: [...borrar(20), buscar(20), compactar],
					muestra: ['borrar.tapa', 'volcar.escribe', 'buscar.lapida', 'mezcla.lapidaTira', 'mezcla.fin']
				},
				{
					titulo: 'Una lápida que aún hace falta', texto: 'La lápida del 20 llega al nivel 1, pero en el nivel 2 sigue habiendo un 20. ¿Se puede tirar ya?',
					preparar: [...poner('10A 20B 40C'), compactar, ...borrar(20), ...poner('30D 50E 40F 60G 70H 80I 90J')], mostrar: [...poner('17K'), buscar(20)],
					muestra: ['nivel0.lleno', 'mezcla.lapidaPasa', 'filtro.si', 'buscar.lapida']
				},
				{
					titulo: 'Buscar lo que no está', texto: 'Tres tramos y una clave que no está en ninguno. Los filtros evitan casi todas las lecturas, pero no siempre.',
					preparar: poner('10A 20B 40C 60D 20E 30F 40G 50H 25I 70J 80K 90L'), mostrar: [buscar(24)],
					muestra: ['filtro.no', 'filtro.si', 'buscar.falsaAlarma', 'buscar.noEsta']
				},
				{
					titulo: 'El nivel 1 también se llena', texto: 'La memoria se llena, el nivel 0 no tiene sitio y el nivel 1 se pasa de su tope: una sola escritura mueve casi todo el disco.', parametros: { capacidad: 2 },
					preparar: [...poner('10A 60B'), compactar, ...poner('20C 40D 30E 50F 70G 30H 10I 90J 25K')], mostrar: poner('80L'),
					muestra: ['nivel0.lleno', 'nivel1.desborda', 'mezcla.fin']
				}
			],
			retos: [
				{
					titulo: 'Borrado de verdad', texto: 'Consigue que del 20 no quede ni rastro: ni versiones viejas ni lápidas.', preparar: poner('10A 20B 40C 30D'), limite: 3,
					pista: 'Primero hay que marcarlo como borrado. Después, lograr que la marca y lo que tapa coincidan en una mezcla.',
					solucion: [...borrar(20), volcar, compactar], logrado: ({ modelo }) => modelo.versiones(20).length === 0 && modelo.versiones(10).length > 0
				},
				{
					titulo: 'Engañar al filtro', texto: 'Busca una clave que no esté en el disco y que, aun así, obligue a leer un tramo.', preparar: poner('10A 20B 40C 60D 20E 30F'), limite: 4,
					pista: 'Hace falta que otras claves hayan encendido sus dos casillas. Prueba con varias claves y mira qué barras se consultan.',
					solucion: [buscar(39)], logrado: ({ claves: pasos }) => pasos.includes('buscar.falsaAlarma') && pasos.includes('buscar.noEsta')
				}
			],
			casosLimite: [
				[buscar(1), volcar, compactar, ...borrar(1, 1), buscar(1), ...poner('1A 1B'), buscar(1), buscar(2), volcar, compactar, compactar, ['vaciar', {}]],
				[...borrar(1, 2, 3), compactar, buscar(1), ...poner('5A'), ...borrar(5), volcar, compactar],
				[...poner(Array.from({ length: 17 }, (_, i) => `${i}A`).join(' ')), ...borrar(16, 3), ...poner('3B'), compactar],
				{ parametros: { capacidad: 2 }, acciones: [...poner('9A 8B 7C 6D 5E 4F 3G 2H 1I 9J 8K 7L 6M 5N'), ...borrar(9, 8, 7, 6), compactar] }
			]
		}
	}
});
