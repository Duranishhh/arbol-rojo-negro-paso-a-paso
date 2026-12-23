import { dibujarArbol } from '../../_comun/arbol.js';
import { NODO, anchoNodo } from '../../../vista/medidas.js';
import { mostrar } from '../../../nucleo/textos.js';

/** Entre dos filas tiene que caber el valor que baja comparándose. */
const MEDIDAS = { separacion: 24, nivel: 82 };
/** Un árbol que es una sola fila se tumba un poco: así cabe en el lienzo. */
const EN_FILA = { separacion: 56, nivel: 66 };
const LADOS = ['izq', 'der'];
/** A qué distancia del centro de un nodo pasa un enlace que lo rodea. */
const RODEO = 36;

export function dibujar(l, m) {
	if (!m.raiz) {
		dibujarArbol(l, m);
		return;
	}
	// El nodo que se está saltando conserva su sitio hasta que desaparece.
	const raiz = m.salto && !m.salto.padre ? m.salto.nodo : m.raiz;
	const medidas = m.tamano > 4 && m.altura() === m.tamano ? EN_FILA : MEDIDAS;
	dibujarArbol(l, { raiz, salida: m.salida }, {
		...medidas,
		hijos: n => (n.esHueco ? [] : LADOS.map(lado => enSuSitio(m, n, lado))),
		texto: n => (n.esHueco ? '' : n.v),
		tono: n => (n.esHueco ? 'tenue' : 'normal'),
		tonoArista: (padre, hijo) => (hijo.esHueco ? 'tenue' : 'normal')
	});
	l.puntero('raíz', m.raiz.id, { fijo: true, lado: 'izq' });
	if (m.salto?.padre) {
		saltar(l, m.salto);
	}
	if (m.viajero) {
		dibujarViajero(l, m.viajero);
	}
	if (m.vuela) {
		dibujarCopia(l, m.vuela);
	}
	if (m.ideal) {
		dibujarIdeal(l, m, medidas.nivel);
	}
}

/** Lo que se dibuja a un lado de n: su hijo, el hueco del que se habla o el nodo saltado. */
function enSuSitio(m, n, lado) {
	const esAqui = cosa => cosa && cosa.padre === n.id && cosa.lado === lado;
	if (esAqui(m.hueco)) {
		return { id: m.hueco.id, esHueco: true };
	}
	return esAqui(m.salto) ? m.salto.nodo : n[lado];
}

/** El enlace del padre ya va al nieto: se curva si el nodo saltado le corta el paso. */
function saltar(l, { nodo, padre, lado, hijo }) {
	const enlace = l.piezas.get(`${padre}.${lado}`);
	const [p, n, h] = [padre, nodo.id, hijo].map(id => l.piezas.get(id));
	const [dx, dy] = [h.x - p.x, h.y - p.y];
	const largo = Math.hypot(dx, dy);
	// Distancia del nodo a la recta. El signo dice de qué lado queda.
	const aparte = ((n.x - p.x) * dy - (n.y - p.y) * dx) / largo;
	enlace.a = h.clave;
	if (Math.abs(aparte) < RODEO) {
		// Si los tres están en línea, se rodea por fuera, que suele estar libre.
		const alineados = Math.abs(aparte) < 1;
		const sentido = (alineados ? lado === 'izq' : aparte > 0) ? 1 : -1;
		enlace.ruta = 'arco';
		enlace.curva = sentido * (RODEO - Math.abs(aparte)) / largo;
	}
}

/** El valor que se busca o se inserta, junto al nodo con el que se compara. */
function dibujarViajero(l, viajero) {
	const junto = l.piezas.get(viajero.junto);
	const w = anchoNodo(mostrar(viajero.v), 32);
	// Por fuera, donde no está el enlace que baja del padre.
	const aparte = (viajero.lado === 'izq' ? -1 : 1) * ((junto.w + w) / 2 + 6);
	l.nodo(viajero.id, junto.x + aparte, junto.y - 40, { texto: viajero.v, forma: 'caja', w, h: 26 });
}

/** El número copiado sale del nodo de abajo y vuela hasta el de arriba. */
function dibujarCopia(l, vuela) {
	const destino = l.piezas.get(vuela.en);
	destino.texto = '';
	l.valor(vuela, destino.x, destino.y);
}

/** El mismo contenido, repartido en los niveles justos. */
function dibujarIdeal(l, m, nivel) {
	const caja = l.limites();
	const titulo = l.rotulo('titulo', caja.x1, caja.y1 - 20, `Este árbol: ${m.altura()} niveles`, { clase: 'titulo', ancla: 'inicio' });
	const propias = [...l.piezas.values()];
	const minimo = m.altura(m.ideal);
	const { x1 } = l.grupo('ideal', `El más bajo posible: ${minimo} niveles`, g => g.arbol(m.ideal, { ...MEDIDAS, nivel }), { donde: 'derecha', alinear: 'inicio', separacion: 70 });

	// Si este árbol tuerce a la derecha por debajo, el otro se arrima a sus primeros niveles.
	const alLado = propias.filter(p => p.tipo === 'nodo' && p.y < minimo * nivel + NODO / 2).map(p => p.x + p.w / 2);
	const sobra = x1 - Math.max(titulo.x + titulo.w, ...alLado) - 60;
	for (const p of l.piezas.values()) {
		if (p.x !== undefined && !propias.includes(p)) {
			p.x -= sobra;
		}
	}
}
