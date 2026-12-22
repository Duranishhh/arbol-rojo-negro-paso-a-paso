import { definir, texto } from '../../../nucleo/definir.js';
import { Comprobador } from './modelo.js';
import { dibujar } from './dibujo.js';
import { PAREJAS, abre, cierra } from './simbolos.js';
import { inventarTexto } from './inventar.js';
import textos from './textos.js';
import guia from './guia.js';

const comprobar = valor => ['comprobar', { valor }];

const campo = texto('valor', 'Texto', { largo: 40, vacio: true, proponer: (m, azar) => inventarTexto(azar) });

// ---- Reglas -------------------------------------------------------------------

/** Lo que queda de lo ya atendido al tachar, una y otra vez, las parejas que están juntas. */
function sinCerrar(m) {
	let resto = m.simbolos.slice(0, m.atendidos).filter(s => abre(s) || cierra(s)).map(s => s.v).join('');
	for (let antes = null; antes !== resto;) {
		antes = resto;
		PAREJAS.forEach(pareja => { resto = resto.replace(pareja.join(''), ''); });
	}
	return resto;
}

const pilaExacta = {
	texto: 'En la pila está todo lo abierto y sin cerrar, en el orden en que se abrió.',
	revisar: m => m.pila.map(s => s.v).join('') === sinCerrar(m) || m.pila
};

const sinCruces = {
	texto: 'Dos uniones nunca se cruzan: van una dentro de otra o una después de otra.',
	revisar: m => {
		const cruzadas = m.parejas.filter(p => m.parejas.some(q => p.abre.lugar < q.abre.lugar && q.abre.lugar < p.cierra.lugar && p.cierra.lugar < q.cierra.lugar));
		return cruzadas.length === 0 || cruzadas;
	}
};

// ---- Para los retos -----------------------------------------------------------

const cuantos = (m, simbolo) => m.simbolos.filter(s => s.v === simbolo).length;
const mismasCuentas = m => PAREJAS.every(([a, c]) => cuantos(m, a) === cuantos(m, c));

export default definir({
	id: 'simbolos-balanceados',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'solucion', 'error'],
	leyenda: { activo: 'Pareja que acaba de encajar', nuevo: 'Se abre y espera', solucion: 'Todo encaja', error: 'Lo que está mal' },
	variantes: {
		texto: {
			titulo: 'Comprobar un texto',
			resumen: 'Se lee símbolo a símbolo; la pila guarda lo que falta por cerrar.',
			modelo: Comprobador,
			dibujar,
			contadores: { leidos: 'Símbolos leídos' },
			operaciones: { comprobar: { titulo: 'Comprobar', principal: true, campos: [campo], ayuda: 'Escribe paréntesis, corchetes y llaves, con lo que quieras en medio. Los espacios no cuentan.' } },
			reglas: [pilaExacta, sinCruces],
			escenarios: [
				{ titulo: 'Todo encaja', texto: 'Uno dentro de otro y uno después de otro: cada cierre encuentra a su pareja en la cima.', mostrar: [comprobar('{[()]()}')], muestra: ['abre.primera', 'abre.dentro', 'cierra.mira', 'cierra.encaja', 'fin.bien'] },
				{ titulo: 'Se cruzan', texto: 'Hay un cierre para cada uno, pero llegan en mal orden.', mostrar: [comprobar('([)]')], muestra: ['error.cruzado'] },
				{ titulo: 'Falta un cierre', texto: 'Se lee entero sin ningún problema. El fallo aparece al mirar la pila.', mostrar: [comprobar('(()')], muestra: ['fin.falta'] },
				{ titulo: 'Sobra un cierre', texto: 'Llega un cierre cuando ya no queda nadie esperando.', mostrar: [comprobar('())')], muestra: ['error.sobra'] },
				{ titulo: 'Una fórmula', texto: 'Los números, las letras y los signos se pasan de largo.', mostrar: [comprobar('5×(a+[b−2])')], muestra: ['otros', 'cierra.encaja', 'fin.bien'] },
				{ titulo: 'Sin nada que emparejar', texto: 'Una palabra suelta y un texto vacío. ¿Están bien?', mostrar: [comprobar('hola'), comprobar('')], muestra: ['sinSimbolos', 'vacio'] }
			],
			retos: [
				{
					titulo: 'Las cuentas salen y está mal', texto: 'Escribe un texto que esté mal, aunque tenga tantos de abrir como de cerrar de cada tipo.', limite: 1,
					pista: 'Hay dos caminos: que se crucen dos parejas o que algo se cierre antes de abrirse.', solucion: [comprobar('[(])')],
					logrado: ({ modelo: m }) => m.correcto === false && mismasCuentas(m)
				},
				{
					titulo: 'Tres esperando', texto: 'Con seis símbolos, consigue que la pila llegue a tener tres a la vez y que el texto esté bien.', limite: 1,
					pista: 'Si tres esperan a la vez, los tres se han abierto antes de cerrar ninguno.', solucion: [comprobar('[({})]')],
					logrado: ({ modelo: m, claves }) => m.correcto && m.simbolos.length === 6 && claves.slice(1, 4).every(c => c.startsWith('abre.'))
				}
			],
			casosLimite: [
				[comprobar(')')],
				[comprobar('(')],
				[comprobar('{[('), comprobar('((((((((')],
				[comprobar('(((((((())))))))'), comprobar('()()()()()()()()')],
				[comprobar('( a + b ) × [ c ]'), comprobar('((((((((((((((((('), comprobar('abc)')],
				[comprobar('WWWW(MMMM)∞'), comprobar('   ')]
			]
		}
	}
});
