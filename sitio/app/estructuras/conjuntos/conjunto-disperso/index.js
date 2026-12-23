import { definir, numero, presente } from '../../../nucleo/definir.js';
import { ConjuntoDisperso, enDisperso } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const hacer = operacion => (...valores) => valores.map(valor => [operacion, { valor }]);
const anadir = hacer('anadir');
const quitar = hacer('quitar');
const consultar = hacer('consultar');
const vaciar = ['vaciar', {}];
const elegir = ['elegir', {}];
const recorrer = ['recorrer', {}];

const limites = { min: 0, max: m => m.universo - 1 };
const deDentro = presente(m => m.valores, { ...limites, proponer: (m, azar) => (m.cuantos > 0 && azar.real() < 0.6 ? azar.elegir(m.valores) : azar.entero(m.universo)) });
const cualquiera = numero('valor', 'Número', { ...limites, proponer: (m, azar) => azar.entero(m.universo) });

const sinCulpables = culpables => culpables.length === 0 || culpables;

export default definir({
	id: 'conjunto-disperso',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'visitado', 'descartado'],
	leyenda: { activo: 'Lo que se mira o acaba de cambiar', comparando: 'Está otro en su lugar', nuevo: 'Recién escrito', borrar: 'El que se va a quitar', visitado: 'Ya leído', descartado: 'Señala fuera' },
	variantes: {
		dosArreglos: {
			titulo: 'Denso y disperso',
			resumen: 'Un arreglo con los que están y otro que dice dónde está cada uno.',
			modelo: ConjuntoDisperso,
			dibujar,
			parametros: {
				universo: { titulo: 'Números posibles', min: 6, max: 16, inicial: 10 },
				memoria: { titulo: 'Al empezar', opciones: [['ceros', 'Todo a 0'], ['basura', 'Con basura']], inicial: 'ceros' }
			},
			operaciones: {
				anadir: { titulo: 'Añadir', principal: true, campos: [cualquiera] },
				quitar: { titulo: 'Quitar', campos: [deDentro], frecuencia: 6 },
				consultar: { titulo: '¿Está?', campos: [deDentro], frecuencia: 6, ayuda: 'Pregunta si un número está dentro' },
				elegir: { titulo: 'Uno al azar', frecuencia: 2, ayuda: 'Elige uno de los de dentro, todos con la misma suerte' },
				recorrer: { titulo: 'Recorrer', frecuencia: 2 },
				vaciar: { titulo: 'Vaciar', ayuda: 'Los quita todos sin borrar ninguna casilla' }
			},
			reglas: [
				{
					texto: 'La casilla de cada número de dentro dice la posición en la que está.',
					revisar: m => sinCulpables(m.dentro.filter((d, i) => m.disperso[d.v] !== i).map(d => enDisperso(d.v)))
				},
				{
					texto: 'Entre las posiciones que valen no hay ningún número repetido.',
					revisar: m => sinCulpables(m.dentro.filter((d, i) => m.valores.indexOf(d.v) !== i))
				}
			],
			escenarios: [
				{ titulo: 'Añadir uno y encontrarlo', texto: 'Se escribe en los dos arreglos, y para encontrarlo basta con dos miradas.', preparar: anadir(5, 1), mostrar: [...anadir(4), ...consultar(4)], muestra: ['anadir.denso', 'anadir.disperso', 'anadir.cuenta', 'consultar.vale', 'consultar.esta'] },
				{ titulo: 'Quitar uno de en medio', texto: 'El último ocupa su sitio. Después se pregunta por el que se fue, cuya casilla no se ha borrado.', preparar: anadir(1, 5, 8, 4), mostrar: [...quitar(5), ...consultar(5)], muestra: ['quitar.tapa', 'quitar.avisa', 'quitar.cuenta', 'consultar.otro'] },
				{ titulo: 'Vaciar sin borrar nada', texto: 'Solo cambia la cuenta. Todo sigue escrito y, aun así, ninguna respuesta falla.', preparar: anadir(6, 2, 7), mostrar: [vaciar, ...anadir(4), ...consultar(6, 7)], muestra: ['vaciar', 'consultar.otro', 'consultar.fuera'] },
				{ titulo: 'Quitar el último', texto: 'El caso fácil: no hay que mover a nadie.', preparar: anadir(3, 9, 6), mostrar: [...quitar(6), ...consultar(6)], muestra: ['quitar.ultimo', 'consultar.fuera'] },
				{ titulo: 'Una memoria llena de basura', texto: 'Nadie ha limpiado las casillas antes de empezar, y no importa.', parametros: { memoria: 'basura' }, preparar: anadir(7, 2), mostrar: [...anadir(3), ...consultar(0, 5)], muestra: ['anadir.disperso', 'consultar.fuera', 'consultar.otro'] },
				{ titulo: 'Uno al azar, y todos', texto: 'Sin huecos, sortear es inmediato, y recorrer no pierde el tiempo con los que no están.', parametros: { universo: 16 }, preparar: [...anadir(11, 3, 14, 6), ...quitar(11)], mostrar: [elegir, recorrer], muestra: ['elegir.sortea', 'elegir.sale', 'recorrer.lee', 'recorrer.fin'] }
			],
			retos: [
				{
					titulo: 'Señala fuera', texto: 'Haz una pregunta que se responda con la primera comprobación, sin llegar a mirar el denso.', preparar: anadir(5, 1, 4), limite: 2,
					pista: 'La casilla tiene que señalar una posición que ya no valga. Primero hay que quitar a alguien, y no sirve cualquiera.',
					solucion: [...quitar(4), ...consultar(4)], logrado: ({ claves }) => claves.includes('consultar.fuera')
				},
				{
					titulo: 'Un 2 en cabeza', texto: 'Con dos operaciones, consigue que el 2 quede en la posición 0 del denso.', preparar: anadir(5, 8, 2, 6), limite: 2,
					pista: 'El que tapa un hueco es siempre el último. Consigue primero que el último sea el 2.',
					solucion: quitar(6, 5), logrado: ({ modelo }) => modelo.valores[0] === 2
				}
			],
			casosLimite: [
				[...consultar(0), ...quitar(0), vaciar, elegir, recorrer, ...anadir(0, 0), ...consultar(0), recorrer, elegir, ...quitar(0), ...consultar(0)],
				{ parametros: { universo: 6 }, acciones: [...anadir(5, 4, 3, 2, 1, 0, 3), ...consultar(0), recorrer, ...quitar(0, 5, 3), vaciar, ...anadir(5), ...consultar(4)] },
				{ parametros: { universo: 16, memoria: 'basura' }, acciones: [...consultar(3), ...quitar(9), ...anadir(...Array.from({ length: 16 }, (_, i) => i)), ...quitar(7), vaciar, ...anadir(9), ...consultar(3)] }
			]
		}
	}
});
