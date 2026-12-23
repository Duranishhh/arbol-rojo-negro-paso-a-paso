import { Modelo } from '../../../nucleo/modelo.js';

export const SITIOS = 8;
export const MAX_FLECHAS = 3;
const VARIABLES = ['p', 'q', 'r'];
const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Objetos que se señalan unos a otros y tres variables por las que entra el programa.
 *   variable: { id: 'p', v: 'p', a: 'A' o null }
 *   objeto:   { id: 'A', v: 'A', sitio, flechas: ['B', ...], contador, marca }
 * Las flechas guardan el id del objeto al que llevan.
 */
export class Objetos extends Modelo {
	crear() {
		this.variables = VARIABLES.map(id => ({ id, v: id, a: null }));
		this.objetos = [];
		this.letras = 0;
		// Objetos a los que ya no se llega y que ya se han contado al alumno.
		this.perdidos = [];
	}

	// ---- Consultar --------------------------------------------------------------

	objeto(id) {
		return this.objetos.find(o => o.id === id) || null;
	}

	variable(id) {
		return this.variables.find(v => v.id === id) || null;
	}

	/** Todas las flechas que existen: [{ id, de, a }] */
	get flechas() {
		return [
			...this.variables.filter(v => v.a).map(v => ({ id: `${v.id}>${v.a}`, de: v.id, a: v.a })),
			...this.objetos.flatMap(o => o.flechas.map(a => ({ id: `${o.id}>${a}`, de: o.id, a })))
		];
	}

	/** Los objetos a los que se llega saliendo de una variable. */
	alcanzables() {
		const vistos = this.objetos.filter(o => this.variables.some(v => v.a === o.id));
		for (const o of vistos) {
			vistos.push(...o.flechas.map(id => this.objeto(id)).filter(b => b && !vistos.includes(b)));
		}
		return this.objetos.filter(o => vistos.includes(o));
	}

	inalcanzables() {
		const vivos = this.alcanzables();
		return this.objetos.filter(o => !vivos.includes(o));
	}

	get libres() {
		return SITIOS - this.objetos.length;
	}

	// ---- Comprobar antes de hacer -------------------------------------------------

	/** La variable o el objeto con ese nombre, si el programa puede usarlo. */
	usar(nombre) {
		const cosa = this.variable(nombre) || this.objeto(nombre);
		if (!cosa) {
			this.paso('usar.noEsta', { nombre: { texto: nombre } });
			return null;
		}
		if (!this.variable(nombre) && this.inalcanzables().includes(cosa)) {
			this.paso('usar.perdido', { nombre: cosa }, { error: [cosa] });
			return null;
		}
		return cosa;
	}

	/** ¿Queda sitio para otra flecha? Una variable solo tiene una, que se cambia. */
	admiteOtra(origen) {
		if (this.variable(origen.id) || origen.flechas.length < MAX_FLECHAS) {
			return true;
		}
		this.paso('enlazar.tope', { de: origen, maximo: MAX_FLECHAS }, { activo: [origen] });
		return false;
	}

	// ---- Operaciones ----------------------------------------------------------------

	nuevo({ de }) {
		const origen = this.usar(de);
		if (!origen || !this.admiteOtra(origen) || !this.hacerSitio()) {
			return;
		}
		const nombre = LETRAS[this.letras % LETRAS.length] + (this.letras < LETRAS.length ? '' : Math.floor(this.letras / LETRAS.length) + 1);
		this.letras++;
		const ocupados = this.objetos.map(o => o.sitio);
		const sitio = Array.from({ length: SITIOS }, (_, i) => i).find(i => !ocupados.includes(i));
		const objeto = { id: nombre, v: nombre, sitio, flechas: [], contador: 0, marca: false };
		this.objetos.push(objeto);
		this.objetos.sort((a, b) => a.sitio - b.sitio);
		this.contar('reservas');
		this.alNacer(objeto);
		this.apuntar(origen, objeto);
		this.avisarPerdidos();
	}

	enlazar({ de, a }) {
		const origen = this.usar(de);
		const destino = origen && this.usar(a);
		if (!origen || !destino) {
			return;
		}
		if (this.variable(a)) {
			this.paso('enlazar.aVariable', { a: destino });
			return;
		}
		if (this.flechas.some(f => f.de === de && f.a === a)) {
			this.paso('enlazar.yaEsta', { de: origen, a: destino }, { activo: [`${de}>${a}`] });
			return;
		}
		if (!this.admiteOtra(origen)) {
			return;
		}
		this.apuntar(origen, destino);
		this.avisarPerdidos();
	}

	cortar({ de, a }) {
		const origen = this.usar(de);
		if (!origen) {
			return;
		}
		const destino = this.objeto(a);
		if (!destino || !this.flechas.some(f => f.de === de && f.a === a)) {
			this.paso('cortar.noHay', { de: origen, a: destino || { texto: a } });
			return;
		}
		this.paso('cortar.va', { de: origen, a: destino }, { borrar: [`${de}>${a}`] });
		this.quitarFlecha(origen, destino);
		this.alSoltar(origen, destino);
		this.avisarPerdidos();
	}

	quitarFlecha(origen, destino) {
		if ('a' in origen) {
			origen.a = null;
		}
		else {
			origen.flechas = origen.flechas.filter(id => id !== destino.id);
		}
	}

	/** Pone la flecha. Devuelve el objeto al que se deja de señalar, si lo hay. */
	ponerFlecha(origen, destino) {
		if (!('a' in origen)) {
			origen.flechas.push(destino.id);
			return null;
		}
		const antes = this.objeto(origen.a);
		origen.a = destino.id;
		return antes;
	}

	borrar(objeto) {
		this.objetos = this.objetos.filter(o => o !== objeto);
		this.objetos.forEach(o => { o.flechas = o.flechas.filter(id => id !== objeto.id); });
		this.perdidos = this.perdidos.filter(id => id !== objeto.id);
	}

	/** Cuenta, una sola vez, a qué objetos se acaba de dejar de llegar. */
	avisarPerdidos() {
		const nuevos = this.inalcanzables().filter(o => !this.perdidos.includes(o.id));
		if (nuevos.length > 0) {
			this.perdidos.push(...nuevos.map(o => o.id));
			this.alPerder(nuevos);
		}
	}

	vaciar() {
		this.crear();
		this.paso('vaciar', { sitios: SITIOS });
	}

	// ---- Explicar --------------------------------------------------------------------

	explicar() {
		this.paso('explicar.variables', {}, { activo: this.variables });
		if (this.objetos.length === 0) {
			this.paso('explicar.vacia', { sitios: SITIOS });
			return;
		}
		this.paso('explicar.objetos', { objeto: this.objetos[0], sitios: SITIOS }, { activo: [this.objetos[0]] });
		this.explicarNumero();
		const [vivos, basura] = [this.alcanzables(), this.inalcanzables()];
		if (vivos.length > 0) {
			this.paso('explicar.enUso', { vivos }, { visitado: vivos });
		}
		if (basura.length > 0) {
			this.paso('explicar.basura', { basura }, { error: basura });
		}
	}

	explicarNumero() {}

	describir() {
		const variables = this.variables.map(v => (v.a ? `${v.v} señala a ${v.a}` : `${v.v} es nula`));
		const objetos = this.objetos.map(o => `${o.v}${this.detalle(o)} ${o.flechas.length ? `señala ${o.flechas.map(a => `a ${a}`).join(', ')}` : 'no señala a nadie'}`);
		return `${[...variables, ...objetos].join('; ')}.`;
	}

	detalle() {
		return '';
	}
}

/** Cada objeto sabe cuántas flechas le llegan. Cuando son 0, se borra en el acto. */
export class Contadores extends Objetos {
	hacerSitio() {
		if (this.libres > 0) {
			return true;
		}
		const perdidos = this.inalcanzables();
		this.paso(perdidos.length ? 'contar.llenaPerdidos' : 'nuevo.llena', { sitios: SITIOS, perdidos, n: perdidos.length }, { error: perdidos });
		return false;
	}

	alNacer(objeto) {
		this.paso('contar.nace', { objeto }, { nuevo: [objeto] });
	}

	/** Primero sube el nuevo y después baja el viejo: al revés se podría borrar uno que aún hace falta. */
	apuntar(origen, destino) {
		const antes = this.ponerFlecha(origen, destino);
		destino.contador++;
		this.contar('cambios');
		this.paso('contar.sube', { de: origen, a: destino, n: destino.contador }, { activo: [`${origen.id}>${destino.id}`, destino] });
		if (antes) {
			this.alSoltar(origen, antes);
		}
	}

	alSoltar(origen, objeto) {
		this.bajar(origen, objeto, 'contar');
		if (objeto.contador === 0) {
			this.borrarEnCadena(objeto);
		}
	}

	bajar(origen, objeto, forma, borrando = [], pendientes = []) {
		objeto.contador--;
		this.contar('cambios');
		const queda = objeto.contador > 0;
		this.paso(`${forma}.${queda ? 'queda' : 'cero'}`, { de: origen, a: objeto, n: objeto.contador },
			{ frontera: pendientes, borrar: [...borrando, ...(queda ? [] : [objeto])], activo: queda ? [objeto] : [] }, { respuesta: queda ? 0 : 1 });
	}

	/** Al borrar un objeto se van sus flechas, y eso puede dejar a otros a 0. */
	borrarEnCadena(primero) {
		const pendientes = [primero];
		while (pendientes.length > 0) {
			const objeto = pendientes.shift();
			for (const id of [...objeto.flechas]) {
				const destino = this.objeto(id);
				this.quitarFlecha(objeto, destino);
				this.bajar(objeto, destino, 'cadena', [objeto], pendientes);
				if (destino.contador === 0) {
					pendientes.push(destino);
				}
			}
			this.borrar(objeto);
			this.contar('borrados');
			this.paso('contar.borrado', { objeto: { texto: objeto.v }, sitio: objeto.sitio }, { frontera: pendientes });
		}
	}

	alPerder(nuevos) {
		// Pueden formar un ciclo entre ellos o colgar de otros que ya estaban perdidos.
		const cuelgan = this.inalcanzables().some(o => !nuevos.includes(o) && nuevos.some(n => o.flechas.includes(n.id)));
		const clave = cuelgan ? 'contar.perdidosDeOtro' : nuevos.length === 1 ? 'contar.perdidoSolo' : 'contar.perdidos';
		this.paso(clave, { objeto: nuevos[0], objetos: nuevos }, { error: nuevos });
	}

	explicarNumero() {
		const [objeto] = this.objetos;
		this.paso('explicar.contador', { objeto, n: objeto.contador }, { activo: [objeto, ...this.flechas.filter(f => f.a === objeto.id).map(f => f.id)] });
	}

	detalle(o) {
		return `, con el contador a ${o.contador},`;
	}
}

/** Nadie lleva cuentas. De vez en cuando se marca todo lo que se alcanza y se borra el resto. */
export class MarcarYBarrer extends Objetos {
	crear() {
		super.crear();
		// Objetos marcados cuyas flechas aún no se han seguido, y el sitio por el que va el barrido.
		this.pendientes = [];
		this.barrido = null;
	}

	hacerSitio() {
		if (this.libres > 0) {
			return true;
		}
		this.paso('nuevo.recoge', { sitios: SITIOS });
		this.recoger();
		if (this.libres === 0) {
			this.paso('nuevo.llena', { sitios: SITIOS });
			return false;
		}
		return true;
	}

	alNacer(objeto) {
		this.paso('marcar.nace', { objeto }, { nuevo: [objeto] });
	}

	apuntar(origen, destino) {
		const antes = this.ponerFlecha(origen, destino);
		this.paso(antes ? 'marcar.redirige' : 'marcar.enlaza', { de: origen, a: destino, antes }, { activo: [`${origen.id}>${destino.id}`] });
	}

	alSoltar(origen, objeto) {
		this.paso('marcar.corta', { de: origen, a: objeto }, { activo: [origen] });
	}

	alPerder(nuevos) {
		this.paso('marcar.perdidos', { objetos: nuevos }, { descartado: nuevos });
	}

	// ---- Recoger ------------------------------------------------------------------------

	recoger() {
		if (this.objetos.length === 0) {
			this.paso('recoger.vacia');
			return;
		}
		this.marcarTodo();
		this.barrer();
	}

	marcarTodo() {
		const salidas = this.variables.filter(v => v.a);
		this.paso(salidas.length ? 'marcar.empieza' : 'marcar.sinSalida', {}, { activo: salidas });
		salidas.forEach(v => this.seguir(v, this.objeto(v.a)));
		while (this.pendientes.length > 0) {
			const objeto = this.objeto(this.pendientes.shift());
			if (objeto.flechas.length === 0) {
				this.paso('marcar.sinFlechas', { objeto }, { ...this.progreso(objeto), activo: [objeto] });
			}
			objeto.flechas.forEach(id => this.seguir(objeto, this.objeto(id)));
		}
	}

	/** Sigue una flecha. Solo se queda pendiente lo que se ve por primera vez. */
	seguir(origen, destino) {
		const ya = destino.marca;
		if (!ya) {
			destino.marca = true;
			this.pendientes.push(destino.id);
		}
		this.contar('seguidas');
		this.paso(ya ? 'marcar.yaTiene' : 'marcar.marca', { de: origen, a: destino },
			{ ...this.progreso(origen), activo: [origen, `${origen.id}>${destino.id}`], ...(ya ? {} : { nuevo: [destino] }) }, { respuesta: ya ? 1 : 0 });
	}

	/** Marcados que esperan turno y marcados que ya se han mirado. */
	progreso(actual) {
		const espera = o => this.pendientes.includes(o.id);
		const marcados = this.objetos.filter(o => o.marca && o !== actual);
		return { frontera: marcados.filter(espera), visitado: marcados.filter(o => !espera(o)) };
	}

	barrer() {
		const basura = this.objetos.filter(o => !o.marca);
		// Solo se pregunta si a alguno de los que sobran le llega una flecha: si no, dos respuestas valdrían.
		const dudosa = basura.some(o => this.flechas.some(f => f.a === o.id));
		this.paso(basura.length ? 'barrer.empieza' : 'barrer.sinBasura', { basura, n: basura.length },
			{ visitado: this.objetos.filter(o => o.marca), borrar: basura }, dudosa ? { respuesta: 0 } : {});
		// Los que van seguidos y corren la misma suerte se cuentan en un solo paso.
		for (const grupo of this.gruposDelBarrido()) {
			this.barrido = grupo.at(-1).sitio;
			this.contar('barridos', grupo.length);
			if (grupo[0].marca) {
				grupo.forEach(o => { o.marca = false; });
				this.paso('barrer.queda', { objetos: grupo }, { encontrado: grupo });
			}
			else {
				grupo.forEach(o => this.borrar(o));
				this.paso('barrer.sobra', { objetos: grupo.map(o => o.v) });
			}
		}
		this.barrido = null;
		this.paso('barrer.fin', { libres: this.libres, sitios: SITIOS });
	}

	detalle(o) {
		return o.marca ? ', con marca,' : '';
	}

	gruposDelBarrido() {
		const grupos = [];
		for (const o of this.objetos) {
			const ultimo = grupos.at(-1);
			if (ultimo && ultimo[0].marca === o.marca) {
				ultimo.push(o);
			}
			else {
				grupos.push([o]);
			}
		}
		return grupos;
	}
}
