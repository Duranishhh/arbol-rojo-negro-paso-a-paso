import { definir, texto } from '../../../nucleo/definir.js';
import { Editor } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const PALABRAS = ['sol', 'luna', 'mar', 'río', 'nube', 'pan', 'gato', 'azul', 'verde', 'lento', 'hoy', 'ayer', 'casa', 'árbol', 'viento', 'piedra'];

const palabra = texto('valor', 'Palabra', {
	largo: 8, patron: /^[\p{L}\d]+$/u, ayuda: 'una sola palabra, con letras o números.', proponer: (m, azar) => azar.elegir(PALABRAS)
});

const escribir = (...palabras) => palabras.map(valor => ['escribir', { valor }]);
const cambiar = valor => ['cambiar', { valor }];
const borrar = ['borrar', {}];
const deshacer = ['deshacer', {}];
const rehacer = ['rehacer', {}];

export default definir({
	id: 'deshacer-rehacer',
	textos,
	guia,
	estados: ['activo', 'nuevo'],
	variantes: {
		editor: {
			titulo: 'Un editor de texto',
			resumen: 'Un documento y dos pilas de acciones: lo que se puede deshacer y lo que se puede rehacer.',
			modelo: Editor,
			dibujar,
			contadores: { movimientos: 'Acciones movidas', cambios: 'Cambios en el documento' },
			parametros: { limite: { titulo: 'Acciones que recuerda', min: 3, max: 6, inicial: 5 } },
			operaciones: {
				escribir: { titulo: 'Escribir', principal: true, campos: [palabra], ayuda: 'Añade una palabra al final' },
				cambiar: { titulo: 'Cambiar', campos: [palabra], ayuda: 'Pone esa palabra en lugar de la última' },
				borrar: { titulo: 'Borrar', ayuda: 'Quita la última palabra' },
				deshacer: { titulo: 'Deshacer', frecuencia: 9, ayuda: 'Vuelve atrás una acción' },
				rehacer: { titulo: 'Rehacer', frecuencia: 7, ayuda: 'Repite la última acción deshecha' },
				vaciar: { titulo: 'Vaciar', ayuda: 'Empieza un documento nuevo' }
			},
			reglas: [
				{
					texto: 'Las acciones apuntadas, hechas en orden, dan el documento que se ve. Cuentan también las olvidadas.',
					revisar: m => m.reconstruido.map(p => p.v).join(' ') === m.texto
				},
				{
					texto: 'Después de hacer algo nuevo, la pila de rehacer está vacía.',
					revisar: m => !m.acabaDeHacer || m.deshechas.length === 0 || m.deshechas
				}
			],
			escenarios: [
				{
					titulo: 'Volver atrás y tomar otro camino', texto: 'Se deshacen dos palabras, se rehace una y se escribe otra cosa. ¿Qué pasa con «sol»?',
					preparar: escribir('hoy', 'hace', 'sol'), mostrar: [deshacer, deshacer, rehacer, ...escribir('frío')], muestra: ['deshacer.saca', 'deshacer.guarda', 'rehacer.guarda', 'hacer.tira']
				},
				{
					titulo: 'Recuperar lo borrado', texto: 'La acción se guardó la palabra, así que puede devolverla.',
					preparar: escribir('buenos', 'días'), mostrar: [borrar, deshacer, rehacer], muestra: ['apuntar.borrar', 'deshacer.borrar', 'rehacer.borrar']
				},
				{
					titulo: 'Cambiar una palabra por otra', texto: 'Para ir y volver hacen falta las dos palabras.',
					preparar: escribir('cielo', 'gris'), mostrar: [cambiar('azul'), deshacer], muestra: ['apuntar.cambiar', 'deshacer.cambiar']
				},
				{
					titulo: 'Hasta que no quede nada', texto: 'Se deshace una vez de más. Después, todo se puede rehacer.',
					preparar: escribir('hola'), mostrar: [deshacer, deshacer, rehacer, rehacer], muestra: ['deshacer.nada', 'rehacer.nada']
				},
				{
					titulo: 'Una memoria limitada', texto: 'La pila solo recuerda tres acciones. Al hacer la cuarta, la primera se olvida.', parametros: { limite: 3 },
					preparar: escribir('uno', 'dos', 'tres'), mostrar: [...escribir('cuatro'), deshacer], muestra: ['hacer.olvida']
				}
			],
			retos: [
				{
					titulo: 'Otro final', texto: 'Consigue que diga «hoy hace frío» sin usar Cambiar ni Borrar.', preparar: escribir('hoy', 'hace', 'sol'), limite: 2,
					pista: 'Hay otra forma de quitar «sol».', solucion: [deshacer, ...escribir('frío')],
					logrado: ({ modelo, operaciones }) => modelo.texto === 'hoy hace frío' && !operaciones.includes('cambiar') && !operaciones.includes('borrar')
				},
				{
					titulo: 'Dos y dos', texto: 'Deja dos acciones en cada pila.', preparar: escribir('uno', 'dos', 'tres'), limite: 3,
					pista: 'Entre las dos pilas hay tres acciones, y deshacer no crea ninguna. Hace falta una más.', solucion: [...escribir('cuatro'), deshacer, deshacer],
					logrado: ({ modelo }) => modelo.hechas.length === 2 && modelo.deshechas.length === 2
				}
			],
			casosLimite: [
				[deshacer, rehacer, borrar, cambiar('algo')],
				[...escribir('sol'), cambiar('sol'), cambiar('luna'), deshacer, rehacer, deshacer, deshacer, rehacer, rehacer],
				escribir('a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'),
				[...escribir('MMMMMMMM', 'WWWWWWWW', 'MMMMMMMM', 'WWWWWWWW', 'MMMMMMMM', 'WWWWWWWW', 'MMMMMMMM', 'WWWWWWWW'), cambiar('mmmmmmmm'), deshacer],
				// Palabras muy anchas en la hoja, cuando en las pilas ya solo quedan acciones cortas.
				{ parametros: { limite: 3 }, acciones: [...escribir(...Array(8).fill('MMMMMMMM')), ...['a', 'b', 'c', 'd', 'MMMMMMMM'].map(cambiar), deshacer] },
				[...escribir('uno', 'dos'), borrar, borrar, borrar, deshacer, deshacer, deshacer, deshacer, deshacer]
			]
		}
	}
});
