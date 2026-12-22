// Crear elementos sin escribir HTML en cadenas.

/** h('button.principal', { onclick }, 'Insertar') */
export function h(selector, props = {}, ...hijos) {
	const [etiqueta, ...clases] = selector.split('.');
	const el = document.createElement(etiqueta || 'div');
	if (clases.length) {
		el.className = clases.join(' ');
	}
	for (const [k, v] of Object.entries(props)) {
		if (v === undefined || v === null || v === false) {
			continue;
		}
		if (k.startsWith('on')) {
			el.addEventListener(k.slice(2), v);
		}
		else if (k in el && k !== 'list' && !k.startsWith('aria')) {
			el[k] = v;
		}
		else {
			el.setAttribute(k, v === true ? '' : v);
		}
	}
	el.append(...hijos.flat(Infinity).filter(x => x !== null && x !== undefined && x !== false));
	return el;
}

const TRAZOS = {
	inicio: 'M6 5v14M19 6l-9 6 9 6z', atras: 'M15 6l-7 6 7 6', adelante: 'M9 6l7 6-7 6', fin: 'M18 5v14M5 6l9 6-9 6z', reproducir: 'M8 5.5l11 6.5-11 6.5z',
	pausa: 'M8 5v14M16 5v14', dado: 'M5 5h14v14H5zM9 9h.01M15 15h.01M12 12h.01M15 9h.01M9 15h.01', mas: 'M12 5v14M5 12h14', menos: 'M5 12h14',
	encajar: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', luna: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z',
	sol: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5',
	buscar: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20', ayuda: 'M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.5h.01',
	cerrar: 'M6 6l12 12M18 6L6 18', enlace: 'M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1',
	visto: 'M5 12.5l4.5 4.5L19 7.5', aspa: 'M6 6l12 12M18 6L6 18', comparar: 'M4 5h7v14H4zM13 5h7v14h-7z', bajar: 'M6 9l6 6 6-6', deshacer: 'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6v1'
};

export function icono(nombre) {
	const NS = 'http://www.w3.org/2000/svg';
	const s = document.createElementNS(NS, 'svg');
	s.setAttribute('viewBox', '0 0 24 24');
	s.setAttribute('class', `icono icono-${nombre}`);
	s.setAttribute('aria-hidden', 'true');
	const p = document.createElementNS(NS, 'path');
	p.setAttribute('d', TRAZOS[nombre]);
	s.append(p);
	return s;
}

/** Botón con icono y nombre accesible. */
export const botonIcono = (nombre, titulo, onclick, clase = '') => h(`button.boton-icono${clase ? '.' + clase : ''}`, { type: 'button', title: titulo, 'aria-label': titulo, onclick }, icono(nombre));

/** Pinta los trozos de un texto. Cada valor es una ficha enlazada con su dibujo. */
export function conFichas(trozos, alSenalar) {
	return trozos.map(t => {
		if (typeof t === 'string') {
			return t;
		}
		// Las palabras que rellenan un hueco son parte de la frase, no un valor.
		if (!t.id && /^[a-záéíóúñü ]{3,}$/i.test(t.texto)) {
			return t.texto;
		}
		if (!t.id || !alSenalar) {
			return h('span.ficha', {}, t.texto);
		}
		return h('span.ficha.ficha-viva', { onmouseenter: () => alSenalar(t.id), onmouseleave: () => alSenalar(null) }, t.texto);
	});
}
