// Geometría de los enlaces: de qué punto salen, a cuál llegan y por dónde van.
// Trabaja con cajas { x, y, w, h } en el instante que se está pintando, para que
// las flechas acompañen a los nodos mientras se mueven.

const REDONDEO = 12;

/** Punto del borde de una pieza mirando hacia (hx, hy). */
export function borde(pieza, caja, hx, hy, margen = 0) {
	const dx = hx - caja.x;
	const dy = hy - caja.y;
	const d = Math.hypot(dx, dy) || 1;
	const mw = caja.w / 2 + margen;
	const mh = caja.h / 2 + margen;
	if (pieza.tipo === 'nodo' && pieza.forma !== 'caja') {
		// Círculo o cápsula: dos semicírculos unidos por un tramo recto.
		const recto = Math.max(0, mw - mh);
		if (recto === 0) {
			return [caja.x + (dx / d) * mw, caja.y + (dy / d) * mh];
		}
		const enTapa = Math.abs(dy) < 1e-6 ? Infinity : Math.abs((dx / dy) * mh);
		if (enTapa <= recto) {
			return [caja.x + Math.sign(dx || 1) * enTapa, caja.y + Math.sign(dy) * mh];
		}
		const cx = caja.x + Math.sign(dx) * recto;
		const ux = hx - caja.x;
		const uy = hy - caja.y;
		// Corte de la recta que sale del centro con el semicírculo del lado.
		const a = ux * ux + uy * uy;
		const b = 2 * (caja.x - cx) * ux;
		const c = (caja.x - cx) ** 2 - mh * mh;
		const t = (-b + Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a);
		return [caja.x + ux * t, caja.y + uy * t];
	}
	if (mw === 0 && mh === 0) {
		return [caja.x, caja.y];
	}
	const t = Math.min(dx ? mw / Math.abs(dx) : Infinity, dy ? mh / Math.abs(dy) : Infinity);
	return [caja.x + dx * t, caja.y + dy * t];
}

/** Punto exacto de un puerto, o null si el enlace va de borde a borde. */
export function puerto(pieza, caja, donde, margen = 0) {
	if (donde === undefined || donde === null) {
		return null;
	}
	if (typeof donde === 'object') {
		if (donde.campo) {
			const p = puerto(pieza, caja, donde.campo);
			return [p[0] + (donde.dx || 0), p[1] + (donde.dy || 0)];
		}
		if (donde.lado) {
			const p = puerto(pieza, caja, donde.lado, margen);
			return [p[0] + (donde.dx || 0), p[1] + (donde.dy || 0)];
		}
		return [caja.x + (donde.dx || 0), caja.y + (donde.dy || 0)];
	}
	switch (donde) {
		case 'centro': return [caja.x, caja.y];
		case 'arriba': return [caja.x, caja.y - caja.h / 2 - margen];
		case 'abajo': return [caja.x, caja.y + caja.h / 2 + margen];
		case 'izq': return [caja.x - caja.w / 2 - margen, caja.y];
		case 'der': return [caja.x + caja.w / 2 + margen, caja.y];
	}
	const campo = pieza.campos?.find(c => c.nombre === donde);
	if (!campo) {
		throw new Error(`La pieza ${pieza.clave} no tiene el puerto ${donde}`);
	}
	return [caja.x + campo.dx, caja.y];
}

/**
 * Recorrido completo de un enlace.
 * @returns {{ d: string, fin: number[], angulo: number, medio: number[] }}
 */
export function trazar(arista, origen, cajaO, destino, cajaD, avance = 1) {
	// Si el destino lleva anillo, la punta acaba fuera de él.
	const anillo = destino.estado && !['visitado', 'descartado'].includes(destino.estado) && ['nodo', 'ficha', 'marco'].includes(destino.tipo);
	const margen = arista.flecha ? (anillo ? 7 : 2) : 0;
	const { ruta } = arista;

	if (ruta === 'lazo') {
		// Por la izquierda: arriba a la derecha va la insignia del estado.
		const [x, y] = [cajaO.x - cajaO.w * 0.2, cajaO.y - cajaO.h / 2 + 2];
		const fin = [cajaO.x - cajaO.w / 2 - 1, cajaO.y - cajaO.h * 0.12];
		return {
			d: `M${n(x)} ${n(y)}C${n(x - 4)} ${n(y - 34)} ${n(fin[0] - 36)} ${n(fin[1] - 14)} ${n(fin[0])} ${n(fin[1])}`,
			fin, angulo: 15, medio: [x - 30, y - 18]
		};
	}

	if (ruta === 'bajo' || ruta === 'sobre') {
		const s = ruta === 'bajo' ? 1 : -1;
		const lado = ruta === 'bajo' ? 'abajo' : 'arriba';
		const a = puerto(origen, cajaO, arista.puerto ?? lado);
		const b = puerto(destino, cajaD, arista.puertoFin ?? lado, margen);
		const limite = s > 0
			? Math.max(cajaO.y + cajaO.h / 2, cajaD.y + cajaD.h / 2) + 30 + (arista.desvio || 0)
			: Math.min(cajaO.y - cajaO.h / 2, cajaD.y - cajaD.h / 2) - 30 - (arista.desvio || 0);
		const r = Math.min(REDONDEO, Math.abs(b[0] - a[0]) / 2 || REDONDEO, Math.abs(limite - a[1]) / 2);
		const h = Math.sign(b[0] - a[0]) || 1;
		return {
			d: `M${n(a[0])} ${n(a[1])}V${n(limite - s * r)}Q${n(a[0])} ${n(limite)} ${n(a[0] + h * r)} ${n(limite)}` +
				`H${n(b[0] - h * r)}Q${n(b[0])} ${n(limite)} ${n(b[0])} ${n(limite - s * r)}V${n(b[1])}`,
			fin: b, angulo: s > 0 ? -90 : 90, medio: [(a[0] + b[0]) / 2, limite]
		};
	}

	if (ruta === 'salto') {
		// De un renglón al siguiente: sale en vertical, cruza por el hueco y entra.
		const a = puerto(origen, cajaO, arista.puerto);
		const b = puerto(destino, cajaD, arista.puertoFin, margen);
		const s = Math.sign(b[1] - a[1]) || 1;
		// Los dos carriles van pegados al renglón de arriba: así queda sitio para los punteros del de abajo.
		const m = s > 0 ? cajaO.y + cajaO.h / 2 + 18 : cajaD.y + cajaD.h / 2 + 30;
		const r = Math.min(REDONDEO, Math.abs(b[0] - a[0]) / 2, Math.abs(m - a[1]) / 2);
		const h = Math.sign(b[0] - a[0]) || 1;
		return {
			d: `M${n(a[0])} ${n(a[1])}V${n(m - s * r)}Q${n(a[0])} ${n(m)} ${n(a[0] + h * r)} ${n(m)}H${n(b[0] - h * r)}Q${n(b[0])} ${n(m)} ${n(b[0])} ${n(m + s * r)}V${n(b[1])}`,
			fin: b, angulo: s * 90, medio: [(a[0] + b[0]) / 2, m]
		};
	}

	if (ruta === 'der' || ruta === 'izq') {
		const s = ruta === 'der' ? 1 : -1;
		const a = puerto(origen, cajaO, arista.puerto ?? ruta);
		const b = puerto(destino, cajaD, arista.puertoFin ?? ruta, margen);
		const limite = s > 0
			? Math.max(cajaO.x + cajaO.w / 2, cajaD.x + cajaD.w / 2) + 30 + (arista.desvio || 0)
			: Math.min(cajaO.x - cajaO.w / 2, cajaD.x - cajaD.w / 2) - 30 - (arista.desvio || 0);
		const r = Math.min(REDONDEO, Math.abs(b[1] - a[1]) / 2 || REDONDEO, Math.abs(limite - a[0]) / 2);
		const v = Math.sign(b[1] - a[1]) || 1;
		return {
			d: `M${n(a[0])} ${n(a[1])}H${n(limite - s * r)}Q${n(limite)} ${n(a[1])} ${n(limite)} ${n(a[1] + v * r)}` +
				`V${n(b[1] - v * r)}Q${n(limite)} ${n(b[1])} ${n(limite - s * r)} ${n(b[1])}H${n(b[0])}`,
			fin: b, angulo: s > 0 ? 180 : 0, medio: [limite, (a[1] + b[1]) / 2]
		};
	}

	const curva = ruta === 'arco' ? arista.curva || 0.2 : 0;
	const pa = puerto(origen, cajaO, arista.puerto);
	const pb = puerto(destino, cajaD, arista.puertoFin, margen);
	const ca = pa || [cajaO.x, cajaO.y];
	const cb = pb || [cajaD.x, cajaD.y];
	const control = [(ca[0] + cb[0]) / 2 - (cb[1] - ca[1]) * curva * 2, (ca[1] + cb[1]) / 2 + (cb[0] - ca[0]) * curva * 2];
	const a = pa || borde(origen, cajaO, control[0], control[1]);
	let b = pb || borde(destino, cajaD, curva ? control[0] : ca[0], curva ? control[1] : ca[1], margen);
	if (!curva) {
		b = [a[0] + (b[0] - a[0]) * avance, a[1] + (b[1] - a[1]) * avance];
		return {
			d: `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}`,
			fin: b, angulo: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, medio: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
		};
	}
	// Trozo inicial de la curva: así crece desde su origen.
	const q = [a[0] + (control[0] - a[0]) * avance, a[1] + (control[1] - a[1]) * avance];
	const fin = [
		(1 - avance) ** 2 * a[0] + 2 * (1 - avance) * avance * control[0] + avance ** 2 * b[0],
		(1 - avance) ** 2 * a[1] + 2 * (1 - avance) * avance * control[1] + avance ** 2 * b[1]
	];
	return {
		d: `M${n(a[0])} ${n(a[1])}Q${n(q[0])} ${n(q[1])} ${n(fin[0])} ${n(fin[1])}`,
		fin, angulo: Math.atan2(fin[1] - q[1], fin[0] - q[0]) * 180 / Math.PI,
		medio: [0.25 * a[0] + 0.5 * control[0] + 0.25 * b[0], 0.25 * a[1] + 0.5 * control[1] + 0.25 * b[1]]
	};
}

const n = v => Math.round(v * 100) / 100;
