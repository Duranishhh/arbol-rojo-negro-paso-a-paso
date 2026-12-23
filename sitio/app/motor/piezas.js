// Cómo se dibuja cada pieza en SVG. Los colores no están aquí: salen de las
// clases (tono y estado) y de estilos/lienzo.css, así que el tema claro, el
// oscuro y el de alto contraste funcionan sin volver a dibujar nada.

const NS = 'http://www.w3.org/2000/svg';

export function svg(etiqueta, atributos = {}, ...hijos) {
	const el = document.createElementNS(NS, etiqueta);
	for (const [k, v] of Object.entries(atributos)) {
		if (v !== undefined) {
			el.setAttribute(k, v);
		}
	}
	el.append(...hijos.filter(Boolean));
	return el;
}

/** Orden de las capas, de atrás hacia delante. */
export const CAPAS = ['fondo', 'casillas', 'aristas', 'nodos', 'valores', 'punteros', 'rotulos'];

export const CAPA_DE = {
	region: 'fondo', circulo: 'fondo', linea: 'fondo', tramo: 'rotulos', barra: 'nodos', sector: 'casillas', casilla: 'casillas', arista: 'aristas',
	nodo: 'nodos', ficha: 'nodos', marco: 'nodos', nulo: 'nodos', valor: 'valores', puntero: 'punteros', rotulo: 'rotulos', ancla: 'fondo'
};

const GLIFOS = {
	encontrado: 'M-4 .5L-1.2 3.3L4.2-3', nuevo: 'M-4 0H4M0-4V4', borrar: 'M-3-3L3 3M3-3L-3 3', error: 'M0-4V1M0 3.6V4',
	frontera: 'M-3.6 0H-3.5M0 0H.1M3.5 0H3.6', solucion: 'M-4 .5L-1.2 3.3L4.2-3'
};

function texto(clase, contenido, y = 0) {
	const t = svg('text', { class: clase, y });
	t.textContent = contenido;
	return t;
}

function insigniaDeEstado(estado, x, y) {
	if (!GLIFOS[estado]) {
		return null;
	}
	return svg('g', { class: 'insignia-estado', transform: `translate(${x} ${y})` }, svg('circle', { r: 8 }), svg('path', { d: GLIFOS[estado] }));
}

function chip(contenido, x, y, grande = false) {
	const [ancho, alto] = grande ? [9, 23] : [7, 18];
	const w = Math.max(alto, contenido.length * ancho + 8);
	return svg('g', { class: `chip-nodo${grande ? ' grande' : ''}`, transform: `translate(${x} ${y})` },
		svg('rect', { x: -w / 2, y: -alto / 2, width: w, height: alto, rx: alto / 2 }), texto('mono', contenido));
}

const caja = (w, h, rx, clase, m = 0) => svg('rect', { class: clase, x: -w / 2 - m, y: -h / 2 - m, width: Math.max(0, w + 2 * m), height: Math.max(0, h + 2 * m), rx: Math.max(0, rx + m) });

/** Esquinas redondeadas solo en los extremos de un arreglo. */
function contornoCasilla(w, h, lados) {
	const r = 7;
	const [x, y] = [-w / 2, -h / 2];
	const si = { todos: [1, 1, 1, 1], izq: [1, 0, 0, 1], der: [0, 1, 1, 0], arriba: [1, 1, 0, 0], abajo: [0, 0, 1, 1], ninguno: [0, 0, 0, 0] }[lados];
	const [a, b, c, d] = si.map(v => v * r);
	return `M${x + a} ${y}H${x + w - b}Q${x + w} ${y} ${x + w} ${y + b}V${y + h - c}Q${x + w} ${y + h} ${x + w - c} ${y + h}H${x + d}Q${x} ${y + h} ${x} ${y + h - d}V${y + a}Q${x} ${y} ${x + a} ${y}Z`;
}

const polar = (r, a) => [r * Math.cos((a - 90) * Math.PI / 180), r * Math.sin((a - 90) * Math.PI / 180)];

/** Construye el interior de una pieza. El grupo que la contiene la coloca. */
export const DIBUJOS = {
	nodo(p) {
		const partes = [];
		if (p.forma === 'punto') {
			partes.push(caja(p.w, p.h, p.h / 2, 'cuerpo'), p.estado && caja(p.w, p.h, p.h / 2, 'anillo', 4), p.texto && texto('dato pequeno', p.texto, -p.h / 2 - 11));
		}
		else {
			const rx = p.forma === 'caja' ? 8 : p.h / 2;
			partes.push(caja(p.w, p.h, rx, 'cuerpo'));
			if (p.doble) {
				partes.push(caja(p.w, p.h, rx, 'interior', -4));
			}
			if (p.estado) {
				partes.push(caja(p.w, p.h, rx, 'anillo', 5), insigniaDeEstado(p.estado, p.w / 2 - 1, -p.h / 2 + 1));
			}
			if (p.texto) {
				partes.push(texto('dato', p.texto));
			}
		}
		if (p.insignia !== undefined) {
			const [vertical, lado] = (p.insigniaEn || 'abajo-der').split('-');
			partes.push(chip(p.insignia, (lado === 'izq' ? -1 : 1) * (p.w / 2 + 2), (vertical === 'arriba' ? -1 : 1) * (p.h / 2 - 2), p.insigniaGrande));
		}
		if (p.pie !== undefined) {
			partes.push(texto('mono pie', p.pie, p.h / 2 + 15));
		}
		return partes;
	},

	casilla(p) {
		const partes = [svg('path', { class: 'cuerpo', d: contornoCasilla(p.w, p.h, p.lados) })];
		if (p.tono === 'borrada') {
			partes.push(svg('path', { class: 'trama', d: contornoCasilla(p.w, p.h, p.lados) }));
		}
		if (p.estado) {
			partes.push(caja(p.w, p.h, 6, 'anillo', -4));
		}
		if (p.texto !== undefined) {
			partes.push(texto(p.mono ? 'mono' : 'dato', p.texto));
		}
		if (p.esquina !== undefined) {
			// Con anillo, un poco más adentro para que no lo tape.
			const dentro = p.estado ? 4 : 0;
			const t = texto('mono esquina', p.esquina, -p.h / 2 + 9 + dentro);
			t.setAttribute('x', -p.w / 2 + 5 + dentro);
			partes.push(t);
		}
		if (p.indice !== undefined) {
			const sitio = { abajo: [0, p.h / 2 + 13], arriba: [0, -p.h / 2 - 11], izq: [-p.w / 2 - 14, 0], der: [p.w / 2 + 14, 0] }[p.ladoIndice];
			const t = texto('mono indice', p.indice, sitio[1]);
			t.setAttribute('x', sitio[0]);
			partes.push(t);
		}
		return partes;
	},

	valor(p) {
		const redondo = p.forma === 'circulo';
		return [
			caja(p.w, p.h, redondo ? p.h / 2 : 7, 'cuerpo'),
			p.estado && caja(p.w, p.h, redondo ? p.h / 2 : 7, 'anillo', redondo ? 7 : 1),
			texto('dato', p.texto),
			p.estado && insigniaDeEstado(p.estado, p.w / 2, -p.h / 2),
			p.insignia !== undefined && chip(p.insignia, p.w / 2 - 2, p.h / 2)
		];
	},

	ficha(p) {
		const partes = [caja(p.w, p.h, 9, 'cuerpo')];
		p.campos.forEach((c, i) => {
			const x1 = c.dx - c.w / 2;
			if (i > 0) {
				partes.push(svg('path', { class: 'divisor', d: `M${x1} ${-p.h / 2}V${p.h / 2}` }));
			}
			if (c.enlace) {
				partes.push(c.nulo
					? svg('path', { class: 'diagonal', d: `M${x1 + 5} ${p.h / 2 - 7}L${x1 + c.w - 5} ${-p.h / 2 + 7}` })
					: svg('circle', { class: 'punto', cx: c.dx, r: 3.2 }));
			}
			else {
				const t = texto(c.grande ? 'dato' : 'mono', c.texto);
				t.setAttribute('x', c.dx);
				partes.push(t);
			}
		});
		if (p.estado) {
			partes.push(caja(p.w, p.h, 9, 'anillo', 5), insigniaDeEstado(p.estado, p.w / 2 - 1, -p.h / 2 + 1));
		}
		if (p.insignia !== undefined) {
			const [vertical, lado] = (p.insigniaEn || 'arriba-izq').split('-');
			partes.push(chip(p.insignia, (lado === 'izq' ? -1 : 1) * (p.w / 2 - 4), (vertical === 'arriba' ? -1 : 1) * p.h / 2, p.insigniaGrande));
		}
		if (p.pie !== undefined) {
			partes.push(texto('mono pie', p.pie, p.h / 2 + 15));
		}
		return partes;
	},

	marco(p) {
		const partes = [caja(p.w, p.h, 10, 'cuerpo')];
		p.cortes.forEach((x, i) => {
			partes.push(svg('path', { class: i < p.usadas ? 'divisor' : 'divisor libre', d: `M${x} ${-p.h / 2}V${p.h / 2}` }));
		});
		if (p.estado) {
			partes.push(caja(p.w, p.h, 10, 'anillo', 5), insigniaDeEstado(p.estado, p.w / 2 - 1, -p.h / 2 + 1));
		}
		if (p.insignia !== undefined) {
			partes.push(chip(p.insignia, -p.w / 2 + 4, -p.h / 2));
		}
		if (p.pie !== undefined) {
			partes.push(texto('mono pie', p.pie, p.h / 2 + 15));
		}
		return partes;
	},

	nulo(p) {
		if (p.forma === 'hoja') {
			return [caja(14, 14, 2, 'cuerpo'), p.estado && caja(14, 14, 2, 'anillo', 4)];
		}
		return [svg('path', { class: 'barra-nulo', d: 'M0-8V8' }), p.texto && texto('mono', p.texto, 20)];
	},

	puntero(p) {
		const partes = [caja(p.w, p.h, p.h / 2, 'cuerpo'), texto('nombre', p.texto)];
		if (p.primero) {
			// Cada uno apunta a su destino; los apilados se leen por cercanía.
			const flecha = {
				arriba: `M0 ${p.h / 2}V${p.h / 2 + 13}M-4 ${p.h / 2 + 9}L0 ${p.h / 2 + 14}L4 ${p.h / 2 + 9}`,
				abajo: `M0 ${-p.h / 2}V${-p.h / 2 - 13}M-4 ${-p.h / 2 - 9}L0 ${-p.h / 2 - 14}L4 ${-p.h / 2 - 9}`,
				izq: `M${p.w / 2} 0H${p.w / 2 + 13}M${p.w / 2 + 9}-4L${p.w / 2 + 14} 0L${p.w / 2 + 9} 4`,
				der: `M${-p.w / 2} 0H${-p.w / 2 - 13}M${-p.w / 2 - 9}-4L${-p.w / 2 - 14} 0L${-p.w / 2 - 9} 4`
			}[p.lado];
			partes.unshift(svg('path', { class: 'tallo', d: flecha }));
		}
		return partes;
	},

	rotulo(p) {
		return [texto(`rotulo ${p.clase} ancla-${p.ancla}`, p.texto)];
	},

	tramo(p) {
		const s = p.lado === 'arriba' ? 1 : -1;
		const m = p.w / 2;
		const nombre = p.texto && texto(`nombre ancla-${p.ancla}`, p.texto, -s * 14);
		if (nombre && p.ancla !== 'medio') {
			nombre.setAttribute('x', p.ancla === 'inicio' ? -m : m);
		}
		return [svg('path', { class: 'corchete', d: `M${-m} ${s * 6}V0H${m}V${s * 6}` }), nombre];
	},

	region(p) {
		const partes = [caja(p.w, p.h, 3, 'cuerpo')];
		if (p.estado) {
			partes.push(caja(p.w, p.h, 3, 'anillo', -2));
		}
		if (p.texto !== undefined) {
			const t = texto('mono esquina', p.texto, -p.h / 2 + 12);
			t.setAttribute('x', -p.w / 2 + 6);
			partes.push(t);
		}
		return partes;
	},

	circulo: p => [svg('circle', { class: 'cuerpo', r: p.w / 2 })],

	barra(p) {
		return [
			svg('rect', { class: 'cuerpo', x: -p.w / 2, y: -p.h / 2, width: p.w, height: p.h, rx: 4 }),
			p.estado && svg('rect', { class: 'anillo', x: -p.w / 2 - 3, y: -p.h / 2 - 3, width: p.w + 6, height: p.h + 6, rx: 6 }),
			texto('dato', p.texto, p.h / 2 + 15)
		];
	},

	sector(p) {
		const h = 0.8;
		const [x1, y1] = polar(p.r2, p.a1 + h);
		const [x2, y2] = polar(p.r2, p.a2 - h);
		const [x3, y3] = polar(p.r1, p.a2 - h);
		const [x4, y4] = polar(p.r1, p.a1 + h);
		const largo = p.a2 - p.a1 > 180 ? 1 : 0;
		const d = `M${x1} ${y1}A${p.r2} ${p.r2} 0 ${largo} 1 ${x2} ${y2}L${x3} ${y3}A${p.r1} ${p.r1} 0 ${largo} 0 ${x4} ${y4}Z`;
		const desvio = `translate(${p.cx - p.x} ${p.cy - p.y})`;
		const partes = [svg('path', { class: 'cuerpo', d, transform: desvio }), p.estado && svg('path', { class: 'anillo', d, transform: desvio })];
		if (p.indice !== undefined) {
			const [ix, iy] = polar(p.r2 + 13, (p.a1 + p.a2) / 2);
			const t = texto('mono indice', p.indice);
			t.setAttribute('x', p.cx - p.x + ix);
			t.setAttribute('y', p.cy - p.y + iy);
			partes.push(t);
		}
		return partes;
	},

	linea: () => [svg('path', { class: 'trazo' }), svg('path', { class: 'punta', d: 'M0 0L-9-4V4Z' })],

	arista(p) {
		return [
			svg('path', { class: 'trazo' }),
			p.flecha && svg('path', { class: 'punta', d: 'M0 0L-9.5-4.2V4.2Z' }),
			p.peso !== undefined && svg('g', { class: 'peso' },
				svg('rect', { x: -(p.peso.length * 4 + 6), y: -10, width: p.peso.length * 8 + 12, height: 20, rx: 6 }), texto('nombre', p.peso))
		];
	},

	ancla: () => []
};
