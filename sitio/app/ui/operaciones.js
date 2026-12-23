// La barra de operaciones. Un valor escrito vale para todos los botones que solo
// necesitan ese valor; los que piden algo más abren su pequeño formulario.

import { h, icono } from './dom.js';
import { leerCampo, proponerCampo, opcionesDe } from '../nucleo/definir.js';
import { crearAzar } from '../nucleo/azar.js';

export class Operaciones {
	/** @param {(nombre: string, args: object) => void} alEjecutar */
	constructor(sesion, alEjecutar) {
		this.sesion = sesion;
		this.alEjecutar = alEjecutar;
		this.azar = crearAzar(Date.now());
		this.el = h('div.operaciones', { role: 'toolbar', 'aria-label': 'Operaciones' });
		this.aviso = h('p.aviso-campo', { role: 'alert', hidden: true });
		this.pintar();
	}

	pintar() {
		const ops = Object.entries(this.sesion.variante.operaciones);
		const compartido = this.campoCompartido(ops);
		this.compartido = compartido;
		this.entrada = null;
		const partes = [];
		if (compartido) {
			const principal = ops.find(([, op]) => op.principal && this.soloCompartido(op)) || ops.find(([, op]) => this.soloCompartido(op));
			this.entrada = h('input.campo.campo-valor', {
				type: 'text', inputMode: compartido.tipo === 'numero' ? 'text' : 'text', autocomplete: 'off', placeholder: compartido.titulo, 'aria-label': compartido.titulo, maxLength: 60,
				onkeydown: e => {
					if (e.key === 'Enter') {
						e.preventDefault();
						this.intentar(principal[0]);
					}
				},
				oninput: () => this.avisar(null)
			});
			partes.push(h('div.con-dado', {}, this.entrada,
				h('button.dado', { type: 'button', title: 'Proponer un valor', 'aria-label': 'Proponer un valor', onclick: () => this.proponer() }, icono('dado'))));
		}
		for (const [nombre, op] of ops) {
			partes.push(this.boton(nombre, op));
		}
		this.el.replaceChildren(...partes, this.aviso);
	}

	campoCompartido(ops) {
		const candidatos = ops.flatMap(([, op]) => (op.campos?.length === 1 && ['numero', 'texto'].includes(op.campos[0].tipo) ? op.campos : []));
		// Sale a la barra si lo usa la operación principal o lo comparten varias.
		const deLaPrincipal = ops.find(([, op]) => op.principal)?.[1].campos || [];
		const util = c => deLaPrincipal.some(o => o.nombre === c.nombre) || candidatos.filter(o => o.nombre === c.nombre).length > 1;
		return candidatos.find(c => c.nombre === 'valor' && util(c)) || candidatos.find(util) || null;
	}

	soloCompartido(op) {
		return this.compartido && op.campos?.length === 1 && op.campos[0].nombre === this.compartido.nombre;
	}

	boton(nombre, op) {
		const directo = !op.campos?.length || this.soloCompartido(op);
		if (directo) {
			return h(`button.boton${op.principal ? '.principal' : ''}`, { type: 'button', title: op.ayuda || '', onclick: () => this.intentar(nombre) }, op.titulo);
		}
		const menu = h('div.con-formulario', {},
			h(`button.boton${op.principal ? '.principal' : ''}`, {
				type: 'button', title: op.ayuda || '', 'aria-expanded': 'false', onclick: e => {
					const abierto = menu.classList.contains('abierto');
					this.cerrar();
					if (!abierto) {
						menu.append(this.formulario(nombre, op));
						menu.classList.add('abierto');
						e.currentTarget.setAttribute('aria-expanded', 'true');
						menu.querySelector('.formulario .campo')?.focus();
					}
				}
			}, op.titulo, icono('bajar')));
		return menu;
	}

	formulario(nombre, op) {
		const m = this.sesion.modelo;
		const error = h('p.aviso-campo', { role: 'alert', hidden: true });
		const juntos = op.proponer?.(m, this.azar) || {};
		const ancho = op.campos.some(c => c.largo > 24 || c.tipo === 'lista');
		let elementos = 0;
		const controles = op.campos.map(campo => {
			let control;
			if (campo.tipo === 'opcion' || campo.tipo === 'elemento') {
				control = h('select.campo', { name: campo.nombre }, opcionesDe(campo, m).map(([v, rotulo]) => h('option', { value: String(v) }, rotulo)));
				// Dos elementos seguidos no salen iguales: unir A con A no tiene sentido.
				if (campo.nombre in juntos || campo.proponer) {
					control.value = String(juntos[campo.nombre] ?? campo.proponer(m, this.azar));
				}
				else if (campo.tipo === 'elemento' && control.options.length > 0) {
					control.selectedIndex = Math.min(elementos++, control.options.length - 1);
				}
			}
			else {
				const propuesta = juntos[campo.nombre] ?? (campo.tipo === 'texto' && !campo.proponer ? '' : proponerCampo(campo, m, this.azar));
				control = h('input.campo', { type: 'text', name: campo.nombre, autocomplete: 'off', value: Array.isArray(propuesta) ? propuesta.join(', ') : propuesta ?? '' });
			}
			control.dataset.campo = campo.nombre;
			return h('label.fila-campo', {}, h('span', {}, campo.titulo), control);
		});
		return h(`form.formulario${ancho ? '.ancho' : ''}`, {
			onsubmit: e => {
				e.preventDefault();
				const args = {};
				for (const campo of op.campos) {
					const leido = leerCampo(campo, e.target.elements[campo.nombre].value, m);
					if (leido.error) {
						error.textContent = leido.error;
						error.hidden = false;
						e.target.elements[campo.nombre].focus();
						return;
					}
					args[campo.nombre] = leido.valor;
				}
				this.cerrar();
				this.alEjecutar(nombre, args);
			},
			onkeydown: e => {
				if (e.key === 'Escape') {
					e.stopPropagation();
					this.cerrar(true);
				}
			}
		}, op.ayuda && h('p.ayuda-campo', {}, op.ayuda), controles, error, h('button.boton.principal', { type: 'submit' }, op.titulo));
	}

	cerrar(devolverFoco = false) {
		for (const menu of this.el.querySelectorAll('.con-formulario.abierto')) {
			menu.classList.remove('abierto');
			menu.querySelector('.formulario')?.remove();
			const boton = menu.querySelector('button');
			boton.setAttribute('aria-expanded', 'false');
			if (devolverFoco) {
				boton.focus();
			}
		}
	}

	proponer() {
		this.entrada.value = proponerCampo(this.compartido, this.sesion.modelo, this.azar);
		this.avisar(null);
		this.entrada.focus();
	}

	/** Ejecuta con lo escrito; si el campo está vacío, propone un valor y lo usa. */
	intentar(nombre) {
		const op = this.sesion.variante.operaciones[nombre];
		const args = {};
		this.cerrar();
		if (op.campos?.length) {
			const campo = op.campos[0];
			if (this.entrada.value.trim() === '' && !campo.vacio) {
				this.entrada.value = proponerCampo(campo, this.sesion.modelo, this.azar);
			}
			const leido = leerCampo(campo, this.entrada.value, this.sesion.modelo);
			if (leido.error) {
				this.avisar(leido.error);
				this.entrada.focus();
				return;
			}
			args[campo.nombre] = leido.valor;
			this.entrada.value = '';
		}
		this.avisar(null);
		this.alEjecutar(nombre, args);
	}

	avisar(mensaje) {
		this.aviso.textContent = mensaje || '';
		this.aviso.hidden = !mensaje;
	}

	/** Al tocar una pieza del dibujo, su valor pasa al campo que esté abierto. */
	recibir(id, texto) {
		const abierto = this.el.querySelector('.con-formulario.abierto');
		const select = abierto && [...abierto.querySelectorAll('select')].filter(s => [...s.options].some(o => o.value === id));
		if (select?.length) {
			const libre = select.find(s => s.dataset.tocado !== 'si') || select[0];
			libre.value = id;
			libre.dataset.tocado = 'si';
			return;
		}
		const limpio = texto?.replace('−', '-');
		// Un texto a medio escribir no se pisa.
		const ocupado = this.compartido?.tipo === 'texto' && this.entrada?.value !== '';
		if (this.entrada && limpio && !ocupado && !leerCampo(this.compartido, limpio, this.sesion.modelo).error) {
			this.entrada.value = limpio;
			this.avisar(null);
		}
	}
}
