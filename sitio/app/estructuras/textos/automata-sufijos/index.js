import { definir, texto } from '../../../nucleo/definir.js';
import { AutomataSufijos, MAX_LETRAS } from './modelo.js';
import { dibujarTumbado, dibujarDePie } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const campo = proponer => texto('letras', 'Letras', { largo: MAX_LETRAS, minusculas: true, patron: /^[a-zñ]+$/i, ayuda: 'solo letras sin tilde, sin espacios ni números.', proponer });

/** Casi siempre una letra, y a menudo repetida: es cuando pasan cosas. */
const paraAgregar = campo((m, azar) => Array.from({ length: azar.real() < 0.85 ? 1 : azar.entre(2, 5) }, () => azar.elegir('aabbbcd')).join(''));

/** Casi siempre un trozo que está; a veces, con una letra cambiada. */
const paraBuscar = (m, azar) => {
	if (m.texto === '' || azar.real() < 0.1) {
		return azar.elegir(['a', 'b', 'ab', 'x']);
	}
	const desde = azar.entero(m.texto.length);
	const trozo = m.texto.slice(desde, desde + azar.entre(1, 4));
	return azar.real() < 0.25 ? trozo + azar.elegir('abc') : trozo;
};

const agregar = (...tandas) => tandas.map(letras => ['agregar', { letras }]);
const con = (operacion, letras) => [[operacion, { letras }]];

const todosOCulpables = mal => mal.length === 0 || mal;

const reglas = [
	{
		texto: 'Leyendo el nombre de un estado desde el inicio, flecha a flecha, se llega a ese estado.',
		revisar: m => todosOCulpables(m.estados.filter(e => m.seguir(e.texto) !== e))
	},
	{
		texto: 'El enlace de sufijo de cada estado lleva a un final suyo más corto.',
		revisar: m => todosOCulpables(m.estados.filter(e => e !== m.inicio && !(e.enlace && e.enlace.texto.length < e.texto.length && e.texto.endsWith(e.enlace.texto))))
	},
	{
		texto: 'Sin contar el inicio, nunca hay más estados que el doble de las letras.',
		revisar: m => m.estados.length - 1 <= 2 * Math.max(...m.estados.map(e => e.texto.length))
	}
];

export default definir({
	id: 'automata-sufijos',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'solucion', 'error'],
	variantes: {
		clasico: {
			titulo: 'Letra a letra',
			resumen: 'El texto crece por el final y el autómata se retoca con cada letra.',
			modelo: AutomataSufijos,
			dibujar: dibujarTumbado,
			vistas: { tumbado: { titulo: 'En horizontal', dibujar: dibujarTumbado }, dePie: { titulo: 'En vertical', dibujar: dibujarDePie } },
			vistaMovil: 'dePie',
			ajustes: { enlaces: { titulo: 'Mostrar los enlaces de sufijo', inicial: true }, trozos: { titulo: 'Mostrar hasta qué trozo guarda cada estado', inicial: true } },
			leyenda: { nuevo: 'Recién puesto', encontrado: 'Final del texto, o encontrado', solucion: 'Camino leído', error: 'No hay flecha con esta letra' },
			contadores: { creados: 'Estados creados', flechas: 'Flechas', saltos: 'Saltos por enlaces' },
			operaciones: {
				agregar: { titulo: 'Añadir', principal: true, campos: [paraAgregar], ayuda: 'Una letra se cuenta paso a paso. Si escribes varias, un paso por letra' },
				buscar: { titulo: 'Buscar', campos: [campo(paraBuscar)], ayuda: 'Dice si un trozo está en el texto' },
				contarApariciones: { titulo: 'Contar apariciones', campos: [campo(paraBuscar)], ayuda: 'Cuántas veces aparece un trozo' },
				contarTrozos: { titulo: 'Contar trozos', ayuda: 'Cuántos trozos distintos tiene el texto', frecuencia: 2 },
				vaciar: { titulo: 'Vaciar', frecuencia: 2 }
			},
			reglas,
			escenarios: [
				{
					titulo: 'Un estado que hay que separar', texto: 'En «abc», la «b» siempre venía detrás de la «a». Al añadir otra «b», deja de ser así.',
					preparar: agregar('abc'), mostrar: agregar('b'), muestra: ['agregar.masLargo', 'agregar.para', 'separar.copia', 'separar.flecha', 'separar.enlaceNuevo']
				},
				{
					titulo: 'Dos flechas que cambiar', texto: 'De «abcb» a «abcbc»: al separar «bc», más de un estado apuntaba a donde no debía.',
					preparar: agregar('abcb'), mostrar: agregar('c'), muestra: ['separar.motivo', 'separar.flecha', 'separar.otraFlecha', 'separar.enlaceViejo']
				},
				{
					titulo: 'Sin separar nada', texto: 'Una «a» detrás de otra encaja a la primera. Y una letra nueva recorre todos los finales.',
					preparar: agregar('aa'), mostrar: agregar('a', 'b'), muestra: ['enlace.sirve', 'agregar.salta', 'enlace.nueva']
				},
				{
					titulo: '¿Está este trozo?', texto: 'Dos búsquedas en «abcbc», una que acaba bien y otra que se queda sin flecha.', ajustes: { enlaces: false },
					preparar: agregar('abcbc'), mostrar: [...con('buscar', 'bcb'), ...con('buscar', 'cbb')], muestra: ['buscar.sigue', 'buscar.siDentro', 'buscar.falta']
				},
				{
					titulo: 'Cuántas veces sale «ana» en «banana»', texto: 'Los enlaces de sufijo llevan a cada sitio donde termina.',
					preparar: agregar('banana'), mostrar: con('contarApariciones', 'ana'), muestra: ['apariciones.llega', 'apariciones.separado', 'apariciones.otra', 'apariciones.fin']
				},
				{
					titulo: 'El texto que más estados pide', texto: 'En «abbbbb», desde la segunda «b», cada letra separa un estado. Después contamos sus trozos.',
					mostrar: [...agregar('abbbbb'), ['contarTrozos', {}]], muestra: ['seguidas.separa', 'trozos.ejemplo', 'trozos.fin']
				}
			],
			retos: [
				{
					titulo: 'El peor texto', texto: 'Escribe un texto de cuatro letras que necesite siete estados, contando el inicio.', limite: 4,
					pista: 'Tiene que separarse un estado con la tercera letra y otro con la cuarta.', solucion: agregar('abbb'),
					logrado: ({ modelo }) => modelo.texto.length === 4 && modelo.estados.length === 7
				},
				{
					titulo: 'Nada que separar', texto: 'Escribe un texto de cinco letras que use solo dos distintas, sin que se separe ningún estado.', limite: 5,
					pista: 'Cada letra tiene que ser nueva o continuar algo que ya se había leído desde el principio del texto.', solucion: agregar('ababa'),
					logrado: ({ modelo }) => modelo.texto.length === 5 && new Set(modelo.texto).size === 2 && modelo.estados.every(e => !e.separado)
				}
			],
			casosLimite: [
				[['contarTrozos', {}], ...con('buscar', 'a'), ...con('contarApariciones', 'a'), ['vaciar', {}]],
				[...agregar('a'), ['contarTrozos', {}], ...con('buscar', 'a'), ...con('buscar', 'aa'), ...con('contarApariciones', 'a')],
				// Llenarlo: letra a letra, de golpe y con letras de más.
				[...agregar(...'abcdefgh', 'i', 'ij'), ['contarTrozos', {}], ...con('buscar', 'abcdefgh')],
				[...agregar('aabbaabbab'), ...con('contarApariciones', 'aabb')],
				[...agregar('aaaaaaaa'), ...con('contarApariciones', 'a'), ['contarTrozos', {}]],
				[...agregar('abbbbbbb'), ...con('contarApariciones', 'b'), ...con('contarApariciones', 'abb'), ...con('buscar', 'bbbbbbbb')],
				agregar(...'mississi'), agregar(...'abcbcabc')
			]
		}
	}
});
