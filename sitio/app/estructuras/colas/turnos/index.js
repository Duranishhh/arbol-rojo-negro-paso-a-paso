import { definir, numero } from '../../../nucleo/definir.js';
import { Turnos, MAX_DURACION } from './modelo.js';
import { dibujarCompleto, dibujarCompacto } from './dibujo.js';
import textos from './textos.js';
import guia from './guia.js';

const anadir = (...duraciones) => duraciones.map(valor => ['anadir', { valor }]);
const darTurno = (veces = 1) => Array.from({ length: veces }, () => ['darTurno', {}]);
const ejecutar = ['ejecutar', {}];

const nadaSePierde = {
	texto: 'En cada proceso, lo que ha usado y lo que le falta suman lo que pidió.',
	revisar: m => {
		const mal = m.procesos.filter(p => m.linea.filter(c => c.proceso === p).length + p.trozos.length !== p.duracion);
		return mal.length === 0 || mal.map(p => `${p.id}.fila`);
	}
};

/** ¿Estaba alguien más en la cola justo antes del instante t? */
const alguienEsperaba = (m, proceso, t) => m.procesos.some(p => p !== proceso && p.llegada < t && (p.fin === null || p.fin > t));

const nadieAcapara = {
	texto: 'Nadie usa más de un turno seguido si había otros esperando.',
	revisar: m => {
		let seguidos = 0;
		const mal = m.linea.filter(({ proceso }, t) => {
			seguidos = m.linea[t - 1]?.proceso === proceso ? seguidos + 1 : 1;
			const empiezaOtroTurno = seguidos > 1 && (seguidos - 1) % m.turno === 0;
			return empiezaOtroTurno && alguienEsperaba(m, proceso, t);
		});
		return mal.length === 0 || mal.map(c => c.trozo);
	}
};

const turnos = {
	titulo: 'Por turnos',
	resumen: 'Todos los procesos pasan por el procesador, un turno cada uno, hasta que terminan.',
	modelo: Turnos,
	dibujar: dibujarCompleto,
	vistas: { completa: { titulo: 'Completa', dibujar: dibujarCompleto }, compacta: { titulo: 'Compacta', dibujar: dibujarCompacto } },
	vistaMovil: 'compacta',
	parametros: { turno: { titulo: 'Un turno dura', min: 1, max: 6, inicial: 2 } },
	contadores: { instantes: 'Instantes usados', cambios: 'Cambios de proceso' },
	operaciones: {
		anadir: { titulo: 'Añadir proceso', principal: true, frecuencia: 7, campos: [numero('valor', 'Instantes', { min: 1, max: MAX_DURACION })], ayuda: 'Los instantes de procesador que necesita' },
		darTurno: { titulo: 'Dar un turno', frecuencia: 8, ayuda: 'El primero de la cola usa el procesador un rato' },
		ejecutar: { titulo: 'Ejecutar todo', frecuencia: 2, ayuda: 'Un turno tras otro, hasta que no quede nadie' },
		vaciar: { titulo: 'Empezar de nuevo', frecuencia: 2 }
	},
	reglas: [nadaSePierde, nadieAcapara],
	escenarios: [
		{
			titulo: 'Una vuelta completa', texto: 'Cada uno usa su turno. Quien no termina vuelve al final.',
			preparar: anadir(5, 3, 2), mostrar: darTurno(3), muestra: ['turno.entra', 'turno.entero', 'turno.vuelve', 'turno.justo', 'turno.termina']
		},
		{
			titulo: 'Cuando sobra turno', texto: 'Al primero le falta muy poco. ¿Tiene que gastar el turno entero?', parametros: { turno: 3 },
			preparar: anadir(1, 4), mostrar: darTurno(2), muestra: ['turno.corto', 'turno.termina', 'turno.solo']
		},
		{
			titulo: 'Los cortos no esperan al largo', texto: 'Uno pide mucho y otros dos, poco. Todos acaban por turnos.',
			preparar: anadir(6, 1, 2), mostrar: [ejecutar], muestra: ['ejecutar.vuelve', 'ejecutar.termina', 'ejecutar.fin']
		},
		{
			titulo: 'Con un turno muy largo', texto: 'Los mismos procesos que en el ejemplo anterior. Compara cuánto esperan los cortos.', parametros: { turno: 6 },
			preparar: anadir(6, 1, 2), mostrar: [ejecutar], muestra: ['ejecutar.termina', 'ejecutar.fin']
		},
		{
			titulo: 'Con turnos de un instante', texto: 'Si todos piden lo mismo, repartir tanto los deja a todos para el final.', parametros: { turno: 1 },
			preparar: anadir(3, 3, 3), mostrar: [ejecutar], muestra: ['ejecutar.fin']
		},
		{
			titulo: 'Llega uno con todo en marcha', texto: 'No interrumpe a nadie: se pone a la cola y espera su primer turno.',
			preparar: [...anadir(4, 3), ...darTurno()], mostrar: [...anadir(2), ejecutar], muestra: ['anadir.final', 'ejecutar.fin']
		}
	],
	retos: [
		{
			titulo: 'Entrar y terminar', texto: 'Añade un proceso que termine en su primer turno, antes que los otros dos.', parametros: { turno: 3 }, preparar: anadir(5, 6), limite: 4,
			pista: 'Tiene que bastarle con un turno. Y hay que dejar que le llegue.', solucion: [...anadir(2), ...darTurno(3)],
			logrado: ({ modelo: { procesos } }) => procesos.length === 3 && procesos[2].fin !== null && procesos[0].fin === null && procesos[1].fin === null
		},
		{
			titulo: 'Dos turnos seguidos', texto: 'Consigue que un proceso use dos turnos seguidos.', preparar: anadir(2, 6), limite: 3,
			pista: 'Solo puede pasar si no espera nadie más.', solucion: darTurno(3),
			logrado: ({ modelo: { linea, turno } }) => linea.some((c, t) => t >= turno && linea.slice(t - turno, t).every(otro => otro.proceso === c.proceso))
		}
	],
	casosLimite: [
		[...darTurno(), ejecutar, ['vaciar', {}], ...anadir(1), ...darTurno(2)],
		[...anadir(8, 8, 8, 1), ejecutar, ...anadir(1)],
		[...anadir(8, 8, 5, 8, 3), ejecutar],
		[...anadir(1, 1, 1, 1, 1, 1), ejecutar, ejecutar]
	]
};

export default definir({
	id: 'turnos',
	textos,
	guia,
	estados: ['activo', 'nuevo', 'encontrado'],
	leyenda: { activo: 'Lo que pasa ahora', nuevo: 'Acaba de llegar', encontrado: 'Ha terminado' },
	variantes: { turnos }
});
