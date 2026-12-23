import { definir, presente, lista } from '../../../nucleo/definir.js';
import { HashPerfecto, MAXIMO, PRIMO, aplicar, cuantas } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const construir = (...claves) => ['construir', { claves }];
const buscar = clave => ['buscar', { clave }];

const CLAVE = { min: 0, max: PRIMO - 1 };
/** El ejemplo del libro de Cormen, Leiserson, Rivest y Stein. */
const LIBRO = [10, 22, 37, 40, 52, 60, 70, 72, 75];

/** Claves guardadas en un sitio distinto del que dan las funciones. */
const descolocadas = m => m.cubetas.flatMap((c, j) => {
	const lejos = d => aplicar(m.reparto, d.v, m.cubetas.length).resto !== j;
	const malCasilla = (d, i) => c.funcion !== null && aplicar(c.funcion, d.v, c.casillas.length).resto !== i;
	return [...c.claves.filter(lejos), ...(c.casillas || []).filter((d, i) => d && (lejos(d) || malCasilla(d, i)))];
});

export default definir({
	id: 'hash-perfecto',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'encontrado', 'descartado', 'error'],
	variantes: {
		niveles: {
			titulo: 'De dos niveles',
			resumen: 'Una función reparte las claves en cubetas y, en cada cubeta, otra las separa.',
			modelo: HashPerfecto,
			dibujar,
			parametros: {
				multiplicar: { titulo: 'Primera función: multiplicar por', min: 1, max: PRIMO - 1, inicial: 3 },
				sumar: { titulo: 'Primera función: sumar', min: 0, max: PRIMO - 1, inicial: 42 }
			},
			contadores: { funciones: 'Funciones probadas', choques: 'Colisiones en el segundo nivel' },
			leyenda: { error: 'Chocan' },
			operaciones: {
				construir: {
					titulo: 'Construir', principal: true, frecuencia: 4, campos: [lista('claves', 'Claves', { ...CLAVE, maximo: MAXIMO })],
					ayuda: `Hace la tabla desde cero con estas claves: de 1 a ${MAXIMO} números entre 0 y ${PRIMO - 1}.`
				},
				buscar: { titulo: 'Buscar', campos: [presente(m => m.claves(), { nombre: 'clave', titulo: 'Clave', ...CLAVE })] }
			},
			reglas: [
				{ texto: 'En las tablas secundarias no hay colisiones.', revisar: m => !m.choque || [m.choque.clave, m.choque.otra] },
				{
					texto: 'Cada clave está donde dicen las funciones.',
					revisar: m => {
						const malas = descolocadas(m);
						return malas.length === 0 || malas;
					}
				},
				{ texto: 'Cada tabla secundaria tiene tantas casillas como sus claves multiplicadas por sí mismas.', revisar: m => m.cubetas.every(c => !c.casillas || c.casillas.length === cuantas(c) ** 2) },
				{ texto: 'El segundo nivel ocupa menos de cuatro casillas por clave.', revisar: m => m.cubetas.length === 0 || m.cabe() }
			],
			escenarios: [
				{
					titulo: 'Construir los dos niveles', texto: 'Siete claves se reparten en cubetas, y cada cubeta busca una función que separe a las suyas.',
					mostrar: [construir(53, 68, 55, 80, 88, 63, 25)], muestra: ['reparto.colision', 'espacio.vale', 'segundo.solas', 'segundo.choca', 'segundo.otra', 'segundo.completa', 'construir.fin']
				},
				{
					titulo: 'Dos saltos y una comparación', texto: 'Una clave que está y tres que no: cada una acaba de una manera.', preparar: [construir(...LIBRO)],
					mostrar: [buscar(75), buscar(1), buscar(25), buscar(3)], muestra: ['buscar.si', 'buscar.otra', 'buscar.hueco', 'buscar.vacia']
				},
				{
					titulo: 'Un reparto que no sirve', texto: 'Casi todas las claves caen en la misma cubeta y pedirían demasiado espacio. Hay que repartir de nuevo.', parametros: { multiplicar: 1, sumar: 0 },
					mostrar: [construir(6, 12, 18, 24, 30, 37)], muestra: ['espacio.excede', 'reparto.otra', 'espacio.vale', 'construir.fin']
				},
				{
					titulo: 'Llega una clave nueva', texto: 'A 22 le toca una casilla ocupada. No se puede añadir sin más: hay que construir la tabla otra vez, con ella incluida.', preparar: [construir(14, 35, 52, 81)],
					mostrar: [buscar(22), construir(14, 35, 52, 81, 22), buscar(22)], muestra: ['buscar.otra', 'construir.deNuevo', 'construir.fin', 'buscar.si']
				}
			],
			retos: [
				{
					titulo: 'Un reparto imposible', texto: 'La primera función multiplica por 1 y suma 0. Elige cuatro claves con las que ese reparto no sirva.', parametros: { multiplicar: 1, sumar: 0 }, limite: 1,
					pista: 'Tienen que caer las cuatro en la misma cubeta. Con cuatro cubetas, sumar 4 a una clave no cambia su resto.', solucion: [construir(3, 7, 11, 15)],
					logrado: ({ modelo, claves }) => modelo.cubetas.length === 4 && claves.includes('espacio.excede')
				}
			],
			casosLimite: [
				[buscar(5), construir(5), buscar(5), buscar(6)],
				[construir(7, 7, 7), construir(0, 100), buscar(0), buscar(100), buscar(50)],
				[construir(0, 1, 2, 3, 4, 5, 6, 7, 8, 9), buscar(9), buscar(10)],
				{ parametros: { multiplicar: 1, sumar: 0 }, acciones: [construir(0, 10, 20, 30, 40, 50, 60, 70, 80, 90), buscar(90)] }
			]
		}
	}
});
