import { CELDA, medir } from '../../../vista/medidas.js';
import { mostrar } from '../../../nucleo/textos.js';

// Dos punteros en casillas vecinas caben uno al lado del otro.
const ANCHO = 50;
// Alturas contadas desde el centro de una fila de casillas.
const TRAMO = -38;
const REGLA = -56;
const FUERA = -108;
const ENTRE_FILAS = 180;

export const dibujarFila = (l, m) => dibujar(l, m, m.capacidad);
export const dibujarPartida = (l, m) => dibujar(l, m, Math.ceil(m.capacidad / 2));

/** Las casillas en una o dos filas; encima, el valor que se busca y la zona que queda. */
function dibujar(l, m, porFila) {
	const w = anchoCasilla(m);
	const filas = Math.ceil(m.capacidad / porFila);
	const sitio = i => {
		// Los dos extremos que no existen también tienen sitio, para los punteros.
		const fila = Math.max(0, Math.min(filas - 1, Math.floor(i / porFila)));
		return [(i - fila * porFila - (porFila - 1) / 2) * w, fila * ENTRE_FILAS];
	};
	const plano = { w, porFila, filas, sitio };
	dibujarCasillas(l, m, plano);
	dibujarPunteros(l, m, plano);
	if (m.largoBloque) {
		dibujarBloques(l, m, plano);
	}
	else if (m.izq !== null && !hayRegla(m) && m.izq <= m.der) {
		dibujarTramo(l, plano, 'zona', m.izq, m.der, nombreZona(m));
	}
	dibujarBuscado(l, m, plano);
	// El mismo encuadre para todo el arreglo, se busque algo o no.
	l.reserva('marco', 0, ((filas - 1) * ENTRE_FILAS + FUERA + 60) / 2, porFila * w, (filas - 1) * ENTRE_FILAS + 60 - FUERA);
}

function nombreZona(m) {
	const quedan = m.der - m.izq + 1;
	return m.cuantos ? `Hay ${m.cuantos}` : quedan === 1 ? 'Queda 1' : `Quedan ${quedan}`;
}

/** Todas iguales, según el valor más largo de los que se ven. */
function anchoCasilla(m) {
	const largos = [...m.casillas, m.buscado].filter(Boolean).map(d => medir(mostrar(d.v)) + 18);
	return Math.max(ANCHO, Math.ceil(Math.max(0, ...largos)));
}

function dibujarCasillas(l, m, { w, sitio }) {
	const ultima = m.capacidad - 1;
	m.casillas.forEach((dato, i) => {
		l.casilla(`a[${i}]`, ...sitio(i), { w, indice: i, tono: dato ? 'normal' : 'vacio', lados: i === 0 ? 'izq' : i === ultima ? 'der' : 'ninguno' });
	});
	m.casillas.forEach((dato, i) => dato && l.valor(dato, ...sitio(i), { w: w - 10 }));
}

function dibujarPunteros(l, m, { w, sitio }) {
	const senalar = (nombre, posicion) => {
		const id = `a[${posicion}]`;
		if ((posicion < 0 || posicion >= m.capacidad) && !l.piezas.has(id)) {
			l.ancla(id, ...sitio(posicion), w, CELDA);
		}
		l.puntero(nombre, id, { lado: 'abajo' });
	};
	if (m.verExtremos && m.izq !== null) {
		senalar('izq', m.izq);
	}
	if (m.mirando !== null) {
		senalar(m.nombreMirada, m.mirando);
	}
	if (m.verExtremos && m.der !== null) {
		senalar('der', m.der);
	}
}

function dibujarBloques(l, m, plano) {
	for (let desde = 0, k = 1; desde < m.tamano; desde += m.largoBloque, k++) {
		dibujarTramo(l, plano, `bloque${k}`, desde, Math.min(desde + m.largoBloque, m.tamano) - 1, `Bloque ${k}`);
	}
}

/** Un corchete sobre varias casillas. Si cambia de fila, sigue en la otra. */
function dibujarTramo(l, { w, porFila, sitio }, id, desde, hasta, texto) {
	for (let i = desde; i <= hasta;) {
		const fin = Math.min(hasta, (Math.floor(i / porFila) + 1) * porFila - 1);
		const [x1, y] = sitio(i);
		l.tramo(i === desde ? id : `${id}.sigue`, x1 - w / 2 + 3, sitio(fin)[0] + w / 2 - 3, y + TRAMO, i === desde ? texto : '');
		i = fin + 1;
	}
}

function dibujarBuscado(l, m, plano) {
	if (!m.buscado) {
		return;
	}
	const x = dondeFlota(m, plano);
	if (hayRegla(m)) {
		dibujarRegla(l, m, plano);
	}
	l.casilla('fuera', x, FUERA, { w: plano.w });
	l.valor(m.buscado, x, FUERA, { w: plano.w - 10 });
	l.rotulo('papel', x, FUERA - CELDA / 2 - 13, m.papel);
}

/** Encima de lo que se mira o, si no se mira nada, del centro de lo que queda. */
function dondeFlota(m, plano) {
	const { filas, sitio } = plano;
	if (hayRegla(m)) {
		return medidasRegla(m, plano).x;
	}
	if (filas > 1) {
		return 0;
	}
	if (m.sitio !== null) {
		return sitio(m.sitio)[0];
	}
	return m.mirando === null ? (sitio(m.izq)[0] + sitio(m.der)[0]) / 2 : sitio(m.mirando)[0];
}

// ---- La regla de la interpolación ------------------------------------------------

/** Solo en el paso en que se calcula por dónde cae el valor. */
const hayRegla = m => (m.fraccion ?? null) !== null;

/** Dónde empieza, dónde acaba y dónde cae el buscado. */
function medidasRegla(m, { sitio, porFila }) {
	// Si la zona llega a la segunda fila, la regla no puede ir justo encima de ella.
	const encima = m.der < porFila;
	const [x1, x2] = encima ? [sitio(m.izq)[0], sitio(m.der)[0]] : [sitio(0)[0], sitio(porFila - 1)[0]];
	return { encima, x1, x2, x: x1 + m.fraccion * (x2 - x1) };
}

/** Una recta del menor al mayor de la zona, con el buscado puesto en su proporción. */
function dibujarRegla(l, m, plano) {
	const { encima, x1, x2, x } = medidasRegla(m, plano);
	const bajar = encima ? 0 : 9;
	if (!encima) {
		// Sus extremos no caen sobre sus casillas: hay que decir cuáles son.
		l.rotulo('regla.a', x1 - 12, REGLA - 9, m.casillas[m.izq].v, { clase: 'mono', ancla: 'fin' });
		l.rotulo('regla.b', x2 + 12, REGLA - 9, m.casillas[m.der].v, { clase: 'mono', ancla: 'inicio' });
	}
	l.linea('regla', x1, REGLA, x2, REGLA);
	l.linea('regla.menor', x1, REGLA - 6, x1, REGLA + 6);
	l.linea('regla.mayor', x2, REGLA - 6, x2, REGLA + 6);
	l.linea('regla.marca', x, REGLA - 14, x, REGLA + 14, { estado: 'activo' });
	l.rotulo('regla.0', x1 - 12, REGLA + bajar, '0 %', { ancla: 'fin' });
	l.rotulo('regla.100', x2 + 12, REGLA + bajar, '100 %', { ancla: 'inicio' });
}
