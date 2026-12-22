// Pasa la batería a unas pocas estructuras: node herramientas/probar.mjs pila cola
import test from 'node:test';
import { probarEstructura } from '../tests/kit/bateria.js';
import { cargarEstructura, fichaDe } from '../sitio/app/estructuras/catalogo.js';

for (const id of process.argv.slice(2)) {
	test(id, async () => probarEstructura(await cargarEstructura(id), fichaDe(id)));
}
