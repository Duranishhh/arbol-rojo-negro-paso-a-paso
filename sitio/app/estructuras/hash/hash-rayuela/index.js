import { definir, numero, presente } from '../../../nucleo/definir.js';
import { HashRayuela } from './modelo.js';
import { dibujar } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const insertar = (...claves) => claves.map(clave => ['insertar', { clave }]);
const buscar = clave => ['buscar', { clave }];
const eliminar = clave => ['eliminar', { clave }];

const CLAVE = { min: 0, max: 999 };
const guardada = presente(m => m.claves.map(d => d.v), { nombre: 'clave', titulo: 'Clave', ...CLAVE });

const operaciones = {
	insertar: { titulo: 'Insertar', principal: true, campos: [numero('clave', 'Clave', CLAVE)], ayuda: 'Si el hueco queda lejos, lo acerca a saltos' },
	buscar: { titulo: 'Buscar', campos: [guardada], ayuda: 'Mira solo las casillas que marca el mapa' },
	eliminar: { titulo: 'Eliminar', campos: [guardada], ayuda: 'Vacía la casilla y quita su marca' },
	vaciar: { titulo: 'Vaciar' }
};

const reglas = [
	{
		texto: 'Ninguna clave está fuera del vecindario de su casilla natural.',
		revisar: m => {
			const lejos = m.casillas.filter((dato, i) => dato && !m.cabeEn(m.naturalDe(dato.v), i));
			return lejos.length === 0 || lejos;
		}
	},
	{
		texto: 'Cada mapa señala sus claves: ni falta una marca ni sobra ninguna.',
		revisar: m => {
			const mal = m.mapas.flatMap((mapa, natural) => m.vecinas(natural).filter((i, b) => mapa[b] !== (m.casillas[i] !== null && m.naturalDe(m.casillas[i].v) === natural)));
			return mal.length === 0 || mal.map(i => `t[${i}]`);
		}
	},
	{ texto: 'Una misma clave no aparece dos veces.', revisar: m => new Set(m.claves.map(d => d.v)).size === m.claves.length }
];

export default definir({
	id: 'hash-rayuela',
	textos,
	guia,
	estados: ['activo', 'comparando', 'nuevo', 'encontrado', 'borrar', 'descartado', 'error'],
	variantes: {
		mapa: {
			titulo: 'Con mapa de marcas',
			resumen: 'Cada casilla recuerda en qué sitios cercanos viven sus claves.',
			modelo: HashRayuela,
			dibujar,
			leyenda: { comparando: 'La clave que se está mirando', descartado: 'Se queda fuera', error: 'Hueco que nadie puede ocupar' },
			contadores: { sondeos: 'Casillas miradas', marcas: 'Marcas cambiadas' },
			parametros: {
				casillas: { titulo: 'Casillas', min: 8, max: 12, inicial: 10 },
				vecindario: { titulo: 'Vecindario', opciones: [[3, '3 casillas'], [4, '4 casillas']], inicial: 4 }
			},
			ajustes: { naturales: { titulo: 'Ver casillas naturales', inicial: false } },
			operaciones,
			reglas,
			escenarios: [
				{
					titulo: 'Acercar el hueco', texto: 'A 24 le toca la 4, y la casilla vacía más próxima está demasiado lejos.', preparar: insertar(34, 14, 45, 26),
					mostrar: insertar(24), muestra: ['mapa.revisa', 'hueco.lejos', 'salto.no', 'salto.si', 'salto.mapa', 'insertar.entra', 'insertar.marca']
				},
				{
					titulo: 'Dos saltos seguidos', texto: 'Con uno no basta: dos claves tienen que hacer sitio.', preparar: insertar(34, 14, 54, 45, 26),
					mostrar: insertar(24), muestra: ['salto.mapa.lejos', 'salto.mapa', 'insertar.entra']
				},
				{
					titulo: 'Buscar mirando solo las marcas', texto: 'Una que está, una que no y otra que se descarta sin mirar ninguna clave.', preparar: insertar(34, 45, 14, 54, 27, 16),
					mostrar: [buscar(54), buscar(24), buscar(38)], muestra: ['buscar.mapa', 'buscar.otra', 'buscar.si', 'buscar.no', 'buscar.mapaVacio']
				},
				{
					titulo: 'Eliminar sin dejar señales', texto: 'Se saca 14, y 54 se sigue encontrando aunque quede un hueco en medio.', preparar: insertar(34, 14, 54, 28),
					mostrar: [eliminar(14), buscar(54)], muestra: ['eliminar.saca', 'eliminar.mapa', 'buscar.si']
				},
				{
					titulo: 'Una más de las que caben', texto: 'La quinta clave de la 4 obliga a agrandar una tabla con seis casillas vacías.', preparar: insertar(34, 24, 64, 54),
					mostrar: insertar(44), muestra: ['mapa.lleno', 'crecer.tabla', 'crecer.reparte', 'insertar.marca']
				},
				{
					titulo: 'Nadie puede saltar', texto: 'El vecindario de la 5 no está agotado, pero no hay forma de acercar el hueco.', preparar: insertar(34, 14, 54, 45, 15),
					mostrar: insertar(25), muestra: ['hueco.lejos', 'salto.no', 'salto.nadie', 'crecer.tabla']
				}
			],
			retos: [
				{
					titulo: 'Que se muevan dos', texto: 'Con una sola clave, haz que otras dos tengan que saltar.', preparar: insertar(31, 11, 21, 42, 13), limite: 1,
					pista: 'La primera casilla vacía es la 6. Cuanto más atrás esté la casilla natural de tu clave, más tendrá que retroceder el hueco.', solucion: insertar(51),
					logrado: ({ claves }) => claves.filter(c => c === 'salto.si').length >= 2
				},
				{
					titulo: 'Crecer casi vacía', texto: 'Haz que la tabla tenga que crecer cuando solo hay cuatro claves dentro.', preparar: insertar(7, 17), limite: 3,
					pista: 'Un vecindario se agota con cuatro claves que tengan la misma casilla natural.', solucion: insertar(27, 37, 47),
					logrado: ({ modelo, claves }) => claves.includes('crecer.reparte') && modelo.claves.length === 5
				}
			],
			casosLimite: [
				[buscar(3), eliminar(3), ['vaciar', {}], ...insertar(5, 5), eliminar(5), ...insertar(5), ['vaciar', {}]],
				[...insertar(9, 19, 8, 29, 0, 18), buscar(29), eliminar(19), ...insertar(39, 28)],
				insertar(20, 40, 60, 80, 100, 120),
				{ parametros: { casillas: 8, vecindario: 3 }, acciones: insertar(...Array.from({ length: 18 }, (_, i) => i), 100) },
				{ parametros: { casillas: 12 }, acciones: insertar(...Array.from({ length: 26 }, (_, i) => i * 5)) }
			]
		}
	}
});
