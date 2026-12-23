// De arriba abajo: el disco del que se lee, la memoria y el disco en el que se
// escribe. Todo baja, como los valores.

// En el móvil todo va más junto, para que los números no queden diminutos.
const NORMAL = { celda: { w: 40, h: 38 }, valor: { w: 34, h: 30 }, hueco: 26, margen: 18 };
const JUNTO = { celda: { w: 29, h: 38 }, valor: { w: 25, h: 30, exacto: true }, hueco: 10, margen: 8 };
const CASILLA = { w: 54, h: 46, paso: 66 };
const Y = { origen: 0, memoria: 118, destino: 236 };
/** Los tonos de los tramos que se están mezclando. El verde se guarda para el final. */
const TONOS = ['a', 'b', 'd'];

export function dibujar(l, m) {
	const medidas = l.estrecho ? JUNTO : NORMAL;
	const ancho = anchoDelDisco(m, medidas);
	dibujarZona(l, m, 'origen', { medidas, ancho, lado: 'arriba', tono: tonoDeOrigen(m) });
	dibujarMemoria(l, m);
	dibujarZona(l, m, 'destino', { medidas, ancho, lado: 'abajo', tono: () => (m.terminado ? 'c' : 'normal') });
	nombrarZonas(l, ancho / 2 + medidas.margen, anchoDeLaMemoria(m) / 2);
	dibujarSentido(l, 'leer', Y.origen + 34, Y.memoria - 38);
	dibujarSentido(l, 'escribir', Y.memoria + 50, Y.destino - 34);
}

const anchoDeLaMemoria = m => m.capacidad * CASILLA.paso + 14;

/** Lo que ocupa el archivo partido en el mayor número de tramos, y nunca menos que la memoria. No cambia mientras se ordena. */
function anchoDelDisco(m, { celda, hueco, margen }) {
	const archivo = m.cuantos * celda.w + (Math.ceil(m.cuantos / m.capacidad) - 1) * hueco;
	return Math.max(archivo, anchoDeLaMemoria(m) - 2 * margen);
}

/** A la izquierda de cada zona o, si no hay sitio, encima de su esquina. */
function nombrarZonas(l, medioDisco, medioMemoria) {
	const zonas = [['Disco', Y.origen, medioDisco, -74], ['Memoria', Y.memoria, medioMemoria, -48], ['Disco', Y.destino, medioDisco, -46]];
	zonas.forEach(([texto, y, medio, subir]) => {
		if (l.estrecho) {
			l.rotulo(`nombre${y}`, -medio, y + subir, texto, { clase: 'titulo', ancla: 'inicio' });
		}
		else {
			l.rotulo(`nombre${y}`, -medioDisco - 14, y, texto, { clase: 'titulo', ancla: 'fin' });
		}
	});
}

/** Una zona del disco: sus tramos seguidos, con el nombre en un corchete. */
function dibujarZona(l, m, zona, { medidas: { celda, valor, hueco, margen }, ancho, lado, tono }) {
	const y = Y[zona];
	const signo = lado === 'arriba' ? -1 : 1;
	l.region(`fondo.${zona}`, 0, y + signo * 14, ancho + 2 * margen, 92, { tono: 'vacio' });
	let x = -ancho / 2;
	m[zona].forEach((tramo, t) => {
		const n = tramo.datos.length;
		tramo.datos.forEach((dato, i) => {
			const cx = x + (i + 0.5) * celda.w;
			const lados = n === 1 ? 'todos' : i === 0 ? 'izq' : i === n - 1 ? 'der' : 'ninguno';
			l.casilla(`${zona}[${t}][${i}]`, cx, y, { ...celda, lados, tono: dato ? tono(t) : 'vacio' });
			if (dato) {
				l.valor(dato, cx, y, valor);
			}
		});
		if (tramo.nombre && n > 0) {
			l.tramo(`corchete.${tramo.nombre}`, x + 3, x + n * celda.w - 3, y + signo * 27, tramo.nombre, { lado });
		}
		x += n * celda.w + hueco;
	});
}

/** Solo se colorean los tramos que tienen ahora una casilla en la memoria. */
function tonoDeOrigen(m) {
	return t => {
		const c = m.fuentes?.indexOf(t) ?? -1;
		return c < 0 ? 'normal' : TONOS[c];
	};
}

function dibujarMemoria(l, m) {
	const n = m.capacidad;
	const x = c => (c - (n - 1) / 2) * CASILLA.paso;
	l.region('fondo.memoria', 0, Y.memoria + 6, anchoDeLaMemoria(m), 84);
	m.memoria.forEach((dato, c) => {
		l.casilla(`memoria[${c}]`, x(c), Y.memoria, { ...CASILLA, lados: 'todos', tono: tonoDeCasilla(m, c, dato) });
		if (dato) {
			l.valor(dato, x(c), Y.memoria);
		}
		l.rotulo(`papel${c}`, x(c), Y.memoria + 35, papelDe(m, c));
	});
}

function tonoDeCasilla(m, c, dato) {
	const conTramo = m.fuentes && m.fuentes[c] !== null && m.fuentes[c] !== undefined;
	return conTramo && dato ? TONOS[c] : dato ? 'normal' : 'vacio';
}

/** Para qué sirve ahora cada casilla de la memoria. */
function papelDe(m, c) {
	if (m.esperan.includes(c)) {
		return 'espera';
	}
	if (!m.fuentes) {
		return '';
	}
	if (c === m.capacidad - 1) {
		return 'salida';
	}
	const t = m.fuentes[c];
	return t === null ? '' : `del ${m.origen[t].nombre}`;
}

function dibujarSentido(l, texto, y1, y2) {
	l.linea(`flecha.${texto}`, 0, y1, 0, y2, { flecha: true });
	l.rotulo(`sentido.${texto}`, 12, (y1 + y2) / 2, texto, { ancla: 'inicio' });
}
