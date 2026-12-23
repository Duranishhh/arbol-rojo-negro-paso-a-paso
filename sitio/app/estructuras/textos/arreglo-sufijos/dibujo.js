const TIRA = 32;
const X_COMUNES = 78;
const X_LETRAS = 130;

/** Medidas de la tabla. En pantallas estrechas va más apretada, para que se vea más grande. */
const medidas = l => (l.estrecho ? { alto: 23, letra: 23 } : { alto: 32, letra: 26 });

export function dibujar(l, m) {
	dibujarTabla(l, m);
	const donde = l.estrecho ? 'abajo' : 'derecha';
	l.grupo('lado', null, lado => {
		lado.grupo('texto', 'Texto', g => dibujarTexto(g, m));
		if (m.patron) {
			lado.grupo('patron', 'Lo que se busca', g => tira(g, 'patron', m.patron.length, (i, x) => g.valor(m.patron[i], x, 0, { w: TIRA - 8, h: 26 })), { separacion: l.estrecho ? 4 : 20, alinear: 'inicio' });
		}
		else if (!l.estrecho) {
			lado.reserva('sitioPatron', 0, 150, 1, 60);
		}
	}, { donde, separacion: l.estrecho ? 6 : 50 });
}

// ---- La tabla -----------------------------------------------------------------------

/** De izquierda a derecha: número de fila, posición guardada, letras comunes y el final escrito. */
function dibujarTabla(l, m) {
	const n = m.texto.length || 4;
	const { alto, letra } = medidas(l);
	const ancho = X_LETRAS + n * letra;
	const vacia = m.texto ? 'normal' : 'vacio';
	l.reserva('sitio', ancho / 2 - 40, (n - 1) * alto / 2, ancho + 50, n * alto + 50);
	l.rotulo('titulo.arreglo', 0, -alto / 2 - 14, 'Empieza en');
	l.rotulo('titulo.comunes', X_COMUNES, -alto / 2 - 14, 'Comunes');
	l.rotulo('titulo.finales', X_LETRAS - 10, -alto / 2 - 14, 'Final del texto', { ancla: 'inicio' });
	for (let k = 0; k < n; k++) {
		l.rotulo(`fila.${k}`, -38, k * alto, k, { clase: 'mono' });
		l.casilla(`arreglo[${k}]`, 0, k * alto, { w: 44, h: alto, tono: vacia });
		l.casilla(`comunes[${k}]`, X_COMUNES, k * alto, { w: 44, h: alto, tono: m.comunes ? 'normal' : 'vacio', texto: m.comunes?.[k] ?? undefined });
	}
	dibujarZonas(l, m, n);
	m.filas.forEach((inicio, k) => dibujarFila(l, m, inicio, k));
}

/** Cada posición y cada letra conservan su nombre: al ordenar, las filas se ven moverse. */
function dibujarFila(l, m, inicio, k) {
	const { alto, letra } = medidas(l);
	l.valor({ id: `${m.tabla}.${inicio}`, v: inicio }, 0, k * alto, { w: 32, h: alto - 6 });
	[...m.texto.slice(inicio)].forEach((v, c) => {
		// Al listarlos, cada final nace de las mismas letras del texto entero.
		const desde = inicio > 0 ? m.letra(0, inicio + c) : undefined;
		l.valor({ id: m.letra(inicio, c), v, desde }, X_LETRAS + c * letra, k * alto, { w: letra - 3, h: alto - 6 });
	});
	const comunes = m.comunes?.[k] || 0;
	if (comunes > 0) {
		l.region(`comun.${k}`, X_LETRAS + (comunes - 1) * letra / 2, k * alto, comunes * letra + 2, alto - 4, { tono: 'b' });
	}
}

function dibujarZonas(l, m, n) {
	const { alto, letra } = medidas(l);
	const franja = (id, desde, hasta, opciones) => {
		const [izq, der] = [X_LETRAS - letra / 2 - 6, X_LETRAS + (n - 0.5) * letra + 6];
		l.region(id, (izq + der) / 2, (desde + hasta) * alto / 2, der - izq, (hasta - desde + 1) * alto, opciones);
	};
	if (m.porPrimera) {
		l.region('primera', X_LETRAS, (n - 1) * alto / 2, letra + 4, n * alto, { tono: 'a' });
	}
	if (m.bloque) {
		franja('bloque', m.bloque.desde, m.bloque.hasta);
	}
	if (m.zona && m.zona.hasta > m.zona.desde) {
		franja('zona', m.zona.desde, m.zona.hasta - 1, { trazo: 'discontinuo' });
		l.rotulo('zona.nombre', X_LETRAS + n * letra + 2, (m.zona.desde + m.zona.hasta - 1) * alto / 2, 'en duda', { ancla: 'inicio' });
	}
	if (m.grupo) {
		franja('grupo', m.grupo.desde, m.grupo.hasta, { tono: 'a' });
	}
	l.reserva('sitioDuda', X_LETRAS + n * letra + 24, 0, 48, 10);
}

// ---- El texto -----------------------------------------------------------------------

function tira(l, nombre, cuantas, poner) {
	for (let i = 0; i < cuantas; i++) {
		l.casilla(`${nombre}[${i}]`, i * TIRA, 0, { w: TIRA, h: 36, lados: 'ninguno' });
		poner(i, i * TIRA);
	}
}

/** El texto con sus posiciones. Debajo, el final que se está leyendo o las apariciones halladas. */
function dibujarTexto(l, m) {
	const letras = m.texto || '    ';
	[...letras].forEach((v, i) => l.casilla(`texto[${i}]`, i * TIRA, 0, { w: TIRA, h: 36, lados: 'ninguno', texto: v, indice: m.texto ? i : undefined, tono: m.texto ? 'normal' : 'vacio' }));
	l.reserva('corchetes', 0, 55, 1, 38);
	if (m.medio !== null) {
		l.tramo('leyendo', m.filas[m.medio] * TIRA - 12, (letras.length - 1) * TIRA + 12, 46, `Fila ${m.medio}`, { lado: 'abajo' });
	}
	if (m.apariciones) {
		marcarApariciones(l, m.apariciones);
	}
}

/** Un corchete por aparición, cada uno en la primera altura donde no pisa a otro. */
function marcarApariciones(l, { inicios, largo }) {
	const ocupadas = [];
	inicios.forEach(inicio => {
		const libre = ocupadas.findIndex(fin => fin < inicio);
		const altura = libre < 0 ? ocupadas.length : libre;
		ocupadas[altura] = inicio + largo - 1;
		l.tramo(`vez.${inicio}`, inicio * TIRA - 12, (inicio + largo - 1) * TIRA + 12, 46 + altura * 5, '', { lado: 'abajo' });
	});
}
