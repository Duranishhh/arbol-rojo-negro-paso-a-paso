import { definir, texto } from '../../../nucleo/definir.js';
import { ListaGeneralizada } from './modelo.js';
import { escribir, inventar, nivelesDe, esDato } from './escritura.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const construir = (...listas) => listas.map(valor => ['construir', { valor }]);
const datosDe = m => m.texto.filter(esDato).join('');

const operaciones = {
	construir: {
		titulo: 'Construir', principal: true, ayuda: 'Escribe una lista con paréntesis y comas, como (a, (b, c), d).',
		campos: [texto('valor', 'Lista', {
			largo: 48, patron: /^(?!.*[\p{L}\d]{4})[\p{L}\d(),\s]+$/u, ayuda: 'usa paréntesis, comas y datos de hasta tres letras o cifras.', proponer: (m, azar) => inventar(azar)
		})]
	},
	profundidad: { titulo: 'Profundidad', ayuda: 'Cuántos paréntesis llega a haber uno dentro de otro.' },
	atomos: { titulo: 'Contar átomos', ayuda: 'Cuántos datos sueltos hay, también dentro de las sublistas.' },
	aplanar: { titulo: 'Aplanar', ayuda: 'Copia los átomos en una lista sin sublistas.' }
};

const reglas = [
	{
		texto: 'La marca dice la verdad: un átomo no tiene enlace hacia abajo, y una lista no guarda ningún dato suelto.',
		revisar: m => {
			const culpables = m.todos().filter(n => (n.marca === 'átomo' ? n.sub !== null || !esDato(n.v) : !n.v.startsWith('(')));
			return culpables.length === 0 || culpables;
		}
	},
	{
		texto: 'Siguiendo los enlaces se lee la misma lista que está escrita arriba.',
		revisar: m => m.escrita() === escribir(m.texto) || []
	}
];

export default definir({
	id: 'lista-generalizada',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'visitado', 'frontera'],
	variantes: {
		marcada: {
			titulo: 'Nodos con marca',
			resumen: 'Cada nodo lleva una marca que dice si guarda un dato o un enlace a otra lista.',
			modelo: ListaGeneralizada,
			dibujar,
			leyenda: { activo: 'Donde estamos, o lo que acaba de cambiar', frontera: 'Lista a medias', visitado: 'Ya recorrido' },
			operaciones,
			reglas,
			escenarios: [
				{ titulo: 'Una lista dentro de otra', texto: 'De los paréntesis a los nodos, leyendo de izquierda a derecha.', mostrar: construir('(a, (b, c), d)'), muestra: ['atomo.primero', 'sublista.detras', 'sublista.baja', 'atomo.dentro', 'cierra.sublista', 'atomo.detras', 'construir.fin'] },
				{ titulo: 'Medir la profundidad', texto: 'Se baja a cada sublista y se vuelve con su profundidad.', preparar: construir('(a, (b, (c)), (d))'), mostrar: [['profundidad', {}]], muestra: ['prof.baja', 'prof.termina', 'prof.sube', 'prof.noSube', 'prof.fin'] },
				{ titulo: 'Contar los átomos', texto: 'Las sublistas no cuentan; lo que llevan dentro, sí.', preparar: construir('((a, b), c, (d, e))'), mostrar: [['atomos', {}]], muestra: ['atomos.atomo', 'atomos.baja', 'atomos.vuelve', 'atomos.fin'] },
				{ titulo: 'Aplanar', texto: 'Los mismos átomos, en el mismo orden y sin sublistas.', preparar: construir('(a, (b, (c, d)), e)'), mostrar: [['aplanar', {}]], muestra: ['aplanar.primero', 'aplanar.baja', 'aplanar.copia', 'aplanar.vuelve', 'aplanar.fin'] },
				{ titulo: 'Una sublista vacía', texto: 'No tiene nada dentro, pero ocupa su nodo y añade profundidad.', mostrar: [...construir('((), a)'), ['profundidad', {}]], muestra: ['sublista.primero', 'cierra.vacia', 'prof.terminaVacia'] }
			],
			retos: [
				{
					titulo: 'Honda y sin nada', texto: 'Construye una lista de profundidad 3 que no tenga ningún átomo.', limite: 1,
					pista: 'Una sublista puede estar vacía, y puede llevar dentro otra igual.', solucion: construir('((()))'),
					logrado: ({ modelo }) => nivelesDe(modelo.texto) === 3 && datosDe(modelo) === ''
				},
				{
					titulo: 'Los mismos átomos, más hondo', texto: 'Construye otra lista que al aplanarla dé a, b, c, pero que tenga profundidad 3.', preparar: construir('(a, b, c)'), limite: 1,
					pista: 'Los paréntesis no cambian el orden de los átomos.', solucion: construir('(a, (b, (c)))'),
					logrado: ({ modelo }) => nivelesDe(modelo.texto) === 3 && datosDe(modelo) === 'abc'
				}
			],
			casosLimite: [
				[['profundidad', {}], ['atomos', {}], ['aplanar', {}], ...construir('()'), ['aplanar', {}]],
				[...construir('(a)'), ['profundidad', {}], ['atomos', {}], ['aplanar', {}], ...construir('((((a))))'), ['profundidad', {}], ['aplanar', {}]],
				construir('a, b', '(a, (b)', '(a), b)', '(a,, b)', '(a b)', '(a, )', '(, a)', '(((((a)))))', '(a, b, c, d, e, f, g, h, i, j)', ')', '(('),
				[...construir('(a, b, c, d, e, f, g, h, i)'), ['aplanar', {}], ...construir('((a, a), (a, a), a)'), ['atomos', {}], ...construir('(123, (abc, 7), ((x), (y)))'), ['profundidad', {}], ['aplanar', {}]]
			]
		}
	}
});
